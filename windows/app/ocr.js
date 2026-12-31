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

const HAN=/[가-힣]/,lum=(px,p)=>(px[p]*3+px[p+1]*6+px[p+2])/10;

/**
 * 바탕색의 밝기 = 네모 안에서 가장 흔한 밝기. 글자를 둘러싼 네모의 맨 위와 맨 아래는 바탕이므로 더 크게 친다.
 * 굵은 글씨나 사진 위의 글에서는 글자의 색이 가장 흔하기 때문이다.
 */
export function ground(px,w,[l,t,r,b]){
  l=Math.floor(l);t=Math.floor(t);r=Math.ceil(r);b=Math.ceil(b);
  const hist=new Uint32Array(26),step=Math.max(1,(b-t)>>4),rim=Math.max(2,Math.round((b-t)/step*.35));
  for(let y=t;y<b;y+=step)for(let x=l;x<r;x+=2)hist[(lum(px,(y*w+x)*4)/10)|0]++;
  for(const y of [t,t+1,b-2,b-1])for(let x=l;x<r;x+=2)hist[(lum(px,(y*w+x)*4)/10)|0]+=rim;
  let top=0;for(let i=1;i<26;i++)if(hist[i]>hist[top])top=i;
  return top*10+5;
}
/**
 * 줄 사이가 좁은 글은 찾기 모델이 위아래 줄을 한 덩어리로 보거나 몇 줄을 빠뜨린다. 가로줄마다 획의 양을 세어 글줄의 띠를 직접 찾고,
 * 모델이 준 상자가 띠와 맞지 않는 곳만 띠로 바꾼다. 띠의 높이가 고르지 않으면(그림, 표, 나란한 다단) 손대지 않는다.
 */
