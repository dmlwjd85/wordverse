// 글자의 굵기는 그대로 두고 색만 바꾼다.
// 화면 그림의 화소마다 글자색이 얼마나 섞였는지를 재어, 그만큼만 비춤 색으로 갈아 끼운다.
// 그래서 획이 두꺼워지지 않고, 가장자리도 원래 글자처럼 매끈하다.

const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const hex=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16));
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
/** 눈에 보이는 밝기 (0~1) */
export const shade=c=>.2126*linear(c[0])+.7152*linear(c[1])+.0722*linear(c[2]);
/** 두 색이 얼마나 뚜렷이 갈리는지 (1~21) */
export const contrast=(a,b)=>{const x=shade(a)+.05,y=shade(b)+.05;return x>y?x/y:y/x};
const lum=(px,p)=>(px[p]*3+px[p+1]*6+px[p+2])/10;

/** 획의 평균 굵기(화소): 넓이의 두 배를 둘레로 나눈 값 */
export function thickness(a,w,h){
  let area=0,edge=0;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){area+=a[i];edge+=Math.hypot((x+1<w?a[i+1]:0)-a[i],(y+1<h?a[i+w]:0)-a[i])}
  return edge?2*area/edge:0;
}

/**
 * 글자 하나의 모양을 화면 그림에서 떠낸다. line: {crop:{w,h,px}, box, bg, bars 밑줄}, g: 글자의 왼쪽·오른쪽 자리
 * 되돌리는 값: 자리 x·y·w·h, 화소마다 글자색이 섞인 정도 a(0~1), 바탕색 paper, 글자색 ink, 획의 굵기 thick
 */
export function stencil(line,g){
  const {crop:{w,h,px},box:[bx,by]}=line,pad=Math.max(1,Math.round((g.r-g.l)*.05)),l=Math.max(0,Math.round(g.l-bx-pad)),r=Math.min(w,Math.round(g.r+(g.tail||0)-bx+pad)),nx=r-l;
  if(nx<3)return;
  const L=new Float32Array(nx*h),hist=new Uint16Array(33);let near=0,sum=0;
  for(let y=0,i=0;y<h;y++)for(let x=l;x<r;x++,i++){const v=L[i]=lum(px,(y*w+x)*4);hist[v>>3]++;if(Math.abs(v-line.bg)<14){near++;sum+=v}}
  // 바탕: 이 줄의 바탕색이 이 글자 둘레에도 있으면 그것, 없으면(형광펜, 단추) 가장자리에서 가장 흔한 밝기
  let bg=sum/near;
  if(near<L.length*.1){
    const rim=new Uint16Array(33);for(let x=0;x<nx;x++){rim[L[x]>>3]++;rim[L[(h-1)*nx+x]>>3]++}for(let y=0;y<h;y++){rim[L[y*nx]>>3]++;rim[L[y*nx+nx-1]>>3]++}
    let top=0;for(let i=1;i<33;i++)if(rim[i]*2+hist[i]/8>rim[top]*2+hist[top]/8)top=i;
    let n=0,s=0;for(const v of L)if(Math.abs(v-top*8-4)<10){n++;s+=v}
    bg=n?s/n:line.bg;
  }
  // 글자가 바탕보다 밝은지 어두운지는 획의 양으로 정한다. 색 바탕 위의 흰 글자도 놓치지 않는다.
  let up=0,down=0,high=0,low=0;
  for(const v of L){const d=v-bg;if(d>0){if(d>high)high=d;if(d>20)up+=d}else{if(-d>low)low=-d;if(d<-20)down-=d}}
  let sign=up>down?1:-1,far=sign>0?high:low,most=0;for(let i=1;i<32;i++)most=Math.max(most,hist[i-1]+hist[i]+hist[i+1]);
  const rough=!!line.rough&&most<L.length*.42;   // 글줄은 사진에 걸쳤어도 이 글자의 바탕은 고를 수 있다
  if(rough){                                // 사진이나 영상 위: 바탕이 고르지 않으므로 글줄 전체의 밝고 어두움을 따르고, 글자색에 가까운 화소만 획으로 본다
    sign=line.dark?1:-1;const v=[...L].sort((a,b)=>(a-b)*sign);bg=v[Math.floor(v.length*.45)];far=(v[Math.floor(v.length*.985)]-bg)*sign;
  }
  if(far<30)return;
  const ink=[0,0,0],paper=[0,0,0];let n=0,m=0;
  for(let y=0,i=0;y<h;y++)for(let x=l;x<r;x++,i++){const d=(L[i]-bg)*sign,p=(y*w+x)*4;if(d>far*.86){n++;for(let k=0;k<3;k++)ink[k]+=px[p+k]}else if(Math.abs(d)<Math.max(8,far*.08)){m++;for(let k=0;k<3;k++)paper[k]+=px[p+k]}}
  for(let k=0;k<3;k++){ink[k]/=n;paper[k]=m?paper[k]/m:bg}
  const inkL=(ink[0]*3+ink[1]*6+ink[2])/10,paperL=(paper[0]*3+paper[1]*6+paper[2])/10,all=new Float32Array(nx*h);
  const under=new Uint8Array(h);for(const [y,x0,x1] of line.bars||[])if(x0<r&&x1>l)under[y]=1;
  let t=h,b=0;
  for(let y=0,i=0;y<h;y++)for(let x=l;x<r;x++,i++){
    const c=(L[i]-bg)*sign/far;if(c<.05)continue;
    let a=rough?smooth(.5,.88,c):clamp((c-.05)/.9);if(!a)continue;
    // 색이 다른 밑줄이나 동그라미는 글자가 아니다
    const p=(y*w+x)*4,off=Math.max(Math.abs(px[p]-L[i]-(paper[0]-paperL+(ink[0]-inkL-paper[0]+paperL)*c)),Math.abs(px[p+2]-L[i]-(paper[2]-paperL+(ink[2]-inkL-paper[2]+paperL)*c)));
    if(off>70)a*=clamp(1-(off-70)/40);
    if(under[y])continue;                       // 밑줄은 원래 색 그대로 둔다
    all[i]=a;if(a>.3){if(y<t)t=y;if(y>b)b=y}
  }
  if(b<=t)return;
  t=Math.max(0,t-1);b=Math.min(h,b+2);
  const a=all.slice(t*nx,b*nx),ny=b-t;
  return {x:bx+l,y:by+t,w:nx,h:ny,a,paper,ink,rough,light:rough?line.dark:lightly(paper,ink),thick:thickness(a,nx,ny),at:[l,t],crop:line.crop};
}

