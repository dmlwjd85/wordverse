// 화면을 지켜보다가 멈춘 자리의 그림만 읽기 일꾼에게 건넨다.
// 화면은 여기에서 비교하고 버린다. 저장하거나 보내지 않는다.
const CELL=8,SETTLE=170,TINY=9;                 // 칸의 크기(화소), 멈춘 것으로 보는 시간, 무시할 만큼 작은 차이 (밝기 3에 해당)
const ports={};let conf,stream,feed,frame=null,W=0,H=0,cw=0,ch=0,timer,alive=0;
let prev,base,tint,past,swap,rough,moved,calm,caret,heat,onset,heatAt=0,hot=0,clock=0;
let stir,probing=false,checking=false,job=null,serial=0,margin=1,lastBig=0,arrow=[],drawn=true,waiting=null,era=0,losses=0,idle=false,blind=[];
const lines=new Map();                          // 색칠한 글줄 번호 → {box 글줄, cores 색이 놓인 자리들, veiled 가렸는지}
// 색이 화면 그림에 함께 잡히는 컴퓨터(conf.seen)에서만 쓴다: 칸마다 base는 색이 없는 모습, tint는 지금 올린 색만큼 달라질 값,
// past는 바로 앞의 tint, swap은 past도 맞는 것으로 볼 때까지의 시각이다. 그래서 색을 올리고 거두는 사이에 밑의 글이 바뀌어도 알아챈다.
// rough는 아직 셈한 값뿐이라 넉넉히 견줄 칸이다. 화면 그림의 색은 두 점에 하나뿐이어서 진한 바탕에서는 셈이 조금 어긋난다. 나타난 뒤에 실제 값으로 바꿔 적는다(fit).
let misfit=0;                                   // 셈한 값과 실제가 어긋난 줄의 수. 잦으면 셈하지 않고 나타난 모습을 배운다.
let shot=null;                                  // 그림 한 장의 화소
const ours=new Map();                           // 우리가 띄운 뜻풀이와 안내가 놓인 자리와, 화면 그림에서 사라질 시각. 색이 잡히는 컴퓨터에서는 이것도 글로 보인다.
let checked=[];                                 // 셈이 어긋나 한 번 더 읽어 본 자리들
let fading=[],fresh=0;                          // 막 걷은 색들의 자리와 시각, 마지막 그림이 온 시각. 걷은 색이 그림에 남아 있을 때 읽으면 우리 색을 글로 읽는다.
const now=()=>performance.now();
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const TILE=8,BUSY=4,FILM=9;                     // 움직임을 세는 큰 칸 = 작은 칸 8개. 열기가 BUSY를 넘으면 되풀이해 움직이는 자리, FILM을 넘으면 영상
const BEAT=500;                                 // 바뀐 글자를 이만큼 넘게 읽지 않은 채로 두지 않는다. 계속 움직이는 자리도 이만큼마다 한 번씩 읽는다.
let filmed=0,rest=BEAT,later=[],changed=0;      // 움직이는 자리를 마지막으로 읽은 시각과 다음까지의 틈, 한 번 더 꼼꼼히 훑을 띠들, 마지막으로 화면이 바뀐 시각

/**
 * 화면 받기를 연다. soft: 그림이 끊긴 것 같을 때, 색과 읽은 것은 그대로 두고 받기만 새로 연다.
 * 새것이 열린 다음에 옛것을 닫고, 새로 온 첫 그림을 앞 그림과 견준다. 그래서 그사이 바뀐 곳만 다시 읽고 나머지 색은 깜빡이지 않는다.
 */
let asked=0,dead=0,empty=0;                             // dead: 시험할 때 그림이 끊긴 것을 흉내 내는 데만 쓴다
async function start(soft=false){
  soft=soft&&!!prev&&!!stream;if(!soft)stop();
  const mine=++asked,live=alive,size={width:conf.width,height:conf.height},out=()=>mine!==asked||live!==alive;
  await closing;if(out())return;
  sweep();
  let s;
  // 마우스 화살표는 빼고 받는다. 안 되는 컴퓨터에서는 넣은 채로 받고, 화살표 자리를 따로 봐준다.
  try{s=await navigator.mediaDevices.getDisplayMedia({audio:false,video:{cursor:'never',width:{ideal:size.width},height:{ideal:size.height},frameRate:{ideal:10,max:12}}})}
  catch{
    s=await navigator.mediaDevices.getUserMedia({audio:false,video:{mandatory:{chromeMediaSource:'desktop',chromeMediaSourceId:conf.source,minWidth:size.width,maxWidth:size.width,minHeight:size.height,maxHeight:size.height,maxFrameRate:10}}});
  }
  if(out()){s.getTracks().forEach(t=>t.stop());return}
  if(soft)halt();
  const turn=alive;stream=s;
  const track=s.getVideoTracks()[0],settings=track.getSettings();
  drawn=settings.cursor!=='never';
  track.addEventListener('ended',()=>{if(turn===alive)bichum.say('eye-lost',conf.id)});
  const reader=feed=new MediaStreamTrackProcessor({track,maxBufferSize:1}).readable.getReader();
  opened=fresh=now();steps=0;timer=setInterval(tick,50);
  // 화면 받기를 끝낸 뒤에도 남은 그림이 있으면 끝까지 받아서 닫는다(halt)
  (async()=>{for(;;){
    const {done,value}=await reader.read();
    if(done)return;
    if(turn!==alive||turn===dead){value.close();continue}
    try{const px=await hold(shrink(value));if(turn===alive)look(value,px);else value.close()}catch(e){value.close();bichum.say('note','보기 오류 '+String(e?.stack??e).slice(0,300))}
  }})().catch(()=>{});
  // 화면을 받기로 했는데 그림이 오지 않으면 처음부터 다시 한다
  // 끊긴 것 같아 새로 연 것이면 색은 그대로 두고 두 번까지 조용히 다시 열어 본다
  if(!soft)empty=0;setTimeout(()=>{if(turn===alive&&!frame)bichum.say(soft&&++empty<3?'eye-stale':'eye-lost',conf.id)},soft?1500:6000);
  if(conf.debug)bichum.say('eye-on',{id:conf.id,settings,soft});
}
/**
 * 화면 받기만 끝낸다. 닫지 않은 그림이 쌓이면 크롬 엔진이 새 그림을 주지 않는다(다음에 켰을 때 화면이 바뀌어도 모르게 된다).
 * 그래서 화소를 꺼내던 것을 마치고, 오던 그림은 끝까지 받아 닫는다(start의 고리). 그래도 엔진 안에서 흘린 그림은 쓰레기 치우기를 시켜 없앤다.
 */
const taking=new Set(),hold=p=>{taking.add(p);const off=()=>taking.delete(p);p.then(off,off);return p};
let closing=Promise.resolve();
function halt(){
  alive++;clearInterval(timer);timer=null;
  const old={feed,stream,frame};feed=stream=frame=null;if(!old.stream)return;
  closing=Promise.race([Promise.allSettled([...taking]),new Promise(r=>setTimeout(r,300))]).then(()=>{
    old.frame?.close();old.stream.getTracks().forEach(t=>t.stop());
    setTimeout(sweep,150);setTimeout(()=>old.feed?.cancel().catch(()=>{}),1000);
  });
}
const sweep=()=>globalThis.gc?.();
/**
 * 화면은 바뀌었는데 새 그림이 오지 않는 일이 드물게 있다(윈도우에서 켜고 끄기를 되풀이한 뒤). 두 가지로 알아챈다.
 * 화살표는 그림에 함께 찍히므로, 화살표가 0.6초 넘게 움직이는 동안 그림이 한 장도 오지 않으면 끊긴 것이다.
 * 새로 열어 본 그림에서 화살표조차 그대로면 화살표가 찍히지 않는 컴퓨터(손가락으로 누르는 칠판 등)이니, 다음에는 더 오래 기다린다.
 * 화살표도 가만히 있으면 알 길이 없어, 그림이 PEEK만큼 오지 않을 때마다 새로 열어 본다.
 * 본체가 0.5초마다 화면을 따로 찍어 보는 동안에는(beat) 그쪽을 따른다.
 */