export function rake(px,w,h,boxes){
  const half=v=>{const s=v.slice().sort((a,b)=>a-b);return s[s.length>>1]},wide=b=>b[2]-b[0],tall=b=>b[3]-b[1];
  // near: 옆으로 이만큼(글줄 높이의 배수) 떨어진 상자까지 한 덩어리로 본다
  const gather=(boxes,near)=>{
    const group=boxes.map((_,i)=>i),find=i=>{while(group[i]!==i)i=group[i];return i};
    for(let i=0;i<boxes.length;i++)for(let j=0;j<i;j++){
      const a=boxes[i],b=boxes[j],low=Math.min(tall(a),tall(b)),side=Math.min(a[2],b[2])-Math.max(a[0],b[0]);
      if((near?side>-low*near:side>Math.min(wide(a),wide(b))*.3)&&Math.max(a[1],b[1])-Math.min(a[3],b[3])<low*.5){const x=find(i),y=find(j);if(x!==y)group[Math.max(x,y)]=Math.min(x,y)}
    }
    const blocks=new Map();boxes.forEach((b,i)=>{const k=find(i);if(!blocks.has(k))blocks.set(k,[]);blocks.get(k).push(b)});
    const out=[...blocks.values()].flatMap(list=>near&&!bare(px,w,h,list,boxes)?list:comb(px,w,h,list,half,boxes,!!near));
    if(!out.some(b=>b.made))return out;
    // 옆 덩어리에서 온 조각이 새로 만든 글줄 안에 들어 있으면 뺀다
    const kept=[];for(const b of out.sort((a,b)=>!!b.made-!!a.made||wide(b)-wide(a)))if(!kept.some(k=>k.made&&Math.max(0,Math.min(k[2],b[2])-Math.max(k[0],b[0]))*Math.max(0,Math.min(k[3],b[3])-Math.max(k[1],b[1]))>wide(b)*tall(b)*.45))kept.push(b);
    return kept;
  };
  // 모델이 조각만 잡은 곳은, 찾은 띠를 발판으로 한 번 더 넓혀 본다
  let out=gather(boxes,0);for(let turn=0;turn<3;turn++){const was=out;out=gather(was,1.2);if(out.length===was.length&&out.every(b=>was.includes(b)))break}
  return out.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
}
/** 상자 바로 위나 아래에, 어느 상자도 덮지 않은 획이 넉넉히 있는지 */
function bare(px,w,h,list,boxes){
  return list.some(b=>{
    const [l,t,r,e]=b.map(Math.round),bg=ground(px,w,b),n=Math.round((e-t)*.5),near=boxes.filter(q=>q!==b&&q[0]<r&&q[2]>l&&q[1]<e+n&&q[3]>t-n);let ink=0,all=0;
    for(const [from,to] of [[Math.max(0,t-n),t],[e,Math.min(h,e+n)]])for(let y=from;y<to;y+=2)for(let x=l;x<r;x+=2){all++;if(Math.abs(lum(px,(y*w+x)*4)-bg)>40&&!near.some(q=>x>=q[0]&&x<q[2]&&y>=q[1]&&y<q[3]))ink++}
    return ink>all*.06;
  });
}
function comb(px,w,h,list,half,boxes,wider){
  let x0=Math.floor(Math.min(...list.map(b=>b[0]))),x1=Math.ceil(Math.max(...list.map(b=>b[2])));
  // 글줄의 한 조각만 잡혔으면, 그 높이에서 획이 이어지는 데까지 옆으로 넓혀 본다. 한 글자의 너비만으로는 줄의 띠가 고르게 보이지 않는다.
  if(wider)for(const b of list){
    const [l,t,r,e]=b.map(Math.round),reach=(e-t)*1.1,bg=ground(px,w,b),has=x=>{let n=0;for(let y=t;y<e;y+=2)if(Math.abs(lum(px,(y*w+x)*4)-bg)>40)n++;return n&&n*2<(e-t)*.98};
    let a=l,z=r;for(let x=l-1;x>=0&&a-x<reach;x--)if(has(x))a=x;for(let x=r;x<w&&x-z<reach;x++)if(has(x))z=x+1;x0=Math.min(x0,a);x1=Math.max(x1,z);
  }
  const c0=Math.floor(Math.min(...list.map(b=>b[1]))),c1=Math.ceil(Math.max(...list.map(b=>b[3])));
  const unit=half(list.map(b=>b[3]-b[1])),y0=Math.max(0,Math.floor(c0-unit*4)),y1=Math.min(h,Math.ceil(c1+unit*4)),n=x1-x0,bg=ground(px,w,[x0,c0,x1,c1]);
  let far=0,flat=0,all=0;for(let y=c0;y<c1;y+=3)for(let x=x0;x<x1;x+=2){const d=Math.abs(lum(px,(y*w+x)*4)-bg);all++;if(d<=12)flat++;if(d>far)far=d}
  if(far<=34||flat<all*.45)return list;
  const cut=Math.max(26,far*.3),long=Math.max(40,unit*1.6),on=new Uint8Array(n*(y1-y0)),rows=new Uint32Array(y1-y0);
  for(let y=y0;y<y1;y++)for(let x=0,p=(y*w+x0)*4,run=0,o=(y-y0)*n;x<=n;x++,p+=4){
    if(x<n&&Math.abs(lum(px,p)-bg)>cut){run++;continue}
    if(run&&run<=long){on.fill(1,o+x-run,o+x);rows[y-y0]+=run}
    run=0;
  }
  const inner=rows.subarray(c0-y0,c1-y0),some=[...inner].filter(Boolean).sort((a,b)=>a-b);if(some.length<9)return list;
  const peak=some[Math.floor(some.length*.8)];let bands=null,m=0;
  // 한글은 네모꼴이다. 띠의 높이보다 글자가 훨씬 넓으면, 한 줄이 가운데의 성긴 자리에서 위아래로 갈라진 것이다.
  const flatten=(q,part=.5)=>{const col=new Uint8Array(n),runs=[];for(let y=q[0];y<q[1];y++)for(let x=0,o=(y-y0)*n;x<n;x++)col[x]|=on[o+x];for(let x=0,from=-1;x<=n;x++){if(x<n&&col[x]){if(from<0)from=x}else if(from>=0){if(x-from>(q[1]-q[0])*.3)runs.push(x-from);from=-1}}return runs.length?runs.sort((a,b)=>a-b)[Math.floor(runs.length*part)]/(q[1]-q[0]):9};
  for(const part of [.03,.08,.15,.24]){
    const thr=Math.max(1,peak*part),all=[];let from=-1;
    for(let y=0;y<=rows.length;y++){const ink=y<rows.length&&rows[y]>thr;if(ink&&from<0)from=y;if(!ink&&from>=0){all.push([from+y0,y+y0]);from=-1}}
    const core=all.filter(b=>(b[0]+b[1])/2>c0&&(b[0]+b[1])/2<c1&&b[1]-b[0]>2);if(!core.length)continue;
    const mid=half(core.map(b=>b[1]-b[0]));if(mid<8||core.some(b=>(b[1]-b[0]<mid*.68||b[1]-b[0]>mid*1.45)&&b[0]>0&&b[1]<h))continue;
    if(core.length<3&&core.some(b=>flatten(b,.75)>1.3)||core.length<4&&part>.1&&core.some(b=>flatten(b)>1.4)||half(core.map(b=>flatten(b)))>1.7)continue;
    // 밖으로 이어지는 띠는 높이가 비슷하고 가까울 때만 넣는다
    let a=all.indexOf(core[0]),z=all.indexOf(core.at(-1));const like=(b,q)=>b&&b[1]-b[0]>mid*.8&&b[1]-b[0]<mid*1.25&&Math.max(b[0],q[0])-Math.min(b[1],q[1])<mid*.7;
    while(like(all[a-1],all[a]))a--;while(like(all[z+1],all[z]))z++;
    const some=all.slice(a,z+1).filter(b=>b[1]-b[0]>2);if(some.length<2)continue;
    bands=some;m=mid;break;
  }
  // 줄 사이가 글자 높이의 절반보다 넓으면 모델이 잘 찾는다
  if(!bands||half(bands.slice(1).map((q,i)=>q[0]-bands[i][1]))>m*.5)return list;
  const over=(b,q)=>Math.max(0,Math.min(b[3],q[1])-Math.max(b[1],q[0]))/(q[1]-q[0]),keep=[],mine=bands.map(()=>[]);let torn=false;
  for(const b of list){
    const hits=bands.map((q,i)=>[over(b,q),i]).filter(v=>v[0]>.3).sort((a,b)=>b[0]-a[0]);
    if(hits.length===1&&hits[0][0]>.7)mine[hits[0][1]].push(b);else if(!hits.length)keep.push(b);else torn=true;
  }
  // 옆 덩어리의 상자가 이미 덮고 있는 띠는 빠진 것이 아니다
  for(const b of boxes)if(!list.includes(b)&&b[0]<x1&&b[2]>x0){const hits=bands.map((q,i)=>[over(b,q),i]).filter(v=>v[0]>.3);if(hits.length===1&&hits[0][0]>.7)mine[hits[0][1]].push(b)}
  // 띠마다 획이 있는 가로 구간. 모델이 준 상자 밖으로도 글이 이어지면 따라가고, 한 글자 반보다 넓게 비면 나눈다. 띠 위아래로 곧게 뻗은 것은 표의 줄이므로 멈춘다.
  const rows1=bands.map((q,i)=>{
    const has=x=>{for(let y=q[0],p=(q[0]*w+x)*4;y<q[1];y++,p+=w*4)if(Math.abs(lum(px,p)-bg)>cut)return true;return false};
    const wall=x=>{for(let y=Math.max(0,Math.round(q[0]-m*.25)),e=Math.min(h,Math.round(q[1]+m*.25));y<e;y++)if(Math.abs(lum(px,(y*w+x)*4)-bg)<=cut)return false;return true};
    const col=new Uint8Array(n);for(let y=q[0];y<q[1];y++)for(let x=0,o=(y-y0)*n;x<n;x++)col[x]|=on[o+x];
    const parts=[];for(let x=0;x<n;x++)if(col[x]){const p=parts.at(-1);if(p&&x+x0-p[1]<m*1.5)p[1]=x+x0+1;else parts.push([x+x0,x+x0+1])}
    const first=parts[0],last=parts.at(-1);
    if(first&&first[0]-x0<m*1.5)for(let x=first[0]-1;x>=0&&first[0]-x<m*1.5&&!wall(x);x--)if(has(x))first[0]=x;
    if(last&&x1-last[1]<m*1.5)for(let x=last[1];x<w&&x-last[1]<m*1.5&&!wall(x);x++)if(has(x))last[1]=x+1;
    // 모델이 준 상자가 덮지 못한 자리
    const open=parts.some(([a,b])=>{let from=-1,miss=0;for(let x=a;x<=b;x++){const bare=x<b&&!mine[i].some(g=>x>=g[0]-m*.3&&x<g[2]+m*.3);if(bare){if(from<0)from=x}else if(from>=0){miss=Math.max(miss,x-from);from=-1}}return miss>m*.7});
    return {q,parts,open};
  });
  if(!torn&&!rows1.some(r=>r.open))return list;          // 모델이 띠를 빠짐없이 찾았으면 그대로 쓴다
  rows1.forEach(({q,parts,open},i)=>{
    const up=Math.min(m*.17,i?(q[0]-bands[i-1][1])/2:m*.17),down=Math.min(m*.17,i+1<bands.length?(bands[i+1][0]-q[1])/2:m*.17),used=new Set();
    for(const [a,b] of parts){
      const old=mine[i].filter(g=>g[0]<b&&g[2]>a);for(const g of old)used.add(g);
      if(b-a>m*.7||old.length)keep.push(Object.assign([Math.max(0,a-m*.12),Math.max(0,q[0]-up),Math.min(w,b+m*.12),Math.min(h,q[1]+down)],{made:true,raked:!old.length&&!list.some(g=>over(g,q)>.5&&g[0]<b&&g[2]>a)}));
    }
    keep.push(...mine[i].filter(g=>!used.has(g)&&list.includes(g)));
  });
  return keep;
}
/** 글줄의 바탕색 밝기와 세로줄마다의 획의 양 */
export function columns(px,w,[l,t,r,b]){
  l=Math.floor(l);t=Math.floor(t);r=Math.ceil(r);b=Math.ceil(b);
  const n=r-l,bg=ground(px,w,[l,t,r,b]);let far=0,flat=0,all=0;
  for(let y=t;y<b;y+=2)for(let x=l;x<r;x+=2){const d=Math.abs(lum(px,(y*w+x)*4)-bg);all++;if(d<=10)flat++;if(d>far)far=d}
  const cut=Math.max(26,far*.3),ink=new Uint16Array(n),bars=[],long=Math.max(40,(b-t)*1.8);
  for(let y=t;y<b;y++)for(let x=0,p=(y*w+l)*4,run=0;x<=n;x++,p+=4){
    if(x<n&&Math.abs(lum(px,p)-bg)>cut){run++;continue}
    // 글자 몇 개를 가로지르는 긴 줄은 밑줄이다. 획으로 세면 띄어 쓴 자리가 메워진다.
    if(run>long)bars.push([y-t,x-run,x]);else for(let k=x-run;k<x;k++)ink[k]++;
    run=0;
  }
  const line={l,t,r,b,bg,dark:bg<118,far,ink,bars};
  return flat<all*.42&&n>b-t?uneven(px,w,line):line;       // 고른 바탕이면 글줄의 절반 넘게 바탕색이다
}
/**
 * 사진 위의 글처럼 바탕이 고르지 않으면, 한 가지 밝기와 견주어서는 글자 사이의 빈자리가 보이지 않는다.
 * 세로줄마다 둘레의 바탕 밝기를 어림해 획을 다시 센다. 어두운 글과 밝은 글로 각각 세어 보고 빈자리가 뚜렷한 쪽을 고른다.
 */
