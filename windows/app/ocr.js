// 화면 글자 읽기. 그림은 이 프로그램 밖으로 나가지 않는다.
// 글자 찾기 PP-OCRv6 tiny, 글자 읽기 korean PP-OCRv5 mobile (PaddleOCR, Apache 2.0) — 캐치헌터와 같은 모델이다.
// 모든 좌표는 화면의 실제 화소다.

const MEAN=[.485,.456,.406],STD=[.229,.224,.225];

/** RGBA 그림을 글자 찾기 모델의 입력으로. 줄일 때는 여러 점을 섞어 가는 획을 지킨다. */
export function shrink(px,w,h,W,H){
  const n=W*H,out=new Float32Array(3*n),sx=w/W,sy=h/H;
  const kr=1/(255*STD[0]),kg=1/(255*STD[1]),kb=1/(255*STD[2]),mr=MEAN[0]/STD[0],mg=MEAN[1]/STD[1],mb=MEAN[2]/STD[2];
  if(sx===1&&sy===1){
    for(let i=0,p=0;i<n;i++,p+=4){out[i]=px[p]*kr-mr;out[n+i]=px[p+1]*kg-mg;out[2*n+i]=px[p+2]*kb-mb}
    return out;
  }
  const kx=Math.min(3,Math.max(1,Math.round(sx))),ky=Math.min(3,Math.max(1,Math.round(sy))),k=1/(kx*ky);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let r=0,g=0,b=0;
    for(let j=0;j<ky;j++){
      const v=Math.min(h-1,((y+(j+.5)/ky)*sy)|0)*w;
      for(let i=0;i<kx;i++){const p=(v+Math.min(w-1,((x+(i+.5)/kx)*sx)|0))*4;r+=px[p];g+=px[p+1];b+=px[p+2]}
    }
    const at=y*W+x;out[at]=r*k*kr-mr;out[n+at]=g*k*kg-mg;out[2*n+at]=b*k*kb-mb;
  }
  return out;
}

/** 글자일 확률 지도 → 글줄 상자 [왼쪽, 위, 오른쪽, 아래]. 화면 글은 반듯하므로 기울기는 보지 않는다. */
export function findRows(map,W,H,w,h,{ink=.2,sure=.4,grow=1.4}={}){
  const seen=new Uint8Array(W*H),stack=[],out=[],fx=w/W,fy=h/H;
  for(let start=0;start<W*H;start++){
    if(seen[start]||map[start]<=ink)continue;
    let sum=0,count=0,x0=W,x1=0,y0=H,y1=0;
    seen[start]=1;stack.push(start);
    while(stack.length){
      const at=stack.pop(),x=at%W,y=(at-x)/W;
      sum+=map[at];count++;
      if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      for(let dy=-1;dy<2;dy++){
        const ny=y+dy;if(ny<0||ny>=H)continue;
        for(let dx=-1;dx<2;dx++){
          const nx=x+dx,n=ny*W+nx;
          if(nx<0||nx>=W||seen[n]||map[n]<=ink)continue;
          seen[n]=1;stack.push(n);
        }
      }
    }
    if(count<12||sum/count<sure)continue;
    const bw=x1+1-x0,bh=y1+1-y0,extra=bw*bh*grow/(bw+bh)/2;
    const l=Math.max(0,(x0-extra)*fx),t=Math.max(0,(y0-extra)*fy),r=Math.min(w,(x1+1+extra)*fx),b=Math.min(h,(y1+1+extra)*fy);
    if(b-t<8||r-l<8||b-t>(r-l)*1.7)continue;      // 세로로 긴 것은 글줄이 아니다
    out.push([l,t,r,b]);
  }
  return out.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
}

/**
 * 한 줄인데 갈라져 나온 상자들을 잇는다. 모눈이나 줄 공책 위의 글은 선이 지나는 자리에서 낱말이 둘로 갈라진다.
 * 상자는 글자보다 넉넉하게 넓혀 두었으므로, 같은 줄에서 서로 겹치거나 맞닿았으면 띄어쓰기 하나보다 가까운 것이다.
 */
export function join(boxes,tone){
  const out=[];
  for(const b of boxes.slice().sort((a,b)=>a[0]-b[0])){
    const h=b[3]-b[1],a=out.findLast(a=>{
      const k=a[3]-a[1],low=Math.min(h,k),gap=b[0]-a[2];
      return gap<low*.06&&b[2]>a[2]&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>low*.62&&Math.max(h,k)<low*1.75&&Math.abs(tone(a)-tone(b))<22;
    });
    if(a){a[1]=Math.min(a[1],b[1]);a[2]=b[2];a[3]=Math.max(a[3],b[3])}else out.push(b.slice());
  }
  return out.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
}