let beats=0,late=0,doubtful=false,wants=0,twice=0,apart=800;   // apart: 다시 열기까지 두는 틈. 헛걸음이면 늘린다
/**
 * 본체가 보기에 화면이 바뀌었으면, 조금 기다렸다가 조용해진 때에 실제 크기로 한 번 더 찍어 달라고 한다.
 * 그것이 우리가 받아 둔 마지막 그림과 거듭 다르면, 화면은 바뀌었는데 그림이 오지 않은 것이다. 화면 받기를 새로 연다.
 * 한 번만 다른 것은 방금 올린 우리 색이나 막 바뀐 화면의 그림이 아직 오는 중인 것일 수 있다.
 */
function beat(changed){
  beats=now();if(changed)doubtful=true;if(!doubtful||late||!frame)return;
  late=setTimeout(()=>{late=0;if(frame&&now()-fresh>180){wants=fresh;bichum.say('eye-proof',conf.id)}},260);
}
/** 따로 찍은 화면(step칸마다의 밝기)과 받아 둔 그림을 견준다 */
function proof({w,h,step,data}){
  if(!frame||!shot||fresh!==wants)return;              // 그사이 그림이 왔으면 잘 받고 있는 것이다. 다음 박자에 다시 본다.
  doubtful=false;if(w!==W||h!==H)return;
  const t=now();let odd=0;
  for(let y=0,k=0;y<h;y+=step)for(let x=0;x<w;x+=step,k++){
    const v=data[k];if(Math.abs(grey(x,y)-greyOf(v,v,v))<30)continue;
    const i=Math.floor(y/CELL)*cw+Math.floor(x/CELL);if(caret[i]>t||calm[i]>t||pointed(i))continue;
    if(++odd>5){if(now()-opened<apart){doubtful=true;return}if(twice!==wants){twice=wants;setTimeout(()=>{if(frame&&fresh===twice){wants=fresh;bichum.say('eye-proof',conf.id)}else doubtful=true},130);return}peek='따로 찍은 것';steps=0;opened=now();bichum.say('eye-stale',conf.id);return}
  }
}
const PEEK=30000;let opened=0,owed=0,steps=0,patience=1,peek='';
function stale(t){
  if(!frame||job||t-opened<1500||t-beats<3000)return false;
  peek=steps>5&&t-owed>600*patience?'화살표':t-fresh>PEEK?'오래됨':'';
  if(peek){steps=0;opened=t}
  return !!peek;
}
/** 화면의 한 부분을 원래 크기 그대로 */
let cut=null;
async function crop(f,x,y,width,height){
  const own=f.clone(),n=width*height*4;
  try{if(cut?.length!==n)cut=new Uint8ClampedArray(n);await hold(own.copyTo(cut,{rect:{x,y,width,height},format:'RGBA'}));return cut}
  catch{const g=new OffscreenCanvas(width,height).getContext('2d',{alpha:false,willReadFrequently:true});g.drawImage(own,x,y,width,height,0,0,width,height);return g.getImageData(0,0,width,height).data}
  finally{own.close()}
}
/**
 * 우리가 올린 색이 화면 그림에 잡히는 컴퓨터인지 확인한다. 윈도우 판과 그림을 받는 방식에 따라 다르다.
 * 거의 보이지 않는 옅은 네모를 잠깐 올렸다 내리며 그 자리의 색이 따라 바뀌는지 본다.
 * 화면이 온통 움직여 알 수 없으면(영상을 틀어 둔 채 켠 때) 잡히는 것으로 보고 읽기를 시작한 뒤, later로 몇 초마다 다시 확인한다.
 */
async function probe(later=false){
  if(probing||checking)return;
  if(later)checking=true;else probing=true;
  const turn=alive,wait=ms=>new Promise(r=>setTimeout(r,ms)),SIDE=4;let seen=null;
  try{
    for(const [fx,fy] of [[.5,.62],[.22,.3],[.7,.8],[.35,.55],[.85,.2],[.1,.9]].slice(0,later?6:4)){
      while(turn===alive&&(!prev||!ports.glass))await wait(30);
      if(turn!==alive)return;
      const x0=Math.floor(cw*fx),y0=Math.floor(ch*fy);
      const tone=()=>{const v=[0,0,0];for(let y=0;y<SIDE;y++)for(let x=0;x<SIDE;x++)for(let k=0;k<3;k++)v[k]+=prev[((y0+y)*cw+x0+x)*4+k]/SIDE/SIDE;return v};
      if(later&&heat[tile(y0*cw+x0)]>1)continue;
      const box=[x0*CELL,y0*CELL,SIDE*CELL];if(later)hush([box[0],box[1],box[0]+box[2],box[1]+box[2]],1100);
      const before=tone();ports.glass.postMessage({probe:box});await wait(420);
      if(turn!==alive)return;
      const during=tone();ports.glass.postMessage({probe:null});await wait(340);
      if(turn!==alive)return;
      if(!differ(before,0,tone(),0)){seen=differ(before,0,during,0);break}
    }
  }finally{probing=checking=false}
  if(seen===null){conf.seen??=true;setTimeout(()=>{if(turn===alive)probe(true)},7000);return}
  const was=conf.seen;conf.seen=seen;
  bichum.say('eye-probe',{id:conf.id,seen,later});
  if(later&&was!==seen)again();                 // 방식이 달라졌으니 처음부터 다시 읽는다
}
function stop(){halt();W=H=0;prev=null;job=null;waiting=null;bet=null;lines.clear()}
function resize(w,h){
  W=w;H=h;cw=Math.ceil(w/CELL);ch=Math.ceil(h/CELL);const n=cw*ch;
  prev=null;base=new Float32Array(n*3).fill(-999);tint=new Float32Array(n*3);past=new Float32Array(n*3);swap=new Float64Array(n);rough=new Uint8Array(n);
  moved=new Float64Array(n).fill(now());stir=new Float64Array(n);caret=new Float64Array(n);calm=new Float64Array(n);
  hot=Math.ceil(cw/TILE);heat=new Float32Array(hot*Math.ceil(ch/TILE));onset=new Float64Array(heat.length);heatAt=now();
  wipe();ports.glass?.postMessage({size:[w,h,Math.abs(w-conf.width)<3]});
}
/** 칠한 것을 모두 지운다. 차례 번호(era)를 올려, 이미 읽고 있던 결과가 늦게 와도 그리지 않게 한다. */
function wipe(){era++;idle=false;later=[];filmed=0;lines.clear();tint?.fill(0);past?.fill(0);swap?.fill(0);job=null;waiting=null;blind=[];fading=[];ports.glass?.postMessage({clear:true,era});ports.mind?.postMessage({clear:true})}
const differ=(a,p,b,q)=>3*Math.abs(a[p]-b[q])+1.4*(Math.abs(a[p+1]-b[q+1])+Math.abs(a[p+2]-b[q+2]))>TINY;
const same=(px,p,b,q)=>b[q]>-500&&!differ(px,p,b,q);
/**
 * 칸마다의 평균 밝기와 색(둘). 캔버스를 거치면 지난 그림이 기억 장치에 쌓이므로 화소를 곧바로 센다.
 * 네 화소를 한꺼번에 더해 빠르다. 오른쪽과 아래의 모자란 칸은 늘 같은 만큼 모자라므로 견주는 데 지장이 없다.
 */
