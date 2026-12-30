// 색칠한 글자 바로 아래에 한 글자 뜻을 작게 놓을 자리를 정한다.
// 다른 글과 그림을 덮지 않게, 비어 있는 자리에만 놓는다. 자리가 좁으면 글씨를 줄이고, 그래도 안 되면 그 글자만 비워 둔다.
const lum=(px,p)=>(px[p]*3+px[p+1]*6+px[p+2])/10,EVEN=30;       // EVEN: 이만큼까지는 고른 바탕으로 본다 (밝기 차이)

/** 이웃한 뜻풀이가 겹치지 않게, 저마다의 글자 한가운데에서 가장 덜 벗어나는 자리를 찾는다. 자리가 모자라면 null */
export function spread(list,left,right){
  if(!list.length)return [];
  const D=[0];for(let i=1;i<list.length;i++)D[i]=D[i-1]+(list[i-1].w+list[i].w)/2+list[i].gap;
  const low=left+list[0].w/2,high=right-list.at(-1).w/2-D.at(-1);if(high<low)return null;
  const heaps=[];
  list.forEach((v,i)=>{let h={sum:v.mid-D[i],n:1};while(heaps.length&&heaps.at(-1).sum/heaps.at(-1).n>h.sum/h.n){const q=heaps.pop();h={sum:h.sum+q.sum,n:h.n+q.n}}heaps.push(h)});
  const out=[];for(const h of heaps){const at=Math.min(high,Math.max(low,h.sum/h.n));for(let k=0;k<h.n;k++)out.push(at+D[out.length])}
  return out;
}

/**
 * line: {box, crop:{w,h,up,down,whole}, rough 사진 위의 글인지}, glyphs: 색칠한 글자들 [{x,y,w,h,word,say 뜻}]
 * faces: 글씨 크기 → {step 한 글자의 너비, tall 높이}, ratio: 화면 배율, floor: 바로 아래 글줄의 위 끝
 * stars: 다른 글줄의 별이 놓인 네모들, next: 바로 아래 글줄에 있는 글자들의 가로 자리 [왼쪽, 오른쪽]
 * 되돌리는 값: [{x,y,w,h,size,text,glyph,plate 받침이 필요한지,under 그 자리의 바탕색}]
 */
export function plan(line,glyphs,faces,ratio,floor=1/0,stars=[],next=[]){
  const {crop:{w:cw,h:ch,up,down,whole},box:[bx,by]}=line,all=glyphs.filter(g=>g.say).sort((a,b)=>a.x-b.x);if(!all.length)return [];
  const tall=all.map(g=>g.h).sort((a,b)=>a-b)[all.length>>1],foot=Math.max(...all.map(g=>g.y+g.h)),end=Math.min(by+ch+down,floor);
  const least=Math.max(8,Math.round((tall<18*ratio?8.5:9.5)*ratio)),most=Math.min(Math.max(least,Math.round(tall*.46)),Math.round(34*ratio));
  /** 이 네모가 고른 바탕인지. 고르면 그 색을, 아니면 null. side: 옆으로도 이만큼은 비어 있어야 아래 글줄 사이에 끼어들지 않는다. */
  const even=(x0,y0,x1,y1,side)=>{
    if(x0<bx||x1>bx+cw||y1>end||stars.some(s=>s[0]<x1&&s[2]>x0&&s[1]<y1&&s[3]>y0))return null;
    x0=Math.max(bx,x0-side);x1=Math.min(bx+cw,x1+side);
    let lo=999,hi=-1;const sum=[0,0,0];
    for(let y=y0-by+up;y<y1-by+up;y++)for(let x=x0-bx,p=(y*cw+x)*4;x<x1-bx;x++,p+=4){const v=lum(whole,p);if(v<lo)lo=v;if(v>hi)hi=v;if(hi-lo>EVEN&&!line.rough)return null;sum[0]+=whole[p];sum[1]+=whole[p+1];sum[2]+=whole[p+2]}
    // 아래 글줄의 글자 높이로는 내려가지 않는다. ㅅ이나 ㅗ의 옆 빈틈에 끼워 넣으면 아래 글의 한 획처럼 보인다.
    const reach=tall*1.2;
    for(const [a,b] of next)if(a<x1+reach&&b>x0-reach)for(let y=y0-by+up;y<y1-by+up;y++)for(let x=Math.max(0,Math.ceil(a)-bx);x<Math.min(cw,Math.floor(b)-bx);x++){const v=lum(whole,(y*cw+x)*4);if(v<lo-EVEN||v>hi+EVEN)return null}
    const n=(x1-x0)*(y1-y0);return {under:sum.map(v=>v/n),plate:hi-lo>EVEN};
  };
  const fit=(list,size,loose)=>{
    const face=faces.get(size);if(!face)return null;
    const items=list.map((g,i)=>({g,w:Math.ceil(g.say.length*face.step),mid:g.x+g.w/2,gap:Math.max(2,(i&&list[i-1].word===g.word?size*.28:size*.6)*(loose?.5:1))})),at=spread(items,bx,bx+cw);
    if(!at)return null;
    const out=[];let lost=0;
    items.forEach((v,i)=>{
      const x=Math.round(at[i]-v.w/2),off=Math.abs(at[i]-v.mid);let found=null;
      if(off<=tall*(loose?.95:.5))for(let y=foot+Math.round(ratio);y<=foot+tall*.3&&!found;y++){const e=even(x,y,x+v.w,y+face.tall,Math.round(size*.55));if(e)found={x,y,w:v.w,h:face.tall,size,text:v.g.say,glyph:v.g,...e}}
      if(found)out.push(found);else lost++;
    });
    return {out,lost};
  };
  let best=null;
  for(let size=most;size>=least;size--){const f=fit(all,size,size===least);if(!f)continue;if(!best||f.lost<best.lost)best=f;if(!f.lost)break}
  if(best&&!best.lost)return best.out;
  // 뜻이 길어 다 놓을 수 없으면, 긴 뜻부터 비우며 더 많이 놓이는 쪽을 고른다
  for(let list=all.slice();list.length>1;){
    const long=list.reduce((a,b)=>b.say.length>a.say.length?b:a);if(long.say.length<3)break;list=list.filter(g=>g!==long);
    const f=fit(list,least,true);if(f&&f.out.length>(best?.out.length||0))best=f;
  }
  return best?.out||[];
}