const WHITE=[255,255,255],BLACK=[0,0,0];
/** 이 바탕에서 색을 밝은 쪽으로 고를지. 한 줄 안에서 글자마다 달라지지 않게 바탕과 원래 글자색만 보고 정한다. */
export const lightly=(paper,ink)=>contrast(WHITE,paper)>=2.8&&(shade(ink)>shade(paper)||contrast(BLACK,paper)<6);
/** 바탕에서 또렷이 보이는 색. 비춤 색에서 시작해, 바탕과 충분히 갈릴 때까지만 짙게(또는 옅게) 한다. */
export function readable(face,deep,paper,light,want=0){
  const b=shade(paper);want||=2.8+clamp((b-.45)/.25)*1.4;
  let best=face,top=0;
  for(let i=0;i<=16;i++){
    const t=i/8,c=light?mix(face,WHITE,t*.32):t<=1?mix(face,deep,t):mix(deep,BLACK,(t-1)*.45),k=contrast(c,paper);
    if(k>=want)return c;if(k>top){top=k;best=c}
  }
  return best;
}
const blend=(colors,stops,t)=>{
  if(t<=stops[0])return colors[0];
  for(let i=1;i<colors.length;i++)if(t<=stops[i])return mix(colors[i-1],colors[i],(t-stops[i-1])/(stops[i]-stops[i-1]));
  return colors.at(-1);
};
const EDGE=[0,.31,.65,1],SHEER=225/255;

/**
 * 떠낸 글자를 비춤 색으로. paint: 비춤 엔진의 색(finish.ink), deep: 같은 뜻의 짙은 색
 * 가는 획은 한 가지 색으로 또렷하게, 굵은 획은 밝은 비춤 색에 테두리를 획 안쪽으로 넣는다. 바깥으로는 조금도 넓히지 않는다.
 * sheer: 우리 색이 화면 그림에 함께 잡히는 컴퓨터에서 쓴다. 보이는 색은 같지만 조금 비쳐서, 밑의 글이 바뀌면 화면 그림도 바뀐다.
 * loose: 사진이나 영상 위의 글. 바탕이 고르지 않거나 계속 바뀌므로 떠 둔 바탕을 섞지 않고, 글자색이 섞인 만큼만 비치게 한다.
 */