async function shrink(f){
  const w=f.displayWidth,h=f.displayHeight,nx=Math.ceil(w/CELL),ny=Math.ceil(h/CELL),out=new Float32Array(nx*ny*4),M=0x00ff00ff;
  const line=nx*CELL,uv=f.format==='I420'?line/2:f.format==='NV12'?line:0;
  const layout=uv?[{offset:0,stride:line},{offset:line*h,stride:uv},...(uv<line?[{offset:line*h+uv*(h+1>>1),stride:uv}]:[])]:[{offset:0,stride:line*4}];
  const size=uv?line*h+line*(h+1>>1):line*4*h;
  if(shot?.byteLength!==size+(-size&3))shot=new Uint32Array(Math.ceil(size/4));
  await f.copyTo(shot,uv?{layout}:{layout,format:'RGBA'});
  const px=shot,sum=v=>(v&0xffff)+(v>>>16);
  // 가로 word개(네 화소씩), 세로 rows줄을 한 칸으로
  const add=(from,step,rows,H,word,k,each)=>{
    const one=new Uint32Array(nx),two=new Uint32Array(nx);
    for(let y=0,cell=0;y<H;cell++){
      one.fill(0);two.fill(0);
      for(const last=Math.min(H,y+rows);y<last;y++)for(let x=0,o=(from+y*step)>>2;x<nx;x++)for(let j=0;j<word;j++){const v=px[o++];one[x]+=v&M;two[x]+=v>>>8&M}
      each(cell*nx*4+k,one,two);
    }
  };
  const both=n=>(at,a,b)=>{for(let x=0;x<nx;x++)out[at+x*4]=(sum(a[x])+sum(b[x]))/n};
  if(uv){
    add(0,line,CELL,h,2,0,both(CELL*CELL));
    const H=h+1>>1,n=CELL*CELL/4;
    if(uv<line)for(let k=1;k<3;k++)add(layout[k].offset,uv,CELL/2,H,1,k,both(n));
    else add(line*h,uv,CELL/2,H,2,1,(at,a,b)=>{for(let x=0;x<nx;x++){out[at+x*4]=sum(a[x])/n;out[at+x*4+1]=sum(b[x])/n}});
  }else add(0,line*4,CELL,h,CELL,0,(at,a,b)=>{                 // 빨강·초록·파랑 → 밝기와 색
    const n=CELL*CELL;for(let x=0;x<nx;x++){const r=(a[x]&0xffff)/n,l=(a[x]>>>16)/n,g=(b[x]&0xffff)/n,y=.3*r+.59*g+.11*l;out[at+x*4]=y;out[at+x*4+1]=(l-y)*.56+128;out[at+x*4+2]=(r-y)*.71+128}
  });
  return out;
}
const close=(p,q,by,loose)=>{
  let y=prev[p]-base[q],u=prev[p+1]-base[q+1],v=prev[p+2]-base[q+2];if(by){y-=by[q];u-=by[q+1];v-=by[q+2]}
  y=Math.abs(y);u=Math.abs(u)+Math.abs(v);if(!loose)return 3*y+1.4*u<=TINY;
  const vivid=Math.abs(base[q+1]-128)+Math.abs(base[q+2]-128);return y<=3.4+vivid*.045&&u<=16+vivid*.12;       // 진한 바탕일수록 셈이 덜 맞는다
};
/** 이 칸이 읽어 둔 모습 그대로인지. 우리 색이 함께 잡히는 컴퓨터에서는 거기에 우리 색을 더한 모습도 그대로로 본다. */
const known=i=>{const q=i*3,p=i*4;return base[q]>-500&&(close(p,q)||!!conf.seen&&(close(p,q,tint,rough[i])||swap[i]>clock&&close(p,q,past,rough[i])))};
/** 빨강·초록·파랑의 차이를 화면 그림이 쓰는 밝기와 색의 차이로 */
function toned(shift){
  const f=frame,yuv=f.format==='I420'||f.format==='NV12',c=f.colorSpace,m=c?.matrix,[r,b]=!yuv?[.3,.11]:m==='bt709'?[.2126,.0722]:m==='bt2020-ncl'?[.2627,.0593]:[.299,.114],[ky,kc]=yuv&&!c?.fullRange?[219/255,224/255]:[1,1];
  const n=shift.length/5,at=new Int32Array(n),paint=new Float32Array(n*3);
  for(let k=0;k<n;k++){
    const [x,y,R,G,B]=shift.subarray(k*5,k*5+5),Y=r*R+(1-r-b)*G+b*B;
    at[k]=x<cw&&y<ch?y*cw+x:-1;paint[k*3]=Y*ky;paint[k*3+1]=yuv?(B-Y)/(2*(1-b))*kc:(B-Y)*.56;paint[k*3+2]=yuv?(R-Y)/(2*(1-r))*kc:(R-Y)*.71;
  }
  return {at,paint};
}
/** 색이 화면 그림에 함께 잡히는 컴퓨터: 이 줄의 색이 올라온다(1) 또는 걷힌다(-1) */
function dress(l,way){
  if(!l.at){if(way<0&&conf.seen)fading.push({box:l.box,at:now()});return}const t=now();if(way>0){l.worn=t;if(!l.exact)l.fit=t+280}else fading.push({box:l.box,at:t});
  l.at.forEach((i,k)=>{
    if(i<0)return;const q=i*3;
    if(!(swap[i]>t))for(let c=0;c<3;c++)past[q+c]=tint[q+c];
    swap[i]=t+700;if(way<0)stir[i]=t+90;          // 걷은 색이 화면 그림에서 사라진 다음에 읽는다
    for(let c=0;c<3;c++){const v=tint[q+c]+way*l.paint[k*3+c];tint[q+c]=Math.abs(v)<.01?0:v}
    if(way>0&&!l.exact)rough[i]=1;
  });
}
/** 색이 셈한 대로 나타났으면 실제 값을 정확한 기준으로 적어 둔다. 이제부터는 밑의 글이 조금만 달라져도 안다. */
function fit(l){
  l.fit=0;if(l.veiled)return;l.exact=true;
  l.at.forEach((i,k)=>{if(i<0)return;const q=i*3;rough[i]=0;if(close(i*4,q)||!close(i*4,q,tint,true))return;for(let c=0;c<3;c++){const v=prev[i*4+c]-base[q+c];l.paint[k*3+c]+=v-tint[q+c];tint[q+c]=v}});
}
/** 셈이 맞지 않는 줄: 나타난 모습을 그대로 배운다. 정말 어긋난 줄이 잦으면(misfit) 다음 줄부터는 처음부터 배운다. */
function wear(l,t){
  l.learn=l.fit=0;if(l.veiled)return;let off=false;l.exact=true;
  l.at.forEach((i,k)=>{if(i<0)return;const q=i*3;if(!off&&!close(i*4,q,tint,rough[i]))off=[i%cw,(i-i%cw)/cw,...[0,1,2].map(c=>[prev[i*4+c]-base[q+c],tint[q+c],base[q+c]].map(v=>+v.toFixed(1)))];rough[i]=0;for(let c=0;c<3;c++)l.paint[k*3+c]=tint[q+c]=past[q+c]=prev[i*4+c]-base[q+c];calm[i]=Math.min(calm[i],t)});
  misfit=Math.max(0,Math.min(9,misfit+(off?1:-1)));if(conf.debug&&off)bichum.say('셈 어긋남',{misfit,box:l.box,cell:off});
}
/** 화살표가 그려졌을 만한 자리 */
function pointed(i,recent){
  if(!drawn)return false;
  const x=(i%cw)*CELL,y=((i-i%cw)/cw)*CELL,r=conf.ratio||1,t=now();
  return arrow.some(a=>(recent?t-a[2]<420:a===arrow.at(-1))&&x>a[0]-36*r&&x<a[0]+38*r&&y>a[1]-36*r&&y<a[1]+44*r);
}
/** 화살표 그림이 실제로 놓일 좁은 자리 */
function under(i){
  const a=drawn&&arrow.at(-1);if(!a)return false;
  const x=(i%cw)*CELL,y=((i-i%cw)/cw)*CELL,r=conf.ratio||1;
  return x>a[0]-20*r&&x<a[0]+24*r&&y>a[1]-20*r&&y<a[1]+32*r;
}
const tile=i=>Math.floor((i-i%cw)/cw/TILE)*hot+Math.floor(i%cw/TILE);
/** 새 그림 한 장: 앞 그림과 견주어 움직인 칸을 찾는다 */
function look(next,px){
  steps=0;
  if(!frame){bichum.say('eye-see',conf.id);if(conf.debug)bichum.say('그림',{format:next.format,color:next.colorSpace?.toJSON?.(),size:[next.displayWidth,next.displayHeight]})}
  frame?.close();frame=next;idle=false;
  if(next.displayWidth!==W||next.displayHeight!==H)resize(next.displayWidth,next.displayHeight);
  const t=clock=now(),before=prev;prev=px;fresh=t;
  if(!before)return;
  let cells=[],stirred=0;
  for(let i=0,p=0;i<cw*ch;i++,p+=4){
    const still=!differ(px,p,before,p);if(!still)stirred++;
    if(!still&&calm[i]<t){stir[i]=t;if(!pointed(i,true))cells.push(i)}
  }
  // 새로 연 첫 그림: 화살표라도 달라졌으면 정말 끊겼던 것이고, 앞 그림과 똑같으면 헛걸음이다
  if(peek){if(peek==='따로 찍은 것')apart=stirred>3?800:Math.min(20000,apart*3);if(peek==='화살표')patience=stirred?1:Math.min(32,patience*2);if(conf.debug)bichum.say('다시 열어 봄',{peek,stirred,cells:cells.length});peek=''}
  if(conf.seen)for(const [id,l] of lines)if(!l.veiled&&!l.film&&hollow(l)){l.veiled=true;l.gone=l.turned=t;l.doubt=t+3000;dress(l,-1);const [a,b,e,f]=span(l.box),q=[];for(let y=b;y<f;y++)for(let x=a;x<e;x++)q.push(y*cw+x);unread(q);ports.glass?.postMessage({veil:[id]});if(conf.debug)bichum.say('빈 색',id)}
  // 움직이는 자리에서 읽은 글은 칸의 기준이 없으므로, 그림이 올 때마다 획으로 확인한다. 사라졌으면 바로 걷고, 잠깐 가려졌던 것이면 도로 보인다.
  for(const [id,l] of lines)if(l.film&&l.veiled===holds(l)){
    // 자꾸 엇갈리면 읽은 뒤에 글의 색이 달라진 것이다. (서서히 나타나던 글) 붙들지 말고 새로 읽는다.
    if(l.veiled&&(l.flips=(l.flips||0)+1)>2){l.film=false;l.doubt=t+3000;const [a,b,e,f]=span(l.box),q=[];for(let y=b;y<f;y++)for(let x=a;x<e;x++)q.push(y*cw+x);unread(q);continue}
    l.veiled=!l.veiled;if(conf.debug)bichum.say('자막',{id,veiled:l.veiled,same:l.same,from:l.tones.slice(0,60).filter((v,k)=>k%7===0).map(([x,y,a,b])=>[a|0,b|0,grey(x,y)|0].join('/'))});l.turned=t;if(l.veiled){l.gone=t;dress(l,-1)}else if(l.at)dress(l,1);ports.glass?.postMessage(l.veiled?{veil:[id]}:{show:[id]})}
  if(!cells.length)return;
  changed=t;
  // 글 입력 자리의 깜빡이는 막대: 가늘고 외따로 떨어진 움직임
  const bars=group(cells,2).filter(r=>r[2]-r[0]<=CELL*2&&r[3]-r[1]<=CELL*14);
  if(bars.length&&bars.length<4)cells=cells.filter(i=>{
    const x=(i%cw)*CELL,y=((i-i%cw)/cw)*CELL;
    if(!bars.some(r=>x>=r[0]&&x<r[2]&&y>=r[1]&&y<r[3]))return true;
    caret[i]=t+1500;return false;
  });
  // 되풀이해 움직이는 자리(영상, 움직이는 그림)는 오래 멈출 때까지 기다린다
  const fade=Math.exp((heatAt-t)/1800);heatAt=t;for(let i=0;i<heat.length;i++)heat[i]*=fade;
  const touched=new Set();
  for(const i of cells){moved[i]=t;if(!known(i))touched.add(tile(i))}      // 우리 색이 나타나고 사라진 것은 움직임으로 치지 않는다
  for(const k of touched){if(heat[k]<1)onset[k]=t;heat[k]++}
  // 가만히 있는 화살표 바로 밑이 바뀐 것은 화살표 모양이 달라진 것일 수 있어 색을 가리지 않는다. 새 글이면 tick이 알아챈다.
  const real=cells.filter(i=>!known(i)&&!under(i));
  if(!real.length)return;
  const rects=group(real,1),big=real.reduce((n,i)=>n+(heat[tile(i)]<=FILM),0)>cw*ch*.25,off=[];
  // 색이 놓인 자리가 바뀌면 곧바로 가린다. 다시 그대로가 되면 도로 보인다. 같은 줄의 다른 곳만 바뀌었으면 새로 읽을 때까지 둔다.
  for(const [id,l] of lines)if(!l.veiled&&(l.cores.some(c=>rects.some(r=>overlap(r,c)))||l.notes?.length&&rects.some(r=>overlap(r,l.box))&&!clean(l))){
    // 바탕만 움직이고 글자는 그대로인 줄(영상 위의 자막)은 가리지 않는다
    if(l.film)continue;
    if(l.pins?.length&&hottest(l.box)>BUSY&&holds(l)){l.film=true;continue}
    // 색이 나타나자마자 어긋났으면 밑의 글이 바뀌었거나 셈이 틀린 것이다. 걷어 보고 글이 그대로면 셈이 틀린 것으로 친다.
    if(l.at&&t-l.worn<700)l.clash=true;
    l.veiled=true;l.gone=l.turned=t;dress(l,-1);off.push(id);
  }
  if(off.length)ports.glass?.postMessage({veil:off,turn:big});
  if(conf.debug)bichum.say('why',{t:Math.round(t),off,rects:rects.slice(0,6),cells:real.length,job:!!job});
  if(big&&t-lastBig>900)ports.mind?.postMessage({turn:true});
  if(big)lastBig=t;
  if(job&&!job.film)ports.mind?.postMessage({cancel:rects});
}
/** 되풀이해 움직이는 자리인지. 쪽을 넘기거나 글이 한 줄씩 나타나며 잠깐 여러 번 바뀐 것은 영상으로 치지 않는다. */
const rolling=(k,t)=>heat[k]>BUSY&&t-onset[k]>700;
const hottest=b=>{const [x0,y0,x1,y1]=span(b);let n=0;for(let y=Math.floor(y0/TILE);y<=Math.floor((y1-1)/TILE);y++)for(let x=Math.floor(x0/TILE);x<=Math.floor((x1-1)/TILE);x++)n=Math.max(n,heat[y*hot+x]||0);return n};
/** 지금 화면 그림의 밝기 하나 */
function grey(x,y){
  const line=cw*CELL,px=shot;if(frame.format==='I420'||frame.format==='NV12'){const o=y*line+x;return px[o>>2]>>>(o&3)*8&255}
  const v=px[y*line+x];return .3*(v&255)+.59*(v>>>8&255)+.11*(v>>>16&255);
}
/** 빨강·초록·파랑이 화면 그림에서 가질 밝기 */
function greyOf(R,G,B){
  const f=frame,yuv=f.format==='I420'||f.format==='NV12',c=f.colorSpace,m=c?.matrix;if(!yuv)return .3*R+.59*G+.11*B;
  const [r,b]=m==='bt709'?[.2126,.0722]:m==='bt2020-ncl'?[.2627,.0593]:[.299,.114],Y=r*R+(1-r-b)*G+b*B;return c?.fullRange?Y:16+Y*219/255;
}
/**
 * 글자 아래에 뜻을 적은 자리에 새 글이 나타나지 않았는지. 바로 아래 글줄과 가까워 칸으로는 가릴 수 없으므로 화소로 본다.
 * 색이 화면 그림에 잡히는 컴퓨터에서는 우리 글씨도 보이므로, 그 바로 밑의 두 줄이 빈 바탕인지만 본다. 새 글은 그보다 키가 크다.
 */