function uneven(px,w,line){
  const {l,t,r,b}=line,n=r-l,h=b-t,reach=Math.round(h*.6),L=new Float32Array(n*h);let best=line,most=0;
  for(let y=0;y<h;y++)for(let x=0,p=((t+y)*w+l)*4;x<n;x++,p+=4)L[y*n+x]=lum(px,p);
  for(const way of [1,-1]){                      // 1: 어두운 글, -1: 밝은 글
    const top=new Float32Array(n),one=new Float32Array(h),under=new Float32Array(n),ink=new Uint16Array(n);
    for(let x=0;x<n;x++){for(let y=0;y<h;y++)one[y]=L[y*n+x]*way;top[x]=one.sort()[Math.floor(h*.8)]}
    for(let x=0;x<n;x++){const v=top.slice(Math.max(0,x-reach),Math.min(n,x+reach+1)).sort();under[x]=v[v.length>>1]}
    const deep=new Float32Array(Math.ceil(n/2)*Math.ceil(h/2));let k=0;for(let y=0;y<h;y+=2)for(let x=0;x<n;x+=2)deep[k++]=under[x]-L[y*n+x]*way;
    const far=deep.sort()[Math.floor(k*.97)],cut=Math.max(24,far*.45);let open=0,edge=0;
    for(let y=0;y<h;y++)for(let x=0;x<n;x++)if(under[x]-L[y*n+x]*way>cut){ink[x]++;if(y<2||y>=h-2)edge++}
    for(const v of ink)open+=v<=h*.04;
    // 글자를 둘러싼 네모의 맨 위와 맨 아래에는 획이 거의 없어야 한다. 거꾸로 세면 그 자리가 모두 획이 된다.
    const score=Math.min(.3,open/n)*far*(1-Math.min(.98,edge/n/4*1.6))**2;
    if(far>40&&score>most){most=score;const g=under.slice().sort()[n>>1]*way;best={...line,ink,bg:g,dark:way<0,rough:true}}
  }
  return best;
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

/**
 * 글줄 양옆의 빈자리를 조금 넣어 읽힌다. 첫 글자가 그림의 끝에 바짝 붙어 있으면 읽기 모델이 그 글자를 빠뜨리거나 잘못 읽는다 (근거 → 거, 통분 → 봉분).
 * 옆에 다른 글이나 그림이 있으면 거기에서 멈춘다.
 */
export function room(px,w,{l,t,r,b,bg,far},most=.2){
  const n=Math.round((b-t)*most),cut=Math.max(26,far*.3),clear=x=>{for(let y=t,p=(t*w+x)*4;y<b;y++,p+=w*4)if(Math.abs(lum(px,p)-bg)>cut)return false;return true};
  let a=l,c=r;while(l-a<n&&a>0&&clear(a-1))a--;while(c-r<n&&c<w&&clear(c))c++;
  return [a,c];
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
  const size=letters.length,blank=letters.indexOf(' '),out=[];let last=0,run=0,air=0;      // air: 앞 글자와 이 글자 사이에 빈칸이 있을 확률. 빈칸으로 읽지는 않았어도 띄어쓰기를 정할 때 쓴다.
  for(let t=0;t<steps;t++){
    let best=0,top=-1;const o=offset+t*size;
    for(let i=0;i<size;i++)if(scores[o+i]>top){top=scores[o+i];best=i}
    if(scores[o+blank]>air)air=scores[o+blank];
    if(best&&best===last){const c=out.at(-1);run++;c.at+=((t+.5)/steps/used-c.at)/run;if(top>c.sure){c.sure=top;c.t=t}}
    else if(best){run=1;out.push({c:letters[best],at:(t+.5)/steps/used,sure:top,air,t});if(best!==blank)air=0}
    last=best;
  }
  // 두 글자 사이에서 망설인 자리에는 둘째 글자도 적어 둔다 (놓사 → 농사: brain.js의 mend)
  for(const g of out){
    if(g.sure<.97&&HAN.test(g.c)){
      let who=0,p=0;const o=offset+g.t*size;for(let i=1;i<size;i++){const v=scores[o+i];if(v>p&&letters[i]!==g.c){p=v;who=i}}
      if(p>=g.sure*.1&&HAN.test(letters[who]))g.or=[letters[who],p];
    }
    delete g.t;
  }
  while(out.length&&out[0].c===' ')out.shift();
  while(out.length&&out.at(-1).c===' ')out.pop();
  return out;
}

/**
 * 글자마다 왼쪽·오른쪽 자리를 화소에 맞춘다. 모델이 알려 주는 가운데 자리는 글자마다 조금씩 흔들린다.
 * 이어진 한글을 한 묶음으로 보고, (1) 경계에서 잘리는 획이 적고 (2) 글자마다의 폭이 고르고 (3) 모델이 알려 준 자리에서 멀지 않은 경계들을 한꺼번에 고른다.
 * 한 글자씩 따로 고르면 '실', '해'처럼 안에 세로로 빈틈이 있는 글자가 그 틈에서 갈라진다.
 */
export function place(found,box,col){
  const long=box[2]-box[0],h=col.b-col.t,ink=col.ink,n=ink.length,han=found.map(g=>HAN.test(g.c)),mid=found.map(g=>box[0]+g.at*long-col.l+h/48*1.8);
  const gaps=[];for(let i=1;i<found.length;i++)if(han[i]&&han[i-1])gaps.push(mid[i]-mid[i-1]);
  gaps.sort((a,b)=>a-b);
  let pitch=gaps.length?gaps[gaps.length>>1]:h*.62;const runs=[];
  for(let i=0;i<found.length;i++)if(han[i]){const r=runs.at(-1);if(r&&r.at(-1)===i-1&&mid[i]-mid[i-1]<pitch*1.45)r.push(i);else runs.push([i])}
  let up=0,down=0;
  for(const r of runs){const c=(r.length-1)/2,m=r.reduce((s,i)=>s+mid[i],0)/r.length;r.forEach((i,k)=>{up+=(k-c)*(mid[i]-m);down+=(k-c)**2})}
  if(down>=2)pitch=Math.max(pitch*.88,Math.min(pitch*1.12,up/down));
  // 세로줄 x를 경계로 삼을 때 잘리는 획의 양 (글줄 높이에 견준 값)
  const thin=x=>{const a=ink[x-1]||0,b=ink[x]||0;return (3*Math.min(a,b)+.4*(a+b))/h*6};
  const cut=(want,give)=>{
    let best=Infinity,at=Math.round(want);
    for(let x=Math.max(0,Math.ceil(want-give*3));x<=Math.min(n,want+give*3);x++){const cost=thin(x)+((x-want)/give)**2/2;if(cost<best){best=cost;at=x}}
    return at;
  };
  const right=[],left=[],near=pitch*.24,even=pitch*.2;               // 모델이 알려 준 자리와 고른 폭에서 벗어나도 되는 정도
  for(const r of runs){
    const step=Math.max(1,Math.round(pitch/28)),reach=Math.ceil(pitch*.36/step),want=k=>k<r.length?mid[r[k]]-pitch/2:mid[r[k-1]]+pitch/2;
    const at=Array.from({length:r.length+1},(_,k)=>{const w=k&&k<r.length?(mid[r[k-1]]+mid[r[k]])/2:want(k),list=[];for(let j=-reach;j<=reach;j++)list.push(Math.round(w+j*step));return list});
    let cost=at[0].map(thin);const from=[];
    for(let k=1;k<=r.length;k++){
      const m=mid[r[k-1]],back=[],next=at[k].map((x,j)=>{
        let best=Infinity,who=0;at[k-1].forEach((y,i)=>{const w=x-y,c=cost[i]+((w-pitch)/even)**2/2+(((x+y)/2-m)/near)**2/2;if(c<best){best=c;who=i}});
        back[j]=who;return best+thin(x);
      });
      cost=next;from.push(back);
    }
    let j=cost.indexOf(Math.min(...cost));const edge=[];for(let k=r.length;k>=0;k--){edge[k]=at[k][j];if(k)j=from[k-1][j]}
    r.forEach((i,k)=>{left[i]=edge[k];right[i]=edge[k+1]});
  }
  for(let i=0;i<found.length;i++){
    if(!han[i]){
      left[i]=i?right[i-1]:cut(mid[0]-pitch*.4,pitch*.1);
      right[i]=i+1<found.length?han[i+1]?left[i+1]:cut((mid[i]+mid[i+1])/2,pitch*.08):cut(mid[i]+pitch*.4,pitch*.1);
    }else if(i&&left[i]<right[i-1])left[i]=right[i-1];
  }
  found.forEach((g,i)=>{
    let a=Math.max(0,left[i]),b=Math.min(n,right[i]);
    if(b<=a)b=Math.min(n,a+1);
    // 띄어 쓴 자리와 맞닿은 글자는 실제 획까지만
    while(a<b&&!ink[a])a++;
    while(b>a&&!ink[b-1])b--;
    g.l=col.l+a;g.r=col.l+b;
    // 말마디의 끝 글자는 고른 폭 밖으로 획이 나가기도 한다 (변화의 'ㅏ'). 띄어쓰기를 재는 폭(r)은 두고, 색칠할 때 더 담을 너비만 적어 둔다.
    const next=found[i+1]&&found[i+1].c!==' '?mid[i+1]-mid[i]:1/0;
    if(han[i]&&next>pitch*1.45){const far=Math.min(n,Math.round(b+pitch*.36),next<1/0?Math.round(mid[i+1]-pitch*.6):n);let last=b;for(let x=b;x<far;x++)if(ink[x])last=x+1;g.tail=last-b}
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
    const all=rake(px,w,h,join(findRows(map.data,W,H,w,h),b=>ground(px,w,b))).filter(b=>!skip(b)).map(box=>Object.assign(columns(px,w,box),{raked:!!box.raked})).filter(c=>c.far>34),done=[],rows=[],again=[];
    for(const col of all){
      const id=print(px,w,col),old=id&&book.get(id.key);col.id=id;
      if(!old){rows.push(col);continue}
      book.delete(id.key);book.set(id.key,old);
      again.push({box:[col.l,col.t,col.r,col.b],bg:col.bg,dark:col.dark,bars:col.bars,rough:col.rough,letters:old.map(g=>({...g,l:g.l+id.left,r:g.r+id.left}))});
    }
    const known=again.filter(v=>v.letters.length);
    done.push(...known);if(part&&known.length)await part(known);
    // 큰 글씨부터 읽는다. 멀리서 보는 글이 먼저 칠해진다.
    rows.sort((a,b)=>Math.round((b.b-b.t)/10)-Math.round((a.b-a.t)/10)||a.t-b.t);
    for(let from=0;from<rows.length;from+=chunk){
      const some=rows.slice(from,from+chunk),parts=some.map(()=>[]);
      const jobs=some.flatMap((col,row)=>{
        const list=pieces(col),[a,c]=room(px,w,col);list[0][0]=a;list.at(-1)[2]=c;
        return list.map(box=>({row,box,...strip(px,w,h,box)}));
      }).sort((a,b)=>a.width-b.width);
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
        if(col.id){book.set(col.id.key,row.map(g=>({...g,l:g.l-col.id.left,r:g.r-col.id.left})));if(book.size>900)book.delete(book.keys().next().value)}
        return {box:[col.l,col.t,col.r,col.b],bg:col.bg,dark:col.dark,bars:col.bars,rough:col.rough,letters:row,raked:col.raked};
      }).filter(v=>v.letters.length&&!(v.raked&&v.letters.reduce((n,g)=>n+g.sure,0)<v.letters.length*.85));      // 띠로 찾은 것은 글이 아닐 수도 있어 또렷이 읽힌 것만 믿는다
      done.push(...ready);
      if(part&&ready.length)await part(ready);
    }
    return done;
  }
  return {look};
}