const lum=(px,p)=>(px[p]*3+px[p+1]*6+px[p+2])/10;

/** 네모 안에서 가장 흔한 밝기 = 바탕색의 밝기 */
export function ground(px,w,[l,t,r,b]){
  l=Math.floor(l);t=Math.floor(t);r=Math.ceil(r);b=Math.ceil(b);
  const hist=new Uint32Array(26);
  for(let y=t;y<b;y+=Math.max(1,(b-t)>>4))for(let x=l;x<r;x+=2)hist[(lum(px,(y*w+x)*4)/10)|0]++;
  let top=0;for(let i=1;i<26;i++)if(hist[i]>hist[top])top=i;
  return top*10+5;
}
/** 글줄의 바탕색 밝기와 세로줄마다의 획의 양 */
export function columns(px,w,[l,t,r,b]){
  l=Math.floor(l);t=Math.floor(t);r=Math.ceil(r);b=Math.ceil(b);
  const n=r-l,bg=ground(px,w,[l,t,r,b]);let far=0;
  for(let y=t;y<b;y+=2)for(let x=l;x<r;x+=2)far=Math.max(far,Math.abs(lum(px,(y*w+x)*4)-bg));
  const cut=Math.max(26,far*.3),ink=new Uint16Array(n),bars=[],long=Math.max(40,(b-t)*1.8);
  for(let y=t;y<b;y++)for(let x=0,p=(y*w+l)*4,run=0;x<=n;x++,p+=4){
    if(x<n&&Math.abs(lum(px,p)-bg)>cut){run++;continue}
    // 글자 몇 개를 가로지르는 긴 줄은 밑줄이다. 획으로 세면 띄어 쓴 자리가 메워진다.
    if(run>long)bars.push([y-t,x-run,x]);else for(let k=x-run;k<x;k++)ink[k]++;
    run=0;
  }
  return {l,t,r,b,bg,dark:bg<118,far,ink,bars};
}

/** 글줄에서 획이 있는 네모와 그 그림의 지문. 화면을 밀어 올려도 같은 글줄은 같은 지문이 나온다. */
export function print(px,w,col){
  const {l,t,r,b,bg,ink}=col,cut=Math.max(26,col.far*.3);let x0=0,x1=r-l,y0=t,y1=b;
  while(x0<x1&&!ink[x0])x0++;while(x1>x0&&!ink[x1-1])x1--;
  if(x1-x0<4)return;
  const any=y=>{for(let x=l+x0,p=(y*w+x)*4;x<l+x1;x++,p+=4)if(Math.abs(lum(px,p)-bg)>cut)return true;return false};
  while(y0<y1&&!any(y0))y0++;while(y1>y0&&!any(y1-1))y1--;
  let h=0x811c9dc5,k=0x9e3779b9;
  for(let y=y0;y<y1;y++)for(let x=l+x0,p=(y*w+x)*4;x<l+x1;x++,p+=4){const v=(px[p]>>3)^(px[p+1]>>2)*37^(px[p+2]>>3)*101;h=Math.imul(h^v,0x01000193);k=Math.imul(k+v+(k<<6),0x85ebca6b)^(k>>>13)}
  return {key:(x1-x0)+'x'+(y1-y0)+':'+(h>>>0).toString(36)+(k>>>0).toString(36),left:l+x0};
}
/** 너무 긴 글줄은 띄어 쓴 자리에서 나눈다. 모델이 한 번에 읽는 길이가 정해져 있다. */
export function pieces(col,most=17){
  const {l,r,t,b,ink}=col,h=b-t,limit=h*most,out=[];
  if(r-l<=limit*1.12)return [[l,t,r,b]];
  let from=0;const n=r-l;
  while(n-from>limit*1.12){
    // 한도 안에서 가장 넓은 빈자리. 뒤쪽일수록 좋다.
    let best=-1,at=0,run=0;
    for(let x=from+Math.floor(limit*.45);x<Math.min(n,from+limit);x++){
      if(ink[x])run=0;else{
        run++;
        const score=Math.min(run,h*.6)/h+.25*(x-from)/limit;
        if(run>=h*.16&&score>best){best=score;at=x-(run>>1)}
      }
    }
    if(best<0)at=from+Math.floor(limit);
    out.push([l+from,t,l+at,b]);from=at;
  }
  out.push([l+from,t,r,b]);
  return out;
}