export function colour(cell,paint,deep,sheer=false,loose=false){
  const {w,h,a,paper,ink,light,thick,at:[l,t],crop}=cell,{px,w:cw}=crop,out=new Uint8ClampedArray(w*h*4),face=hex(paint.c);
  const plain=readable(face,hex(deep),paper,light),bold=shade(paper)>.42&&!light?smooth(3,4.7,thick):0,shine=paint.shine&&thick>3?paint.shine.map(hex):null,stops=paint.stops.map(v=>v/100);
  const edges=paint.edge?paint.edge.map(hex):null,edge=hex(paint.border),reach=Math.min(2.4,Math.max(.8,Math.max(w,h)*.024),thick*.25),long=(.76*w)**2+h*h;
  // 획 안쪽으로 reach만큼 들어온 자리: 그 거리의 둘레가 모두 획인 곳. 네 점을 섞어 매끈하게 잰다.
  const P=4,W=w+2*P,N=bold?12:0,big=bold?new Float32Array(W*(h+2*P)):null,at=new Int32Array(N),k0=new Float32Array(N),k1=new Float32Array(N),k2=new Float32Array(N),k3=new Float32Array(N);
  if(bold)for(let y=0;y<h;y++)big.set(a.subarray(y*w,y*w+w),(y+P)*W+P);
  for(let i=0;i<N;i++){const X=Math.cos(i*Math.PI/6)*reach,Y=Math.sin(i*Math.PI/6)*reach,x=Math.floor(X),y=Math.floor(Y),fx=X-x,fy=Y-y;at[i]=y*W+x;k0[i]=(1-fx)*(1-fy);k1[i]=fx*(1-fy);k2[i]=(1-fx)*fy;k3[i]=fx*fy}
  const veil=sheer?SHEER:1,dark=1-veil,solid=veil*255;
  for(let y=0,i=0;y<h;y++)for(let x=0,z=(y+P)*W+P;x<w;x++,i++,z++){
    const m=a[i];if(!m)continue;
    let r=plain[0],g=plain[1],b=plain[2];
    if(bold){
      let v=1;for(let s=0;s<N;s++){const d=z+at[s],k=big[d]*k0[s]+big[d+1]*k1[s]+big[d+W]*k2[s]+big[d+W+1]*k3[s];if(k<v){v=k;if(v<.004)break}}
      let E=edge,F=face;if(edges||shine){const k=(x*.76*w+y*h)/long;if(edges)E=blend(edges,EDGE,k);if(shine)F=blend(shine,stops,k)}
      r+=(E[0]+(F[0]-E[0])*v-r)*bold;g+=(E[1]+(F[1]-E[1])*v-g)*bold;b+=(E[2]+(F[2]-E[2])*v-b)*bold;
    }else if(shine){const F=blend(shine,stops,(x*.76*w+y*h)/long);r=(r+F[0])/2;g=(g+F[1])/2;b=(b+F[2])/2}
    const p=((t+y)*cw+l+x)*4,o=i*4,R=px[p],G=px[p+1],B=px[p+2];
    if(loose){out[o]=r;out[o+1]=g;out[o+2]=b;out[o+3]=m*solid;continue}
    out[o]=(R+m*(r-ink[0])-R*dark)/veil;out[o+1]=(G+m*(g-ink[1])-G*dark)/veil;out[o+2]=(B+m*(b-ink[2])-B*dark)/veil;out[o+3]=solid;
  }
  return out;
}

/** 별 모양 하나가 (x,y)를 덮는지. ★는 다섯 꼭지, ✦는 네 꼭지 */
function pointIn(x,y,tips){
  const turn=Math.PI/tips,inner=tips===5?.42:.34,a=Math.atan2(x,-y),k=((a%(2*turn))+2*turn)%(2*turn),m=k>turn?2*turn-k:k,r=Math.hypot(x,y);
  // 꼭지(반지름 1)와 골(반지름 inner)을 잇는 선 안쪽인지
  const px=r*Math.sin(m),py=r*Math.cos(m),qx=inner*Math.sin(turn),qy=inner*Math.cos(turn);
  return px*(1-qy)-(1-py)*qx<=0;
}
const starSize=g=>Math.max(5,Math.min(g.w*.34,g.h*.33));
/** 별이 글자 위로 올라오는 높이 */
export const rise=g=>g.star?Math.ceil(starSize(g))+2:0;
const CELL=8;                                   // eye.js가 화면을 견주는 칸의 크기

/**
 * 한 줄의 물들인 글자와 별, 글자 아래의 뜻을 그림 한 장으로 모은다. glyphs: [{x,y,w,h,pixels,paper,star:{symbol,colour}}]
 * notes: [{x,y,w,h,text,ink 글씨색,under 바탕색,plate}], pen: 글씨 크기 → {step,tall,cells 글자마다의 짙기}
 * sheer면 화면 그림의 칸마다 빨강·초록·파랑이 평균 얼마나 달라질지(shift)도 셈한다: [칸x, 칸y, 빨강, 초록, 파랑, …]
 */
