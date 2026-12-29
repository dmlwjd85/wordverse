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
  const {crop:{w,h,px},box:[bx,by]}=line,pad=Math.max(1,Math.round((g.r-g.l)*.05)),l=Math.max(0,Math.round(g.l-bx-pad)),r=Math.min(w,Math.round(g.r-bx+pad)),nx=r-l;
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
  const sign=up>down?1:-1,far=sign>0?high:low;
  if(far<30)return;
  const ink=[0,0,0],paper=[0,0,0];let n=0,m=0;
  for(let y=0,i=0;y<h;y++)for(let x=l;x<r;x++,i++){const d=(L[i]-bg)*sign,p=(y*w+x)*4;if(d>far*.86){n++;for(let k=0;k<3;k++)ink[k]+=px[p+k]}else if(Math.abs(d)<Math.max(8,far*.08)){m++;for(let k=0;k<3;k++)paper[k]+=px[p+k]}}
  for(let k=0;k<3;k++){ink[k]/=n;paper[k]=m?paper[k]/m:bg}
  const inkL=(ink[0]*3+ink[1]*6+ink[2])/10,paperL=(paper[0]*3+paper[1]*6+paper[2])/10,all=new Float32Array(nx*h);
  const under=new Uint8Array(h);for(const [y,x0,x1] of line.bars||[])if(x0<r&&x1>l)under[y]=1;
  let t=h,b=0;
  for(let y=0,i=0;y<h;y++)for(let x=l;x<r;x++,i++){
    const c=(L[i]-bg)*sign/far;if(c<.05)continue;
    let a=clamp((c-.05)/.9);
    // 색이 다른 밑줄이나 동그라미는 글자가 아니다
    const p=(y*w+x)*4,off=Math.max(Math.abs(px[p]-L[i]-(paper[0]-paperL+(ink[0]-inkL-paper[0]+paperL)*c)),Math.abs(px[p+2]-L[i]-(paper[2]-paperL+(ink[2]-inkL-paper[2]+paperL)*c)));
    if(off>70)a*=clamp(1-(off-70)/40);
    if(under[y])continue;                       // 밑줄은 원래 색 그대로 둔다
    all[i]=a;if(a>.3){if(y<t)t=y;if(y>b)b=y}
  }
  if(b<=t)return;
  t=Math.max(0,t-1);b=Math.min(h,b+2);
  const a=all.slice(t*nx,b*nx),ny=b-t;
  return {x:bx+l,y:by+t,w:nx,h:ny,a,paper,ink,thick:thickness(a,nx,ny),at:[l,t],crop:line.crop};
}

