// 화면을 지켜보다가 멈춘 자리의 그림만 읽기 일꾼에게 건넨다.
// 화면은 여기에서 비교하고 버린다. 저장하거나 보내지 않는다.
const CELL=8,SETTLE=170,TINY=9;                 // 칸의 크기(화소), 멈춘 것으로 보는 시간, 무시할 만큼 작은 차이 (밝기 3에 해당)
const ports={};let conf,stream,feed,frame=null,W=0,H=0,cw=0,ch=0,timer,alive=0;
let prev,base,bare,moved,mute,limit,calm,inked,caret,heat,heatAt=0,hot=0;
let probing=false,job=null,serial=0,margin=1,lastBig=0,arrow=[],drawn=true,waiting=null;
const lines=new Map();                          // 색칠한 글줄 번호 → {box, veiled}
let shot=null;                                  // 그림 한 장의 화소
const now=()=>performance.now();
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const TILE=8;                                   // 움직임을 세는 큰 칸 = 작은 칸 8개

async function start(){
  stop();
  const turn=++alive,size={width:conf.width,height:conf.height};
  let s;
  // 마우스 화살표는 빼고 받는다. 안 되는 컴퓨터에서는 넣은 채로 받고, 화살표 자리를 따로 봐준다.
  try{s=await navigator.mediaDevices.getDisplayMedia({audio:false,video:{cursor:'never',width:{ideal:size.width},height:{ideal:size.height},frameRate:{ideal:10,max:12}}})}
  catch{
    s=await navigator.mediaDevices.getUserMedia({audio:false,video:{mandatory:{chromeMediaSource:'desktop',chromeMediaSourceId:conf.source,minWidth:size.width,maxWidth:size.width,minHeight:size.height,maxHeight:size.height,maxFrameRate:10}}});
  }
  if(turn!==alive){s.getTracks().forEach(t=>t.stop());return}
  stream=s;
  const track=s.getVideoTracks()[0],settings=track.getSettings();
  drawn=settings.cursor!=='never';
  track.addEventListener('ended',()=>{if(turn===alive)bichum.say('eye-lost',conf.id)});
  feed=new MediaStreamTrackProcessor({track,maxBufferSize:1}).readable.getReader();
  timer=setInterval(tick,50);
  (async()=>{for(;;){
    const {done,value}=await feed.read();
    if(done||turn!==alive){value?.close();return}
    try{const px=await shrink(value);if(turn!==alive){value.close();return}look(value,px)}catch(e){value.close();bichum.say('note','보기 오류 '+String(e?.stack??e).slice(0,300))}
  }})().catch(()=>{});
  // 화면을 받기로 했는데 그림이 오지 않으면 처음부터 다시 한다
  setTimeout(()=>{if(turn===alive&&!frame)bichum.say('eye-lost',conf.id)},6000);
  if(conf.debug)bichum.say('eye-on',{id:conf.id,settings});
}
/** 화면의 한 부분을 원래 크기 그대로 */
let cut=null;
async function crop(f,x,y,width,height){
  const own=f.clone(),n=width*height*4;
  try{if(cut?.length!==n)cut=new Uint8ClampedArray(n);await own.copyTo(cut,{rect:{x,y,width,height},format:'RGBA'});return cut}
  catch{const g=new OffscreenCanvas(width,height).getContext('2d',{alpha:false,willReadFrequently:true});g.drawImage(own,x,y,width,height,0,0,width,height);return g.getImageData(0,0,width,height).data}
  finally{own.close()}
}
/**
 * 우리가 올린 색이 화면 그림에 잡히는 컴퓨터인지 확인한다. 윈도우 판과 그림을 받는 방식에 따라 다르다.
 * 거의 보이지 않는 옅은 네모를 잠깐 올렸다 내리며 그 자리의 색이 따라 바뀌는지 본다.
 */