export function compose(glyphs,crop,[bx,by],sheer=false,notes=[],pen){
  const all=[...glyphs,...notes],l=Math.min(...all.map(g=>g.x)),t=Math.min(...glyphs.map(g=>g.y-rise(g))),r=Math.max(...all.map(g=>g.x+g.w)),b=Math.max(...all.map(g=>g.y+g.h)),w=r-l,h=b-t;
  const data=new Uint8ClampedArray(w*h*4),to=new Uint32Array(data.buffer);
  for(const g of glyphs){const from=new Uint32Array(g.pixels.buffer,g.pixels.byteOffset,g.w*g.h);for(let y=0,i=0;y<g.h;y++)for(let x=0,o=(g.y-t+y)*w+g.x-l;x<g.w;x++,i++,o++)if(from[i])to[o]=from[i]}
  for(const g of glyphs)if(g.star){
    const size=starSize(g),n=g.star.symbol.length,tips=n===1&&g.star.symbol!=='★'?4:5,step=Math.min(size*.98,g.w/n),R=step*.5,cy=g.y-t-1-R,c=hex(g.star.colour.slice(1));
    for(let k=0;k<n;k++){
      const cx=g.x-l+g.w/2+(k-(n-1)/2)*step;
      for(let y=Math.max(0,Math.floor(cy-R));y<Math.min(h,cy+R+1);y++)for(let x=Math.max(0,Math.floor(cx-R));x<Math.min(w,cx+R+1);x++){
        let on=0;for(let j=0;j<16;j++)if(pointIn((x+(j%4+.5)/4-cx)/R,(y+((j>>2)+.5)/4-cy)/R,tips))on++;
        const o=(y*w+x)*4;if(on&&!data[o+3]){data[o]=c[0];data[o+1]=c[1];data[o+2]=c[2];data[o+3]=on/16*(sheer?SHEER:1)*255}
      }
    }
  }
  for(const n of notes){
    const {step,cells}=pen.get(n.size),veil=sheer?SHEER:1,W=Math.ceil(step),text=[...n.text];
    // 사진이나 영상 위에서는 글씨가 묻히지 않게 바탕색 받침을 깐다
    if(n.plate)for(let y=0;y<n.h;y++)for(let x=0;x<n.w;x++){const o=((n.y-t+y)*w+n.x-l+x)*4;if(!data[o+3]){for(let k=0;k<3;k++)data[o+k]=n.under[k];data[o+3]=.86*veil*255}}
    text.forEach((c,i)=>{
      const a=cells.get(c),x0=n.x-l+Math.round((n.w-text.length*step)/2+i*step);if(!a)return;
      for(let y=0;y<n.h;y++)for(let x=0;x<W;x++){
        const m=a[y*W+x]/255,X=x0+x;if(!m||X<0||X>=w)continue;const o=((n.y-t+y)*w+X)*4,was=data[o+3]/255,on=m*veil,out=on+was*(1-m);
        for(let k=0;k<3;k++)data[o+k]=(n.ink[k]*on+data[o+k]*was*(1-m))/out;data[o+3]=out*255;
      }
    });
  }
  if(!sheer)return {x:l,y:t,w,h,data};
  const cx=l>>3,cy=t>>3,nx=((r-1)>>3)-cx+1,ny=((b-1)>>3)-cy+1,sum=new Float32Array(nx*ny*3),paper=glyphs[0].paper;
  for(let y=0,o=0;y<h;y++)for(let x=0;x<w;x++,o+=4){
    const a=data[o+3]/255;if(!a)continue;
    const X=l+x,Y=t+y,i=X-bx,j=Y-by,p=i>=0&&j>=-crop.up&&i<crop.w&&j<crop.h+crop.down?((j+crop.up)*crop.w+i)*4:-1,q=(((Y>>3)-cy)*nx+(X>>3)-cx)*3;
    for(let k=0;k<3;k++)sum[q+k]+=a*(data[o+k]-(p<0?paper[k]:crop.whole[p+k]));
  }
  const shift=[];for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q+=3)if(sum[q]||sum[q+1]||sum[q+2])shift.push(cx+i,cy+j,sum[q]/CELL/CELL,sum[q+1]/CELL/CELL,sum[q+2]/CELL/CELL);
  return {x:l,y:t,w,h,data,shift:Float32Array.from(shift)};
}

/** 켤 때 미리 몇 번 돌려 둔다. 처음 한 번은 몇 배 느려서, 그대로 두면 첫 화면의 색이 늦게 오른다. */
export function warm(paints){
  const w=48,h=64,whole=new Uint8Array(w*(h+16)*4).fill(255);
  for(let y=26;y<66;y++)for(let x=6;x<42;x++)if((x+y)%13<5)whole.fill(20,(y*w+x)*4,(y*w+x)*4+3);
  const crop={w,h,px:whole.subarray(16*w*4),up:16,down:0,whole},line={crop,box:[0,16,w,16+h],bg:255};
  for(let k=0;k<30;k++){
    const cell=stencil(line,{l:4,r:44});if(!cell)return;
    const [paint,deep]=paints[k%paints.length],sheer=k%2>0;
    compose([{x:cell.x,y:cell.y,w:cell.w,h:cell.h,pixels:colour(cell,paint,deep,sheer),paper:cell.paper,star:{symbol:'★',colour:'#895e00'}}],crop,line.box,sheer);
  }
}