const WHITE=[255,255,255],BLACK=[0,0,0];
/** 이 바탕에서 색을 밝은 쪽으로 고를지. 한 줄 안에서 글자마다 달라지지 않게 바탕과 원래 글자색만 보고 정한다. */
export const lightly=(paper,ink)=>contrast(WHITE,paper)>=2.8&&(shade(ink)>shade(paper)||contrast(BLACK,paper)<6);
/** 바탕에서 또렷이 보이는 색. 비춤 색에서 시작해, 바탕과 충분히 갈릴 때까지만 짙게(또는 옅게) 한다. */
export function readable(face,deep,paper,ink){
  const b=shade(paper),want=2.8+clamp((b-.45)/.25)*1.4,light=lightly(paper,ink);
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
 */
export function colour(cell,paint,deep,sheer=false){
  const {w,h,a,paper,ink,thick,at:[l,t],crop}=cell,out=new Uint8ClampedArray(w*h*4),face=hex(paint.c);
  const plain=readable(face,hex(deep),paper,ink),bold=shade(paper)>.42&&!lightly(paper,ink)?smooth(3,4.7,thick):0,shine=paint.shine&&thick>3?paint.shine.map(hex):null,stops=paint.stops.map(v=>v/100);
  const rim=paint.edge?paint.edge.map(hex):[hex(paint.border)],reach=Math.min(2.4,Math.max(.8,Math.max(w,h)*.024),thick*.25),long=(.76*w)**2+h*h;
  // 획 안쪽으로 reach만큼 들어온 자리: 그 거리의 둘레가 모두 획인 곳. 네 점을 섞어 매끈하게 잰다.
  let inner=null;
  if(bold){
    const P=4,W=w+2*P,big=new Float32Array(W*(h+2*P)),ring=[];
    for(let y=0;y<h;y++)big.set(a.subarray(y*w,y*w+w),(y+P)*W+P);
    for(let i=0;i<12;i++){const X=Math.cos(i*Math.PI/6)*reach,Y=Math.sin(i*Math.PI/6)*reach,x=Math.floor(X),y=Math.floor(Y),fx=X-x,fy=Y-y;ring.push([y*W+x,(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy])}
    inner=new Float32Array(w*h);
    for(let y=0,i=0;y<h;y++)for(let x=0,o=(y+P)*W+P;x<w;x++,i++,o++){
      if(!a[i])continue;
      let v=1;for(const [d,p,q,r,s] of ring){const z=o+d,k=big[z]*p+big[z+1]*q+big[z+W]*r+big[z+W+1]*s;if(k<v){v=k;if(v<.004)break}}
      inner[i]=v;
    }
  }
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
    const m=a[i];if(!m)continue;
    const p=((t+y)*crop.w+l+x)*4,k=(x*.76*w+y*h)/long;
    let c=shine&&!bold?mix(plain,blend(shine,stops,k),.5):plain;
    if(bold)c=mix(c,mix(rim.length>1?blend(rim,EDGE,k):rim[0],shine?blend(shine,stops,k):face,inner[i]),bold);
    const o=i*4;
    for(let q=0;q<3;q++){const was=crop.px[p+q],v=was+m*(c[q]-ink[q]);out[o+q]=sheer?(v-was*(1-SHEER))/SHEER:v}
    out[o+3]=sheer?SHEER*255:255;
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
 * 한 줄의 물들인 글자와 별을 그림 한 장으로 모은다. glyphs: [{x,y,w,h,pixels,paper,star:{symbol,colour}}]
 * sheer면 화면 그림의 칸마다 빨강·초록·파랑이 평균 얼마나 달라질지(shift)도 셈한다: [칸x, 칸y, 빨강, 초록, 파랑, …]
 */
export function compose(glyphs,crop,[bx,by],sheer=false){
  const l=Math.min(...glyphs.map(g=>g.x)),t=Math.min(...glyphs.map(g=>g.y-rise(g))),r=Math.max(...glyphs.map(g=>g.x+g.w)),b=Math.max(...glyphs.map(g=>g.y+g.h)),w=r-l,h=b-t;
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
  if(!sheer)return {x:l,y:t,w,h,data};
  const cx=l>>3,cy=t>>3,nx=((r-1)>>3)-cx+1,ny=((b-1)>>3)-cy+1,sum=new Float32Array(nx*ny*3),paper=glyphs[0].paper;
  for(let y=0,o=0;y<h;y++)for(let x=0;x<w;x++,o+=4){
    const a=data[o+3]/255;if(!a)continue;
    const X=l+x,Y=t+y,i=X-bx,j=Y-by,p=i>=0&&j>=-crop.up&&i<crop.w&&j<crop.h?((j+crop.up)*crop.w+i)*4:-1,q=(((Y>>3)-cy)*nx+(X>>3)-cx)*3;
    for(let k=0;k<3;k++)sum[q+k]+=a*(data[o+k]-(p<0?paper[k]:crop.whole[p+k]));
  }
  const shift=[];for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q+=3)if(sum[q]||sum[q+1]||sum[q+2])shift.push(cx+i,cy+j,sum[q]/CELL/CELL,sum[q+1]/CELL/CELL,sum[q+2]/CELL/CELL);
  return {x:l,y:t,w,h,data,shift:Float32Array.from(shift)};
}