function clean(l){
  if(!frame||!shot)return true;const t=now();
  for(const {box:[x0,y0,x1,y1],under} of l.notes||[]){
    if(!under)continue;const want=greyOf(...under),from=conf.seen?y1:y0,to=Math.min(H,conf.seen?y1+2:y1);let off=0;
    // 우리 뜻풀이 카드나 화살표가 놓인 칸은 셈에서 뺀다
    for(let y=from;y<to;y++)for(let x=x0;x<x1&&x<W;x++)if(Math.abs(grey(x,y)-want)>34){const i=Math.floor(y/CELL)*cw+Math.floor(x/CELL);if(calm[i]<=t&&!pointed(i)&&++off>2)return false}
  }
  return true;
}
/**
 * 글자의 획 자리들이 읽었을 때의 색 그대로인지 (pins: x, y, 원래 색 셋, 올린 색 셋과 진하기, 바탕색 셋). 바탕이 움직여도 글자가 그대로면 참이다.
 * 색이 화면 그림에 잡히는 컴퓨터에서는 우리 색이 비쳐 보인다. 밑의 글이 사라지면 바탕이 조금 비치므로, 그 차이의 절반까지만 봐준다.
 */
function holds(l){
  const p=l.pins;if(!p?.length||!frame||!shot)return false;
  l.tones??=Array.from({length:p.length/12},(_,k)=>{
    const o=k*12,a=p[o+8],at=i=>[p[o+i],p[o+i+1],p[o+i+2]],mix=c=>greyOf(...at(5).map((v,i)=>v*a+c[i]*(1-a))),was=greyOf(...at(2)),paper=greyOf(...at(9)),on=mix(at(2)),bare=mix(at(9));
    const loose=Math.min(20,Math.abs(paper-was)*.45),tight=Math.max(2.5,Math.min(4.5,Math.abs(on-bare)*.4));
    return [p[o],p[o+1],was,on,loose,tight,was<on?bare>was-loose&&bare<on+tight:bare<was+loose&&bare>on-tight,bare];
  });
  let same=0,all=0;const settled=now()-(l.turned||0)>400;
  for(const [x,y,was,on,loose,tight,odd] of l.tones){if(x>=W||y>=H)return false;if(pointed(Math.floor(y/CELL)*cw+Math.floor(x/CELL)))continue;all++;const v=grey(x,y),raw=Math.abs(v-was)<loose;
    // odd: 글이 사라진 모습이 원래 색과 우리 색 사이에 드는 자리. 색을 올리거나 걷은 지 좀 지났으면 지금 있어야 할 색하고만 견준다.
    if(!conf.seen?raw:odd&&settled?l.veiled?raw:Math.abs(v-on)<tight:was<on?v>was-loose&&v<on+tight:v<was+loose&&v>on-tight)same++}
  // 굵은 글자끼리는 다른 글자로 바뀌어도 열에 여덟 점까지 겹친다. (미술 → 생산) 그대로인 글은 거의 모든 점이 맞는다.
  l.same=all?+(same/all).toFixed(2):0;return all?l.same>=.9:!l.veiled;
}
/**
 * 색은 놓여 있는데 그 밑의 글은 사라졌는지. 읽는 사이에 글이 사라지고 바로 색이 올라오면, 색이 글자를 거의 다 덮고 있어 칸으로는 알 수 없다.
 * 비쳐 보이는 바탕의 밝기로 가린다. 색이 화면 그림에 잡히는 컴퓨터에서만 생기는 일이다.
 */