/** 글줄 하나를 높이 48의 띠로 (모델 입력은 -1~1) */
export function strip(px,w,h,[l,t,r,b],height=48,most=960){
  const long=r-l,thick=b-t,W=Math.max(16,Math.min(most,Math.ceil(height*long/thick)));
  const k=Math.min(3,Math.max(1,Math.round(thick/height))),out=new Float32Array(3*height*W),n=height*W,z=1/(127.5*k*k);
  for(let y=0;y<height;y++)for(let x=0;x<W;x++){
    let R=0,G=0,B=0;
    for(let j=0;j<k;j++)for(let i=0;i<k;i++){
      const fx=Math.max(0,Math.min(w-1.001,l+(x+(i+.5)/k)/W*long-.5)),fy=Math.max(0,Math.min(h-1.001,t+(y+(j+.5)/k)/height*thick-.5));
      const x0=fx|0,y0=fy|0,dx=fx-x0,dy=fy-y0,o=(y0*w+x0)*4,m=o+w*4;
      const a=(1-dx)*(1-dy),d=dx*(1-dy),e=(1-dx)*dy,f=dx*dy;
      R+=px[o]*a+px[o+4]*d+px[m]*e+px[m+4]*f;
      G+=px[o+1]*a+px[o+5]*d+px[m+1]*e+px[m+5]*f;
      B+=px[o+2]*a+px[o+6]*d+px[m+2]*e+px[m+6]*f;
    }
    const at=y*W+x;out[at]=B*z-1;out[n+at]=G*z-1;out[2*n+at]=R*z-1;
  }
  return {data:out,width:W};
}

/** 읽기 모델의 답 → 글자와 가운데 자리(0~1) */
export function decode(scores,offset,steps,letters,used=1){
  const size=letters.length,out=[];let last=0,run=0;
  for(let t=0;t<steps;t++){
    let best=0,top=-1;const o=offset+t*size;
    for(let i=0;i<size;i++)if(scores[o+i]>top){top=scores[o+i];best=i}
    if(best&&best===last){const c=out.at(-1);run++;c.at+=((t+.5)/steps/used-c.at)/run;if(top>c.sure)c.sure=top}
    else if(best){run=1;out.push({c:letters[best],at:(t+.5)/steps/used,sure:top})}
    last=best;
  }
  while(out.length&&out[0].c===' ')out.shift();
  while(out.length&&out.at(-1).c===' ')out.pop();
  return out;
}

const HAN=/[가-힣]/;
/**
 * 글자마다 왼쪽·오른쪽 자리를 화소에 맞춘다. 모델이 알려 주는 가운데 자리는 조금씩 어긋나므로
 * 두 글자 사이에서 획이 가장 적은 세로줄을 경계로 삼는다.
 */
export function place(found,box,col){
  const long=box[2]-box[0],h=col.b-col.t,mid=found.map(g=>box[0]+g.at*long-col.l),ink=col.ink,n=ink.length;
  const gaps=[];
  for(let i=1;i<found.length;i++)if(HAN.test(found[i].c)&&HAN.test(found[i-1].c))gaps.push(mid[i]-mid[i-1]);
  gaps.sort((a,b)=>a-b);
  const pitch=gaps.length?gaps[gaps.length>>1]:h*.62;
  const cut=(want,reach)=>{
    let best=Infinity,at=Math.round(want);
    for(let x=Math.max(0,Math.ceil(want-reach));x<=Math.min(n,want+reach);x++){
      const a=ink[x-1]||0,b=ink[x]||0,cost=3*Math.min(a,b)+.4*(a+b)+Math.abs(x-want)*.22;
      if(cost<best){best=cost;at=x}
    }
    return at;
  };
  // 한글은 글자마다 차지하는 폭이 같다. 이웃이 한글이면 두 글자의 한가운데, 숫자나 쉼표면 반 폭 떨어진 곳에서 경계를 찾는다.
  const right=[],left=[],reach=pitch*.26,half=pitch*.5;
  for(let i=0;i<found.length;i++){
    const h=HAN.test(found[i].c),next=found[i+1],near=next&&HAN.test(next.c)&&h&&mid[i+1]-mid[i]<pitch*1.45;
    if(near){const at=cut((mid[i]+mid[i+1])/2,Math.min(reach,(mid[i+1]-mid[i])*.36));right[i]=at;left[i+1]=at}
    else{
      right[i]=h?cut(mid[i]+half,reach*.8):next?cut(HAN.test(next.c)?mid[i+1]-half:(mid[i]+mid[i+1])/2,reach*.7):cut(mid[i]+pitch*.4,reach);
      if(next)left[i+1]=HAN.test(next.c)?Math.max(right[i],cut(mid[i+1]-half,reach*.8)):right[i];
    }
  }
  left[0]=cut(mid[0]-(HAN.test(found[0].c)?half:pitch*.4),reach);
  found.forEach((g,i)=>{
    let a=Math.max(0,left[i]),b=Math.min(n,right[i]);
    if(b<=a)b=Math.min(n,a+1);
    // 띄어 쓴 자리와 맞닿은 글자는 실제 획까지만
    while(a<b&&!ink[a])a++;
    while(b>a&&!ink[b-1])b--;
    g.l=col.l+a;g.r=col.l+b;
  });
  return found;
}