async function probe(){
  if(probing||conf.seen!==null)return;
  probing=true;const turn=alive,wait=ms=>new Promise(r=>setTimeout(r,ms)),SIDE=4;let seen=null;
  for(const [fx,fy] of [[.5,.62],[.22,.3],[.7,.8],[.35,.55]]){
    while(turn===alive&&(!prev||!ports.glass))await wait(30);
    if(turn!==alive){probing=false;return}
    const x0=Math.floor(cw*fx),y0=Math.floor(ch*fy);
    const tone=()=>{const v=[0,0,0];for(let y=0;y<SIDE;y++)for(let x=0;x<SIDE;x++)for(let k=0;k<3;k++)v[k]+=prev[((y0+y)*cw+x0+x)*4+k]/SIDE/SIDE;return v};
    const before=tone();ports.glass.postMessage({probe:[x0*CELL,y0*CELL,SIDE*CELL]});await wait(420);
    const during=tone();ports.glass.postMessage({probe:null});await wait(340);
    if(turn!==alive){probing=false;return}
    if(!differ(before,0,tone(),0)){seen=differ(before,0,during,0);break}
  }
  conf.seen=seen??true;probing=false;
  bichum.say('eye-probe',{id:conf.id,seen:conf.seen,sure:seen!==null});
}
function stop(){
  alive++;clearInterval(timer);timer=null;
  feed?.cancel().catch(()=>{});feed=null;
  stream?.getTracks().forEach(t=>t.stop());stream=null;
  frame?.close();frame=null;W=H=0;job=null;lines.clear();
}
function resize(w,h){
  W=w;H=h;cw=Math.ceil(w/CELL);ch=Math.ceil(h/CELL);const n=cw*ch;
  prev=null;base=new Float32Array(n*3).fill(-999);bare=new Float32Array(n*3).fill(-999);
  moved=new Float64Array(n).fill(now());mute=new Float64Array(n);limit=new Float64Array(n);caret=new Float64Array(n);calm=new Float64Array(n);inked=new Uint8Array(n);
  hot=Math.ceil(cw/TILE);heat=new Float32Array(hot*Math.ceil(ch/TILE));heatAt=now();
  wipe();ports.glass?.postMessage({size:[w,h,Math.abs(w-conf.width)<3]});
}
function wipe(){lines.clear();if(job)job.dead=true;job=null;ports.glass?.postMessage({clear:true});ports.mind?.postMessage({clear:true})}
const differ=(a,p,b,q)=>3*Math.abs(a[p]-b[q])+1.4*(Math.abs(a[p+1]-b[q+1])+Math.abs(a[p+2]-b[q+2]))>TINY;
const same=(px,p,b,q)=>b[q]>=0&&!differ(px,p,b,q);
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
/** 이 칸이 읽어 둔 모습 그대로인지. 우리 색이 함께 잡히는 컴퓨터에서는 색을 거둔 모습도 그대로로 본다. */
const known=i=>same(prev,i*4,base,i*3)||inked[i]===1&&same(prev,i*4,bare,i*3);
/** 화살표가 그려졌을 만한 자리 */
function pointed(i,recent){
  if(!drawn)return false;
  const x=(i%cw)*CELL,y=((i-i%cw)/cw)*CELL,r=conf.ratio||1,t=now();
  return arrow.some(a=>(recent?t-a[2]<420:a===arrow.at(-1))&&x>a[0]-36*r&&x<a[0]+38*r&&y>a[1]-36*r&&y<a[1]+44*r);
}
/** 새 그림 한 장: 앞 그림과 견주어 움직인 칸을 찾는다 */
function look(next,px){
  if(!frame)bichum.say('eye-see',conf.id);
  frame?.close();frame=next;
  if(next.displayWidth!==W||next.displayHeight!==H)resize(next.displayWidth,next.displayHeight);
  const t=now(),before=prev;prev=px;
  if(!before)return;
  let cells=[];
  for(let i=0,p=0;i<cw*ch;i++,p+=4){
    const still=!differ(px,p,before,p);
    if(mute[i]>t){                              // 우리 색이 올라오는 자리
      const q=i*3;for(let k=0;k<3;k++)base[q+k]=px[p+k];
      if(!still)mute[i]=Math.min(limit[i],Math.max(mute[i],t+320));
    }else if(!still&&calm[i]<t&&!pointed(i,true))cells.push(i);
  }
  if(!cells.length)return;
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
  for(const i of cells){moved[i]=t;touched.add(Math.floor((i-i%cw)/cw/TILE)*hot+Math.floor(i%cw/TILE))}
  for(const k of touched)heat[k]++;
  const real=cells.filter(i=>!known(i));
  if(!real.length)return;
  const rects=group(real,1),big=real.length>cw*ch*.25,off=[];
  // 바뀐 자리의 색은 곧바로 가린다. 다시 그대로가 되면 도로 보인다.
  for(const [id,l] of lines)if(!l.veiled&&rects.some(r=>overlap(r,l.box))){l.veiled=true;off.push(id)}
  if(off.length)ports.glass?.postMessage({veil:off});
  if(conf.debug)bichum.say('why',{t:Math.round(t),off,rects:rects.slice(0,6),cells:real.length,job:!!job});
  if(big&&t-lastBig>900)ports.mind?.postMessage({turn:true});
  if(big)lastBig=t;
  if(job){job.gone.push(...rects);ports.mind?.postMessage({cancel:rects})}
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
  if(conf.seen===null){probe();return}
  if(probing)return;
  const t=now();
  // 가렸던 글줄이 그대로면 다시 보인다 (화살표가 지나갔거나 창이 잠깐 덮었던 자리)
  const on=[];
  for(const [id,l] of lines){
    if(!l.veiled)continue;
    const [x0,y0,x1,y1]=span(l.box);let ok=true;
    for(let y=y0;y<y1&&ok;y++)for(let x=x0;x<x1;x++){const i=y*cw+x;if(t-moved[i]<120||!known(i)&&!pointed(i)&&caret[i]<t&&calm[i]<t){ok=false;if(conf.debug&&t-(l.told||0)>700){l.told=t;bichum.say('veiled',{id,x,y,box:l.box,moved:Math.round(t-moved[i]),known:known(i),inked:inked[i],now:[prev[i*4],prev[i*4+1],prev[i*4+2]],base:[base[i*3],base[i*3+1],base[i*3+2]],bare:[bare[i*3],bare[i*3+1],bare[i*3+2]],arrow:arrow.at(-1)})}break}}
    if(ok){l.veiled=false;on.push(id)}
  }
  if(on.length){
    ports.glass?.postMessage({show:on});
    if(conf.seen)for(const id of on)hush(lines.get(id).box,450);
  }
  if(job)return;
  const zone=conf.area||[0,0,W,H],[zx0,zy0,zx1,zy1]=span(zone),cells=[];
  let busy=0,fresh=0;
  for(let y=zy0;y<zy1;y++)for(let x=zx0;x<zx1;x++){
    const i=y*cw+x;
    if(caret[i]>t||calm[i]>t||known(i))continue;
    const still=t-moved[i];
    if(still<SETTLE){busy++;continue}
    if(still<1100&&heat[Math.floor(y/TILE)*hot+Math.floor(x/TILE)]>4)continue;
    cells.push(i);if(!pointed(i))fresh++;
  }
  if(!fresh){waiting=null;return}
  // 넓게 바뀌는 중이면 조금 더 기다려 한 번에 읽는다
  if(busy>(zx1-zx0)*(zy1-zy0)*.12&&t-lastBig<1200)return;
  const skip=conf.hide||[],dirty=group(cells,2).filter(r=>!skip.some(s=>r[0]>=s[0]&&r[1]>=s[1]&&r[2]<=s[2]&&r[3]<=s[3]));
  const settle=()=>{for(const i of cells){const q=i*3,p=i*4;inked[i]=0;for(let k=0;k<3;k++)base[q+k]=prev[p+k]}};
  if(!dirty.length){settle();return}
  // 가로로는 끝까지 읽는다. 글줄이 잘리지 않게 위아래로 여유를 둔다.
  const pad=44*margin*(conf.ratio||1);
  let y0=Math.min(...dirty.map(r=>r[1]))-pad,y1=Math.max(...dirty.map(r=>r[3]))+pad;
  for(const {box} of lines.values())if(box[1]<y1&&box[3]>y0){y0=Math.min(y0,box[1]-6);y1=Math.max(y1,box[3]+6)}
  // 화면 그림의 색은 두 점에 하나씩 들어 있어 짝수 자리에서 자른다
  y0=Math.max(zone[1],Math.floor(y0))&~1;y1=Math.min(zone[3],Math.ceil(y1));
  const x0=Math.max(0,Math.floor(zone[0]))&~1,x1=Math.min(W,Math.ceil(zone[2])),w=Math.min(W-x0,x1-x0+1&~1),h=Math.min(H-y0,Math.round(y1-y0)+1&~1);
  if(w<16||h<12){settle();return}
  // 같은 띠 안에 아직 움직이는 칸이 있으면 조금만 더 기다린다. 나누어 읽으면 색이 깜빡인다.
  waiting??=t;
  if(t-waiting<900)for(let y=Math.floor(y0/CELL);y<Math.min(ch,Math.ceil(y1/CELL));y++)for(let x=zx0;x<zx1;x++){
    const i=y*cw+x;
    if(t-moved[i]<SETTLE&&!known(i)&&caret[i]<t&&heat[Math.floor(y/TILE)*hot+Math.floor(x/TILE)]<=4)return;
  }
  waiting=null;
  // 색이 함께 잡히는 컴퓨터에서는 읽을 줄의 색을 먼저 거두고, 화면에서 사라진 다음에 읽는다
  if(conf.seen){
    const off=[];for(const [id,l] of lines)if(!l.veiled&&dirty.some(r=>overlap(r,l.box))){l.veiled=true;off.push(id)}
    if(off.length){ports.glass?.postMessage({veil:off});for(const id of off){const [a,b,c,d]=span(lines.get(id).box);for(let y=b;y<d;y++)for(let x=a;x<c;x++)moved[y*cw+x]=t+140}return}
  }
  settle();
  for(const [id,l] of lines)if(dirty.some(r=>overlap(r,l.box)))lines.delete(id);
  const now1=job={id:++serial,gone:[],dirty,at:t};
  if(conf.debug)bichum.say('read',{t:Math.round(t),y:[y0,y1],dirty:dirty.slice(0,8),n:cells.length});
  crop(frame,x0,y0,w,h).then(pixels=>{if(job===now1)ports.mind.postMessage({region:{id:now1.id,rect:[x0,y0],w,h,H,dirty,scale:conf.scale||1,pixels}})})
    .catch(e=>{if(job===now1)job=null;bichum.say('note','그림 꺼내기 오류 '+String(e?.stack??e).slice(0,300))});
}
/** 읽기가 끝났다 */
function done(m){
  if(!job||m.done!==job.id)return;
  const j=job;job=null;
  if(m.lost||m.cut&&margin<8){
    // 읽는 사이에 바뀌었거나 큰 글자가 잘렸다: 그 자리를 다시 읽는다
    if(m.cut)margin*=2.5;
    for(const r of j.dirty){const [x0,y0,x1,y1]=span(r);for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){base[(y*cw+x)*3]=-999;inked[y*cw+x]=0}}
  }else margin=1;
  bichum.say('eye-read',{id:conf.id,ms:m.ms,count:m.count,wait:Math.round(now()-j.at),lost:!!m.lost,cut:!!m.cut});
}
/** 그리는 창이 색을 올렸다 */
function painted(m){
  for(const [id,box] of m.on||[])lines.set(id,{box,veiled:false});
  for(const id of m.off||[])lines.delete(id);
  if(m.card&&conf?.seen)hush(m.card,m.open?1e9:500);
  if(!conf?.seen)return;                        // 색이 화면 그림에 잡히지 않는 컴퓨터
  // 색이 화면 그림에 나타날 때까지, 그리고 가라앉을 때까지 그 자리는 우리 색으로 본다
  const t=now();
  for(const [,b] of m.on||[]){
    const [x0,y0,x1,y1]=span([b[0]-CELL*2,b[1]-CELL*2,b[2]+CELL*2,b[3]+CELL*2]);
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const i=y*cw+x,q=i*3;mute[i]=t+700;limit[i]=t+3000;
      // 읽을 때의 모습(색이 없는 화면)을 따로 적어 둔다
      if(!inked[i]){inked[i]=1;for(let k=0;k<3;k++)bare[q+k]=base[q+k]}
    }
  }
}
addEventListener('message',e=>{
  const name=e.data?.port;if(!name)return;
  const p=ports[name]=e.ports[0];
  p.onmessage=({data})=>{if(name==='mind'){if(data.done!==undefined)done(data)}else painted(data)};
  p.start?.();
});
bichum.hear((name,value)=>{
  if(name==='watch'){conf=value;globalThis.__start=start}
  else if(name==='rest'){stop();ports.mind?.postMessage({clear:true});ports.glass?.postMessage({clear:true})}
  else if(name==='zone'){Object.assign(conf,value);again()}
  else if(name==='hide'){if(conf)conf.hide=value}
  else if(name==='again')again();
  else if(name==='point'&&conf){const r=conf.ratio||1;arrow.push([value[0]*r,value[1]*r,now()]);if(arrow.length>6)arrow.shift()}
});
/** 화면 전체를 처음부터 다시 읽는다 */
function again(){
  if(!W)return;
  wipe();base.fill(-999);inked.fill(0);heat.fill(0);
  if(conf.seen)moved.fill(now()+260);           // 지운 색이 화면에서 사라진 다음에 읽는다
}
bichum.say('eye-ready');