function hollow(l){
  if(!l.pins?.length)return false;if(!l.tones)holds(l);
  let n=0,all=0;for(const [x,y,,on,,tight,,bare] of l.tones||[]){if(Math.abs(on-bare)<tight*2||x>=W||y>=H)continue;all++;if(Math.abs(grey(x,y)-bare)<=tight)n++}
  return all>7&&n>all*.75;
}
/** 칸들을 가까운 것끼리 묶어 네모로 (화소 자리) */
function group(cells,reach){
  const on=new Set(cells),out=[];
  for(const c of cells){
    if(!on.has(c))continue;
    let x0=cw,y0=ch,x1=0,y1=0;const stack=[c];on.delete(c);
    while(stack.length){
      const i=stack.pop(),x=i%cw,y=(i-x)/cw;
      if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      for(let dy=-reach;dy<=reach;dy++)for(let dx=-reach*2;dx<=reach*2;dx++){
        const nx=x+dx,ny=y+dy,n=ny*cw+nx;
        if(nx>=0&&ny>=0&&nx<cw&&ny<ch&&on.has(n)){on.delete(n);stack.push(n)}
      }
    }
    out.push([x0*CELL,y0*CELL,Math.min(W,(x1+1)*CELL),Math.min(H,(y1+1)*CELL)]);
  }
  return out;
}
const span=b=>[Math.max(0,Math.floor(b[0]/CELL)),Math.max(0,Math.floor(b[1]/CELL)),Math.min(cw,Math.ceil(b[2]/CELL)),Math.min(ch,Math.ceil(b[3]/CELL))];
/** 우리가 그린 것(다시 보인 색, 뜻 카드)이 바뀌는 동안은 그 자리를 보지 않는다 */
function hush(box,ms){const t=now()+ms,[x0,y0,x1,y1]=span([box[0]-CELL*2,box[1]-CELL*2,box[2]+CELL*2,box[3]+CELL*2]);for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)calm[y*cw+x]=t}
/** 멈춘 자리를 골라 읽게 한다 */
function tick(){
  if(!frame||!ports.mind||!prev)return;
  if(stale(now())){bichum.say('eye-stale',conf.id);return}
  if(conf.seen===null){probe();return}
  if(probing)return;
  const t=clock=now();
  if(idle&&!job)return;                         // 지난번에 다 훑었고 그 뒤로 바뀐 것이 없다
  learn(t);
  for(const l of lines.values())if(l.learn&&t>l.learn)wear(l,t);else if(l.fit&&t>l.fit&&!l.learn)fit(l);
  // 바탕의 움직임이 끝난 글줄은 보통 글줄로 돌아온다. 색이 화면 그림에 잡히면 색을 걷고 다시 읽는 대신, 색까지 놓인 지금 모습을 기준으로 삼는다. (깜빡이지 않는다)
  for(const l of lines.values())if(l.film&&!astir(l,t)){if(conf.seen&&!l.veiled&&holds(l)&&clean(l)){if(t-l.turned>300)adopt(l)}else if(l.at)l.film=false}
  // 가렸던 글줄이 그대로면 다시 보인다 (화살표가 지나갔거나 창이 잠깐 덮었던 자리)
  const on=[];
  for(const [id,l] of lines)if(l.veiled&&!l.film&&!(l.doubt>t)&&l.cores.every(c=>settled(c,t))&&clean(l)){
    // 올리자마자 셈과 어긋난 색은 글이 아닌 것에 칠했을 수도 있다. 색을 걷은 채로 한 번 더 읽어 보고, 그래도 글이 있으면 믿는다.
    if(l.clash&&!sure(l.box,t)){l.clash=false;unread(l.at.filter(i=>i>=0));continue}
    l.veiled=false;l.turned=t;on.push(id);
    if(l.at){if(l.clash){l.clash=false;l.learn=t+320;for(const i of l.at)if(i>=0)calm[i]=t+400}dress(l,1)}
  }
  if(on.length)ports.glass?.postMessage({show:on});
  if(job){
    if(t-job.at<30000)return;
    unread(job.cells);job=null;                 // 답이 오지 않으면 기다리지 말고 다시 읽는다
  }
  // 화살표나 뜻풀이에 가린 채로 읽은 자리는, 그것이 떠나면 차이가 거의 보이지 않아도 꼭 한 번 다시 읽는다
  for(const [k,c] of ours)if(c.till<t)ours.delete(k);
  const cards=conf.seen?[...ours.values()].map(c=>c.box):[],tip=shade(),shades=[tip,...cards].filter(Boolean);
  blind=blind.filter(b=>{if(shades.some(s=>overlap(s,b)))return true;const [a,c,d,e]=span(b);for(let y=c;y<e;y++)for(let x=a;x<d;x++)base[(y*cw+x)*3]=-999;return false});
  const zone=conf.area||[0,0,W,H],[zx0,zy0,zx1,zy1]=span(zone),near=[];
  // 움직이는 바탕 위에 색이 놓여 있는 줄의 칸은 그 움직임이 끝난 다음에 읽는다. 지금 적어 두면 우리 색까지 화면의 모습으로 외운다.
  let busy=0,soon=0,cells=[];const films=[],kept=new Set();
  for(const l of lines.values())if(l.film&&!l.veiled&&astir(l,t))for(const c of [l.box,...l.cores]){const [a,b,e,f]=span(c);for(let y=b;y<f;y++)for(let x=a;x<e;x++)kept.add(y*cw+x)}
  for(let y=zy0;y<zy1;y++)for(let x=zx0;x<zx1;x++){
    const i=y*cw+x;
    if(known(i))continue;
    if(caret[i]>t||calm[i]>t||kept.has(i)){soon++;if(kept.has(i)&&t-moved[i]<1100&&rolling(tile(i),t))films.push(i);continue}
    const still=t-Math.max(moved[i],stir[i]),warm=heat[tile(i)];
    if(still<1100&&rolling(tile(i),t)){soon++;films.push(i);if(still<SETTLE&&warm<=FILM)busy++;continue}
    if(still<SETTLE){busy++;continue}
    (pointed(i)?near:cells).push(i);
  }
  if(near.length&&beneath(near,t))cells=cells.concat(near);
  // 계속 움직이는 자리(영상, 넘기는 화면)도 BEAT마다 한 번은 읽는다. 멈춘 글이 먼저다.
  if(films.length>3&&t-filmed>rest&&(!cells.length||t-filmed>rest*2)&&roll(films,t,tip,shades))return;
  if(!cells.length){
    waiting=null;
    // 할 일이 없는 틈에, 방금 읽은 곳을 더 크게 한 번 훑어 흐릿하거나 빠진 글을 찾는다
    if(later.length&&!busy&&!films.length&&t-changed>450&&t-filmed>450&&tidy(t,tip,shades))return;
    // 더 볼 것이 없으면 새 그림이 오거나 마우스가 움직일 때까지 쉰다
    const a=arrow.at(-1),still=!a||t-a[2]>900,left=bet&&(!a||Math.hypot(a[0]-bet.at[0],a[1]-bet.at[1])>=120*(conf.ratio||1));
    idle=!busy&&!soon&&!later.length&&still&&!left&&![...ours.values()].some(c=>c.till<1/0)&&![...lines.values()].some(l=>l.veiled||l.fit||l.learn||t-l.worn<800);
    return;
  }
  waiting??=t;
  // 넓게 바뀌는 중이면(쪽 넘김) 조금 더 기다려 한 번에 읽는다. 영상은 끝나지 않으므로 여기서 세지 않는다.
  if(busy>(zx1-zx0)*(zy1-zy0)*.12&&t-lastBig<1200&&t-waiting<BEAT-SETTLE)return;
  const skip=conf.hide||[];let dirty=group(cells,2).filter(r=>!skip.some(s=>r[0]>=s[0]&&r[1]>=s[1]&&r[2]<=s[2]&&r[3]<=s[3]));
  const settle=()=>{for(const i of cells){const q=i*3,p=i*4;for(let k=0;k<3;k++)base[q+k]=prev[p+k]-tint[q+k]}};
  if(!dirty.length){settle();return}
  // 위아래로 멀리 떨어진 곳이 함께 바뀌었으면 넓은 곳부터 한 곳씩 읽는다
  const pad=44*margin*(conf.ratio||1),bands=[];
  for(const r of dirty.sort((a,b)=>a[1]-b[1])){const b=bands.at(-1),n=(r[2]-r[0])*(r[3]-r[1]);if(b&&r[1]-b.y1<pad*4){b.rects.push(r);b.y1=Math.max(b.y1,r[3]);b.n+=n}else bands.push({rects:[r],y0:r[1],y1:r[3],n})}
  if(bands.length>1){
    const b=bands.reduce((a,b)=>b.n>a.n?b:a);dirty=b.rects;
    cells=cells.filter(i=>{const y=(i-i%cw)/cw*CELL;return y>=b.y0&&y<b.y1});
  }
  // 가로로는 끝까지 읽는다. 글줄이 잘리지 않게 위아래로 여유를 둔다.
  let y0=Math.min(...dirty.map(r=>r[1]))-pad,y1=Math.max(...dirty.map(r=>r[3]))+pad;
  for(const {box} of lines.values())if(box[1]<y1&&box[3]>y0){y0=Math.min(y0,box[1]-6);y1=Math.max(y1,box[3]+6)}
  // 화면 그림의 색은 두 점에 하나씩 들어 있어 짝수 자리에서 자른다
  y0=Math.max(zone[1],Math.floor(y0))&~1;y1=Math.min(zone[3],Math.ceil(y1));
  const x0=Math.max(0,Math.floor(zone[0]))&~1,x1=Math.min(W,Math.ceil(zone[2])),w=Math.min(W-x0,x1-x0+1&~1),h=Math.min(H-y0,Math.round(y1-y0)+1&~1);
  if(w<16||h<12){settle();return}
  // 같은 띠 안에 아직 움직이는 칸이 있으면 조금만 더 기다린다. 나누어 읽으면 색이 깜빡인다.
  if(t-waiting<BEAT-SETTLE)for(let y=Math.floor(y0/CELL);y<Math.min(ch,Math.ceil(y1/CELL));y++)for(let x=zx0;x<zx1;x++){
    const i=y*cw+x;
    if(t-moved[i]<SETTLE&&!known(i)&&caret[i]<t&&!rolling(tile(i),t))return;
  }
  // 막 걷은 색이 화면 그림에서 사라진 것이 확실할 때까지 그 둘레는 읽지 않는다
  fading=fading.filter(f=>t-f.at<200||fresh<f.at+120&&t-f.at<700);
  if(fading.some(f=>overlap(f.box,[x0,y0,x0+w,y0+h])))return;
  waiting=null;
  // 색이 화면 그림에 잡히는 컴퓨터에서, 색이 놓인 자리 자체를 새로 읽어야 하면(화살표 밑이라 미뤄 두었던 변화) 그 줄의 색부터 걷는다
  const hit=new Set(cells),old=[];
  if(conf.seen)for(const [id,l] of lines)if(!l.veiled&&!(l.film&&astir(l,t))&&l.cores.some(c=>{const [a,b,e,f]=span(c);for(let y=b;y<f;y++)for(let x=a;x<e;x++)if(hit.has(y*cw+x))return true})){l.veiled=true;l.film=false;l.turned=t;l.doubt=t+700;dress(l,-1);old.push(id)}      // 멈춘 자막은 이제 보통 글로 다시 읽는다
  if(old.length){ports.glass?.postMessage({veil:old});return}       // 색이 화면 그림에서 사라진 다음에 읽는다
  // 가려 둔 줄은 이제 옛것이다. 색이 그대로인 줄은 새로 읽은 줄이 대신할 때까지 둔다.
  // 색이 있던 칸은, 우연히 앞 모습과 비슷해 보여도 새로 읽은 것으로 적는다.
  const drop=[],anew=new Set();for(const [id,l] of lines)if(l.veiled&&dirty.some(r=>overlap(r,l.box))){lines.delete(id);drop.push(id);for(const i of l.at||[])if(i>=0&&i>=Math.floor(y0/CELL)*cw&&i<Math.ceil((y0+h)/CELL)*cw)anew.add(i)}
  for(const i of cells)anew.delete(i);
  const worn=conf.seen?[...lines].filter(([,l])=>!l.veiled&&overlap(l.box,[x0,y0,x0+w,y0+h])).map(([id])=>id):[];      // 읽는 쪽이 이 색들을 걷어 내고 읽는다
  // 읽을 자리(dirty) 말고도 아직 알 수 없는 칸들. 여기 놓인 글자는 예전에 읽은 것을 믿지 않는다.
  // 우연히 앞 화면과 비슷해 보여 그대로인 줄 안 칸은 기준을 지금 모습으로 새로 적는다. 묵은 기준은 조금씩 어긋난다.
  const doubt=[];for(let y=Math.floor(y0/CELL);y<Math.min(ch,Math.ceil((y0+h)/CELL));y++)for(let x=zx0;x<zx1;x++){
    const i=y*cw+x,q=i*3,p=i*4;
    if(!known(i)||anew.has(i))doubt.push(i);
    else if(!tint[q]&&!tint[q+1]&&!tint[q+2]&&close(p,q)&&!pointed(i)&&calm[i]<t)for(let k=0;k<3;k++)base[q+k]=prev[p+k];
  }
  cells=cells.concat([...anew]);
  // 이번에 읽는 칸이 아니면서 아직 알 수 없는 칸(영상, 막 닫힌 뜻풀이): 여기 걸린 글은 멈춘 다음에 읽는다
  const mine=new Set(cells),murky=group(doubt.filter(i=>!mine.has(i)),1);
  const now1=job={id:++serial,cells,at:t};
  settle();const odd=group(doubt,1);
  {const b=[Math.floor(y0),Math.ceil(y0+h)];later=later.filter(v=>v[0]<b[0]||v[1]>b[1]);for(let a=b[0];a<b[1];a+=Math.ceil(H/3))later.push([Math.max(0,a-(a>b[0]?40:0)),Math.min(b[1],a+Math.ceil(H/3))])}
  if(conf.debug)bichum.say('read',{t:Math.round(t),y:[y0,y1],dirty:dirty.slice(0,8),n:cells.length});
  const held=[...lines].filter(([,l])=>l.film&&!l.veiled&&astir(l,t)).map(([id])=>id);
  hand(now1,x0,y0,w,h,{dirty,odd,murky,drop,worn,held,arrow:tip,shades,hide:skip.concat(cards),force:losses>1,scale:conf.scale||1});
}
/** 움직임이 끝난 글줄을, 색이 놓인 모습 그대로 아는 자리로 적는다. 여기가 바뀌면 색을 걷고 새로 읽는다. */
function adopt(l){
  l.film=false;for(const c of [l.box,...l.cores]){const [a,b,e,f]=span(c);for(let y=b;y<f;y++)for(let x=a;x<e;x++){const i=y*cw+x,q=i*3,p=i*4;if(!known(i))for(let k=0;k<3;k++)base[q+k]=prev[p+k]-tint[q+k]}}
  later.push([Math.max(0,Math.floor(l.box[1])-40),Math.min(H,Math.ceil(l.box[3])+40)]);
}
/** 글줄 둘레가 아직도 움직이고 있는지 */
const astir=(l,t)=>{const [x0,y0,x1,y1]=span(l.box);for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(t-moved[y*cw+x]<1100)return true;return false};
/** 그림의 한 부분을 오려 읽기 일꾼에게 건넨다 */
function hand(mine,x,y,w,h,more){
  const old=[];for(const [id,l] of lines)if(l.film&&l.veiled&&mine.at-l.gone>1200){lines.delete(id);old.push(id)}      // 사라진 지 오래된 자막은 잊는다
  if(old.length)more.drop=[...(more.drop||[]),...old];
  crop(frame,x,y,w,h).then(pixels=>{if(job===mine)ports.mind.postMessage({region:{id:mine.id,era,rect:[x,y],w,h,H,debug:conf.debug,sheer:!!conf.seen,notes:!!conf.notes,ratio:conf.ratio||1,dirty:[],odd:[],murky:[],drop:[],worn:[],held:[],...more,pixels}})})
    .catch(e=>{if(job===mine){unread(mine.cells);job=null}bichum.say('note','그림 꺼내기 오류 '+String(e?.stack??e).slice(0,300))});
}
/** 계속 움직이는 자리를 한 번 읽는다. 자막처럼 바탕만 움직이고 글자는 그대로인 글을 찾는다. */
function roll(films,t,tip,shades){
  const zone=conf.area||[0,0,W,H],skip=conf.hide||[],box=[1/0,1/0,0,0];
  // 이미 색칠했고 글자가 그대로인 줄의 자리는 새로 읽을 까닭이 없다. (멈춘 자리의 보통 글줄도 마찬가지다)
  // 가려 둔 보통 글줄은 거의 다 움직이는 자리에 들어 있을 때만 버린다. 한쪽만 걸친 줄은 보통 읽기가 맡는다. 여기서 버리면 나머지 반쪽을 다시 읽을 까닭이 사라진다.
  const now0=new Set(films),within=l=>{const [a,b,e,f]=span(l.box);let n=0,all=0;for(let y=b;y<f;y++)for(let x=a;x<e;x++){all++;if(now0.has(y*cw+x))n++}return n>all*.5},gone=l=>l.veiled&&(l.film||within(l));
  const kept=[...lines].filter(([,l])=>!gone(l)),rects=group(films,3).filter(r=>r[2]-r[0]>=32&&r[3]-r[1]>=14&&!skip.some(s=>overlap(r,s)));
  if(!rects.length){filmed=t;return false}
  for(const r of rects){box[0]=Math.min(box[0],r[0]);box[1]=Math.min(box[1],r[1]);box[2]=Math.max(box[2],r[2]);box[3]=Math.max(box[3],r[3])}
  const pad=12*(conf.ratio||1),x0=Math.max(0,Math.floor(Math.max(zone[0],box[0]-pad)))&~1,y0=Math.max(0,Math.floor(Math.max(zone[1],box[1]-pad)))&~1,w=Math.min(W,Math.ceil(Math.min(zone[2],box[2]+pad)))-x0&~1,h=Math.min(H,Math.ceil(Math.min(zone[3],box[3]+pad)))-y0&~1;
  if(w<40||h<16){filmed=t;return false}
  fading=fading.filter(f=>t-f.at<200||fresh<f.at+120&&t-f.at<700);if(fading.some(f=>overlap(f.box,[x0,y0,x0+w,y0+h])))return false;
  // 글자가 바뀐 줄은 이제 옛것이다
  const drop=[];for(const [id,l] of lines)if(gone(l)&&overlap(l.box,[x0,y0,x0+w,y0+h])){lines.delete(id);drop.push(id)}
  const mine=job={id:++serial,cells:[],at:t,film:true};waiting=null;
  const worn=conf.seen?[...lines].filter(([,l])=>!l.veiled&&overlap(l.box,[x0,y0,x0+w,y0+h])).map(([id])=>id):[];
  if(conf.debug)bichum.say('read',{t:Math.round(t),film:true,box:[x0,y0,w,h],held:kept.filter(([,l])=>l.film).map(([id,l])=>[id,holds(l),l.same,...(l.tones||[]).slice(0,4).map(([x,y,a,b])=>[a|0,b|0,grey(x,y)|0].join('/'))])});
  hand(mine,x0,y0,w,h,{film:true,dirty:rects,drop,worn,held:kept.map(([id])=>id),arrow:tip,shades,hide:skip,scale:Math.min(conf.scale||1,Math.max(.4,900/w))});
  return true;
}
/** 읽은 곳을 더 크게 한 번 더 훑는다. 도중에 화면이 바뀌면 그만둔다. */
function tidy(t,tip,shades){
  const [y0,y1]=later.shift(),zone=conf.area||[0,0,W,H],top=Math.max(zone[1],y0)&~1,x0=Math.max(0,Math.floor(zone[0]))&~1,w=Math.min(W-x0,Math.ceil(zone[2])-x0+1&~1),h=Math.min(H-top,Math.ceil(Math.min(zone[3],y1))-top+1&~1);
  if(w<40||h<16)return false;
  const mine=job={id:++serial,cells:[],at:t,careful:true},murky=[];for(let y=Math.floor(top/CELL);y<Math.min(ch,Math.ceil((top+h)/CELL));y++)for(let x=0;x<cw;x++){const i=y*cw+x;if(!known(i))murky.push(i)}
  const worn=conf.seen?[...lines].filter(([,l])=>!l.veiled&&overlap(l.box,[x0,top,x0+w,top+h])).map(([id])=>id):[];
  hand(mine,x0,top,w,h,{careful:true,murky:group(murky,1),worn,held:[...lines].filter(([,l])=>l.film&&!l.veiled).map(([id])=>id),arrow:tip,shades,hide:(conf.hide||[]).concat(conf.seen?[...ours.values()].map(c=>c.box):[]),scale:Math.min(1,(conf.scale||1)*1.34)});
  return true;
}
/** 화살표가 멈춘 뒤에 바뀐 칸인지. 화살표가 와서 생긴 차이가 아니라 그 밑의 글이 바뀐 것이다. */
const since=i=>{const a=arrow.at(-1);return !!a&&stir[i]>a[2]+250};
/** 네모 안이 읽었을 때의 모습 그대로 멈춰 있는지 */
function settled(box,t){
  const [x0,y0,x1,y1]=span(box);
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=y*cw+x;if(t-moved[i]<120||!known(i)&&(!pointed(i)||since(i))&&caret[i]<t&&calm[i]<t)return false}
  return true;
}
/**
 * 화살표 둘레의 바뀐 칸들이 화살표 그림 때문인지, 그 밑에 새 글이 나타난 것인지.
 * 화살표가 멈춘 뒤에 바뀌었거나 화살표 그림(foot)보다 넓게 바뀌었으면 새 글이다. (정답 칸을 누르면 바로 그 자리에 답이 나타난다)
 */