/** ort: onnxruntime-node 또는 onnxruntime-web. 모양이 같다. */
export async function createReader({ort,find,read,letters,threads=2}){
  const options={executionProviders:[ort.kind==='web'?'wasm':'cpu'],graphOptimizationLevel:'all',intraOpNumThreads:threads,interOpNumThreads:1,logSeverityLevel:3};
  const finder=await ort.InferenceSession.create(find,options),reader=await ort.InferenceSession.create(read,options);
  const run=async(s,data,dims)=>{const out=await s.run({[s.inputNames[0]]:new ort.Tensor('float32',data,dims)});return out[s.outputNames[0]]};
  const book=new Map();       // 읽은 글줄 기억 (이 프로그램이 켜져 있는 동안 메모리에만)
  /**
   * px: RGBA. 되돌리는 값: [{box:[l,t,r,b], bg, dark, letters:[{c,sure,l,r}]}]
   * skip(box): 읽지 않아도 되는 글줄, part(rows): 읽는 대로 조금씩 알려 준다, stop(): 그만둘 때
   */
  async function look(px,w,h,{scale=1,stop=()=>false,skip=()=>false,part,batch=6,chunk=6}={}){
    const W=Math.max(32,Math.ceil(w*scale/32)*32),H=Math.max(32,Math.ceil(h*scale/32)*32);
    const map=await run(finder,shrink(px,w,h,W,H),[1,3,H,W]);
    if(stop())return null;
    const all=join(findRows(map.data,W,H,w,h),b=>ground(px,w,b)).filter(b=>!skip(b)).map(box=>columns(px,w,box)).filter(c=>c.far>34),done=[],rows=[],again=[];
    for(const col of all){
      const id=print(px,w,col),old=id&&book.get(id.key);col.id=id;
      if(!old){rows.push(col);continue}
      book.delete(id.key);book.set(id.key,old);
      again.push({box:[col.l,col.t,col.r,col.b],bg:col.bg,dark:col.dark,bars:col.bars,letters:old.map(g=>({...g,l:g.l+id.left,r:g.r+id.left}))});
    }
    const known=again.filter(v=>v.letters.length);
    done.push(...known);if(part&&known.length)await part(known);
    // 큰 글씨부터 읽는다. 멀리서 보는 글이 먼저 칠해진다.
    rows.sort((a,b)=>Math.round((b.b-b.t)/10)-Math.round((a.b-a.t)/10)||a.t-b.t);
    for(let from=0;from<rows.length;from+=chunk){
      const some=rows.slice(from,from+chunk),parts=some.map(()=>[]);
      const jobs=some.flatMap((col,row)=>pieces(col).map(box=>({row,box,...strip(px,w,h,box)}))).sort((a,b)=>a.width-b.width);
      for(let i=0;i<jobs.length;){
        // 너비가 비슷한 것끼리 묶어 읽는다
        let j=i+1;while(j<jobs.length&&j-i<batch&&jobs[j].width<=Math.max(jobs[i].width*1.25,jobs[i].width+48))j++;
        const group=jobs.slice(i,j),width=Math.max(64,Math.ceil(group.at(-1).width/8)*8),data=new Float32Array(group.length*3*48*width);
        group.forEach((g,k)=>{for(let c=0;c<3;c++)for(let y=0;y<48;y++)data.set(g.data.subarray((c*48+y)*g.width,(c*48+y+1)*g.width),(k*3*48+c*48+y)*width)});
        const out=await run(reader,data,[group.length,3,48,width]),steps=out.dims[1],size=out.dims[2];
        group.forEach((g,k)=>parts[g.row].push({box:g.box,letters:decode(out.data,k*steps*size,steps,letters,g.width/width)}));
        if(stop())return null;
        i=j;
      }
      const ready=some.map((col,i)=>{
        const list=parts[i].sort((a,b)=>a.box[0]-b.box[0]).filter(p=>p.letters.length),row=[];
        list.forEach((p,k)=>{if(k)row.push({c:' ',sure:1,l:p.box[0],r:p.box[0]});row.push(...place(p.letters,p.box,col))});
        if(col.id){book.set(col.id.key,row.map(g=>({c:g.c,sure:g.sure,l:g.l-col.id.left,r:g.r-col.id.left})));if(book.size>900)book.delete(book.keys().next().value)}
        return {box:[col.l,col.t,col.r,col.b],bg:col.bg,dark:col.dark,bars:col.bars,letters:row};
      }).filter(v=>v.letters.length);
      done.push(...ready);
      if(part&&ready.length)await part(ready);
    }
    return done;
  }
  return {look};
}