let foot=[7,11,26,33],bet=null;                 // 누르는 점에서 왼쪽·위·오른쪽·아래로 화살표 그림이 차지하는 길이
/** 화살표가 가리고 있는 네모 */
function shade(){const a=drawn&&arrow.at(-1),r=conf.ratio||1;return a?[a[0]-foot[0]*r-2,a[1]-foot[1]*r-2,a[0]+foot[2]*r+2,a[1]+foot[3]*r+2]:null}
function beneath(near,t){
  const a=arrow.at(-1),r=conf.ratio||1;if(!a||t-a[2]<300)return false;
  const far=[0,0,0,0];let x0=cw,y0=ch,x1=0,y1=0,late=false;
  for(const i of near){
    const x=i%cw,y=(i-x)/cw;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(since(i))late=true;
    [a[0]-(x+1)*CELL,a[1]-(y+1)*CELL,x*CELL-a[0],y*CELL-a[1]].forEach((v,k)=>{if(v/r>far[k])far[k]=v/r});
  }
  if(far.some((v,k)=>v>foot[k])){
    // 화살표가 떠난 뒤 화면이 예전 그대로면 새 글이 아니라 큰 화살표였다. 그 크기를 배워 둔다.
    if(near.every(i=>base[i*3]>-500))bet={far,at:a,cells:near.slice(),was:near.map(i=>[...base.subarray(i*3,i*3+3)])};
    return true;
  }
  // 좁은 자리면 화살표 모양이 바뀐 것일 수도 있다. 칠해 둔 색이 그대로 있는 글줄 위라면 건드리지 않는다.
  const box=[x0*CELL,y0*CELL,(x1+1)*CELL,(y1+1)*CELL];
  return late&&![...lines.values()].some(l=>!l.veiled&&overlap(l.box,box));
}
/**
 * 화살표가 멀리 떠나면, 아까 새 글로 본 것이 큰 화살표였는지 따져 본다.
 * 단추가 밝아졌다 돌아온 것이나 진짜 글과 헷갈리지 않게, 글이 읽히지 않았고 늘 같은 크기로 세 번 나타날 때에만 화살표의 크기로 배운다.
 */
const rests=[];
function learn(t){
  const a=arrow.at(-1),r=conf.ratio||1;if(!bet||a&&Math.hypot(a[0]-bet.at[0],a[1]-bet.at[1])<120*r)return;
  if(bet.cells.some(i=>t-stir[i]<150))return;
  if(bet.cells.filter((i,k)=>same(prev,i*4,bet.was[k],0)).length>bet.cells.length*.8){
    rests.push(bet.far);if(rests.length>6)rests.shift();
    const like=rests.filter(v=>v.every((x,k)=>Math.abs(x-bet.far[k])<10));
    if(like.length>2)foot=foot.map((v,k)=>Math.min(110,Math.max(v,...like.map(f=>f[k]+4))));
  }
  bet=null;
}
/** 이 자리를 조금 전에 다시 읽어 보았는지. 아니면 읽어 본 것으로 적어 두고 거짓을 돌려준다. */
function sure(box,t){
  checked=checked.filter(c=>t-c.at<8000);if(checked.some(c=>overlap(c.box,box)))return true;
  checked.push({box,at:t});return false;
}
/** 이 칸들은 아직 읽지 않은 것으로 돌린다 */
function unread(cells){for(const i of cells)base[i*3]=-999}
/** 읽기가 끝났다 */
function done(m){
  if(!job||m.done!==job.id)return;
  const j=job;job=null;idle=false;
  if(j.film||j.careful){
    // 느린 컴퓨터에서는 영상을 읽느라 다른 일이 밀리지 않게, 걸린 시간의 세 배는 쉰다
    if(j.film){filmed=j.at;rest=Math.max(BEAT,Math.min(2500,(now()-j.at)*3))}
    bichum.say('eye-read',{id:conf.id,ms:m.ms,count:m.count,wait:Math.round(now()-j.at),lost:!!m.lost,...(j.film?{film:true}:{careful:true})});return;
  }
  if(m.count)bet=null;if(m.hid?.length)blind.push(...m.hid);
  // 읽는 사이에 바뀌었거나 큰 글자가 잘렸다: 그 자리를 다시 읽는다. 자꾸 바뀌는 자리는 세 번째에는 끝까지 읽는다.
  losses=m.lost?losses+1:0;
  if(m.lost&&losses<6||m.cut&&margin<8){if(m.cut)margin*=2.5;unread(j.cells)}else margin=1;
  bichum.say('eye-read',{id:conf.id,ms:m.ms,count:m.count,wait:Math.round(now()-j.at),lost:!!m.lost,cut:!!m.cut});
}
/** 그리는 창이 색을 올렸다 */
function painted(m){
  idle=false;if(m.era!==undefined&&m.era!==era)return;
  const take=id=>{const l=lines.get(id);if(!l)return;if(!l.veiled)dress(l,-1);lines.delete(id)};
  if(conf?.debug&&(m.on||m.off))bichum.say('그려짐',{on:(m.on||[]).map(v=>[v[0],v[6]?'영상':'',v[3]?'가림':'']),off:m.off,lines:[...lines].map(([id,l])=>id+(l.film?'영':'')+(l.veiled?'가':'')).join(' ')});
  for(const id of m.off||[])take(id);
  for(const [id,box,cores,veiled,shift,pins,film,notes] of m.on||[]){
    take(id);const l={box,cores:cores.map(c=>[c[0]+1,c[1]+1,c[2]-1,c[3]-1]),veiled,pins,film,notes,turned:now(),gone:now()};lines.set(id,l);
    // 영상 위의 글은 읽는 사이에 사라졌을 수 있다. 가린 채로 올려 두고, 지금도 그대로일 때만 보인다. 잠깐이라도 보였다 걷으면 그 색을 글로 읽고 또 칠하게 된다.
    if(film){l.veiled=!holds(l);if(l.veiled&&!veiled&&conf.seen)fading.push({box,at:now()});if(l.veiled!==veiled)ports.glass?.postMessage(l.veiled?{veil:[id]}:{show:[id]});continue}
    if(!shift||!frame)continue;
    Object.assign(l,toned(shift));
    if(!veiled){dress(l,1);if(misfit>4){l.learn=now()+320;for(const i of l.at)if(i>=0)calm[i]=now()+400}}
  }
  if(m.card){ours.set(m.name||'tip',{box:m.card,till:m.open?1/0:now()+600});if(conf?.seen)hush(m.card,m.open?1e9:500)}
}
addEventListener('message',e=>{
  const name=e.data?.port;if(!name)return;
  const p=ports[name]=e.ports[0];
  p.onmessage=({data})=>{if(name==='mind'){if(data.done!==undefined)done(data)}else painted(data)};
  p.start?.();
});
bichum.hear((name,value)=>{
  if(name==='watch'){conf=value;globalThis.__start=start;if(conf.debug)globalThis.__cut=()=>{dead=alive}}
  else if(name==='rest'){stop();wipe()}
  else if(name==='zone'){Object.assign(conf,value);again()}
  else if(name==='hide'){if(conf)conf.hide=value}
  else if(name==='beat'){if(conf)beat(value)}
  else if(name==='proof'){if(conf)proof(value)}
  else if(name==='again')again();
  else if(name==='point'&&conf){idle=false;const r=conf.ratio||1;if(!value){arrow.length=0;return}const a=arrow.at(-1),t=now();
    // 그림이 온 뒤 0.1초 안의 움직임은 그 그림에 이미 찍혔을 수 있다
    if(drawn&&a&&t-fresh>100&&Math.hypot(value[0]*r-a[0],value[1]*r-a[1])>3){if(!steps)owed=t;steps++}
    arrow.push([value[0]*r,value[1]*r,t]);if(arrow.length>12)arrow.shift()}
});
/** 화면 전체를 처음부터 다시 읽는다 */
function again(){
  if(!W)return;
  wipe();base.fill(-999);heat.fill(0);
  if(conf.seen)moved.fill(now()+260);           // 지운 색이 화면에서 사라진 다음에 읽는다
}
bichum.say('eye-ready');
