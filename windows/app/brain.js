// 읽은 글을 모아 두고, 글 전체의 문맥으로 한자어를 찾아 색칠할 자리를 만든다.
// 화면마다 글줄 목록을 들고 있다가 바뀐 곳만 갈아 끼운다. 아무것도 저장하지 않는다.
import vm from 'node:vm';
import {settle} from './wrap.js';
import {stencil,colour,contrast,compose,rise,warm,readable,lightly} from './ink.js';
import {plan} from './note.js';
import {hun} from './hun.js';

const HAN=/[가-힣]/;
const middle=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[s.length>>1]:0};

/** 사전과 문맥 엔진을 연다. 세 파일은 비춤 필터(크롬)와 같은 것이다. */
export function openWords(read){
  vm.runInThisContext(read('engine.js')+';globalThis.Bichum=Bichum;');
  vm.runInThisContext(read('context-data.js'));
  vm.runInThisContext(read('context.js'));
  const B=globalThis.Bichum;
  if(!B?.page)throw Error('문맥 엔진을 열지 못했습니다.');
  return B;
}

/**
 * 띄어쓰기는 세 가지를 함께 보고 정한다: 글자 사이의 간격, 읽기 모델이 본 빈칸일 확률(air), 앞뒤 글이 띄어 쓸 만한지(wrap).
 * 간격만 보면 작은 글씨나 글자 폭이 고르지 않은 글씨체에서 띄어쓰기를 열에 하나꼴로 잃고, 붙어 버린 낱말은 사전에서 찾지 못한다.
 * 무게(SPACE)는 글씨체 10가지, 크기 15가지, 바탕 여러 가지로 만든 글줄 2,600개로 배웠다. 배우지 않은 글줄에서 잃는 칸 10.0% → 0.2%, 없는 칸 1.4% → 0.1%.
 */
const SPACE=[4.24,1.93,1.79,-1.5,2.81,5.37,3.57,2.65],logit=p=>Math.log(Math.min(.9999,Math.max(1e-4,p))/(1-Math.min(.9999,Math.max(1e-4,p)))),cap=v=>Math.max(-1.5,Math.min(1.5,v));
export function spaced(letters,wrap){
  const g=letters.filter(v=>v.c!==' '),model=new Set();
  let k=0;for(const v of letters){if(v.c===' ')model.add(k);else k++}
  const mid=g.map(v=>(v.l+v.r)/2),step=[],gap=[],pair=i=>HAN.test(g[i].c)&&HAN.test(g[i-1].c);
  for(let i=1;i<g.length;i++)if(pair(i)){step.push(mid[i]-mid[i-1]);gap.push(g[i].l-g[i-1].r)}
  const pitch=step.sort((a,b)=>a-b)[Math.floor(step.length*.35)]||1,usual=middle(gap)/pitch,few=1/Math.sqrt(step.length+1),look=[];
  const open=g.map((v,i)=>i>0&&model.has(i));
  for(let i=1;i<g.length;i++){
    const v=g[i],e=(v.l-g[i-1].r)/pitch;
    if(!pair(i)){if(!open[i])open[i]=(v.l-g[i-1].r)/(step.length?pitch:v.r-v.l||1)>.42&&!/[.,!?)\]}”’·:;%]/.test(v.c);continue}
    const d=(mid[i]-mid[i-1])/pitch-1;
    look.push([i,[1,cap(d),cap(e-usual),Math.max(0,1-Math.abs(d)*3),+model.has(i),logit(v.air||0)/5,few].reduce((n,x,j)=>n+x*SPACE[j],0)]);
  }
  // 앞뒤 글은 띄어쓰기를 정해야 알 수 있으므로, 모양만으로 먼저 정하고 되풀이해 고친다
  for(const [i,z] of look)open[i]=z>1.2;
  for(let turn=0;turn<3;turn++){
    let text='',moved=false;const at=g.map((v,i)=>{if(open[i])text+=' ';text+=v.c;return text.length-1});
    for(const [i,z] of look){const p=at[i],now=z+SPACE[7]*logit(wrap?wrap(text.slice(0,p).replace(/ $/,''),text.slice(p)):.5)/4>0;if(now!==open[i]){open[i]=now;moved=true}}
    if(!moved)break;
  }
  const out=[];g.forEach((v,i)=>{if(open[i])out.push({c:' ',l:g[i-1].r,r:v.l,sure:1});out.push(v)});
  return out;
}

/**
 * 두 글자 사이에서 망설이며 읽은 글자를 사전으로 바로잡는다 (놓사 → 농사, 온도게 → 온도계, 반직신 → 반직선).
 * 둘 가운데 하나일 때만(합이 0.74 이상), 지금 읽은 것이 낱말도 우리말도 아니고, 둘째 글자가 말마디의 첫머리부터 한자어를 만들 때만 바꾼다.
 */
const JOSA=/^(?:의|이|가|은|는|을|를|에|에서|에게|도|만|과|와|로|으로|고|며|면|아|어|야|요|다|네|지|게|자|한|할|함|해|하고|하며|하는|부터|까지|마다|보다|처럼|이다|이고|이며|입니다|이에요|예요|인|일|던|든|든지|거나|니|니까|라|라고|서|어서|아서|어요|아요|었다|았다|습니다|나)$/;
export function mend(letters,B){
  const words=[];let run=null;
  for(const g of letters)if(HAN.test(g.c)){if(!run)words.push(run=[]);run.push(g)}else run=null;
  for(const r of words)r.forEach((g,k)=>{
    if(!g.or||r.length<2)return;
    const [c,p]=g.or,text=r.map(v=>v.c).join(''),reach=ch=>{for(let b=Math.min(r.length,6);b>k&&b>1;b--)if(B.word(text.slice(0,k)+ch+text.slice(k+1,b))?.origin)return b;return 0},long=reach(c);
    if(!long||reach(g.c)||long<3&&(p<g.sure*.2||p+g.sure<.74||JOSA.test(text.slice(1))||r.some(v=>v!==g&&v.sure<.85)))return;
    const t=B.tokens(text);if(t.a.some((a,i)=>a<=k&&t.b[i]>k&&t.b[i]-a>1))return;
    g.c=c;g.sure=Math.max(p,.7);delete g.or;
  });
  return letters;
}

const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const area=r=>Math.max(0,r[2]-r[0])*Math.max(0,r[3]-r[1]);
const shared=(a,b)=>area([Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])]);
/** 새 글줄이 옛 글줄의 자리를 대신하는지 */
const replaces=(box,old)=>{const n=shared(box,old),h=(box[3]-box[1])/(old[3]-old[1]);return n>area(old)*.5||n>area(box)*.5&&h>.6&&h<1.65};

/** 위아래로 이어지는 글줄을 한 문단으로, 가까운 문단을 한 묶음으로 */
export function arrange(lines){
  const list=lines.slice().sort((a,b)=>a.box[1]-b.box[1]||a.box[0]-b.box[0]),paras=[];
  for(const l of list){
    const [x0,y0,x1,y1]=l.box,h=y1-y0;
    let best,near=Infinity;
    for(const p of paras){
      const q=p.lines.at(-1),[a0,b0,a1,b1]=q.box,ph=b1-b0,gap=y0-b1;
      if(gap<-h*.4||gap>Math.min(h,ph)*1.15||Math.max(h,ph)/Math.min(h,ph)>1.38||q.dark!==l.dark||Math.abs(q.bg-l.bg)>30)continue;      // 바탕색이 다르면 다른 칸의 글이다
      if(Math.min(x1,a1)-Math.max(x0,a0)<Math.min(x1-x0,a1-a0)*.5)continue;
      // 문단의 왼쪽 끝이 비슷해야 이어지는 글이다 (들여쓰기는 허용)
      if(Math.abs(x0-p.left)>h*2.6&&Math.abs((x0+x1)/2-(a0+a1)/2)>h*1.2)continue;
      if(gap<near){near=gap;best=p}
    }
    if(best){best.lines.push(l);best.left=Math.min(best.left,x0);best.right=Math.max(best.right,x1)}
    else paras.push({lines:[l],left:x0,right:x1});
  }
  // 묶음: 서로 가까운 문단끼리
  const box=p=>[p.left,p.lines[0].box[1],p.right,p.lines.at(-1).box[3]];
  paras.forEach((p,i)=>{p.box=box(p);p.group=i});
  const find=p=>{while(paras[p].group!==p)p=paras[p].group;return p};
  for(let i=0;i<paras.length;i++)for(let j=0;j<i;j++){
    const a=paras[i].box,b=paras[j].box,h=Math.min(paras[i].lines[0].box[3]-paras[i].lines[0].box[1],paras[j].lines[0].box[3]-paras[j].lines[0].box[1])*3.2;
    if(overlap([a[0]-h,a[1]-h,a[2]+h,a[3]+h],b)){const x=find(i),y=find(j);if(x!==y)paras[Math.max(x,y)].group=Math.min(x,y)}
  }
  paras.forEach((p,i)=>{p.group=find(i)});
  return paras;
}

/** 문단의 글과, 글자마다 어느 줄의 몇째 글자인지. wrap: 줄이 바뀐 자리가 띄어 쓴 곳일 확률 */
export function textOf(para,wrap){
  const {lines,right}=para,str=lines.map(l=>l.letters.map(g=>g.c).join('')),glue=[],ask=[];
  for(let i=1;i<lines.length;i++){
    const before=lines[i-1],l=lines[i],h=l.box[3]-l.box[1],room=right-before.box[2];
    const stop=l.letters.findIndex(g=>g.c===' '),first=l.letters[stop<0?l.letters.length-1:stop-1];
    // 앞줄에 자리가 넉넉히 남았는데 줄을 바꿨으면 다른 글이다
    if(room>=h*1.5){glue[i]=room<first.r-l.box[0]+h*.5?' ':'\n';continue}
    glue[i]=' ';
    if(HAN.test(str[i-1].at(-1))&&HAN.test(str[i][0]))ask.push([i,wrap(str[i-1],str[i])]);
  }
  settle(ask.map(v=>v[1])).forEach((p,k)=>{if(p<.5)glue[ask[k][0]]=''});
  let text='';const at=[];
  lines.forEach((l,n)=>{
    if(glue[n]){text+=glue[n];at.push(null)}
    l.letters.forEach((g,i)=>{text+=g.c;at.push(g.c===' '?null:[l,i])});
  });
  return {text,at};
}

/**
 * 같은 줄을 다시 읽었을 때, 바뀌지 않은 글자와 마우스 화살표에 가린 글자는 예전에 읽은 것을 그대로 쓴다.
 * 화살표가 작은 글자를 가리면 다른 글자로 읽혀, 가리키고 있던 낱말의 색과 뜻풀이가 사라지기 때문이다.
 */
export function recall(letters,old,box,dirty,arrow){
  const h=box[3]-box[1];
  if(Math.abs(old.box[1]-box[1])>h*.22||Math.abs(old.box[3]-box[3])>h*.22)return letters;
  const at=g=>[g.l,box[1],g.r,box[3]],hid=g=>!!arrow&&overlap(at(g),arrow),solid=g=>g.c!==' ',was=old.letters.filter(solid),now=letters.filter(solid);
  // 화살표 밖의 글자들이 대부분 그대로면 같은 글이다
  const open=was.filter(g=>!hid(g)),twin=g=>now.some(v=>v.c===g.c&&Math.abs(v.l+v.r-g.l-g.r)<(g.r-g.l)*.8),like=open.length>1&&open.filter(twin).length>=open.length*.7;
  // 같은 자리를 이번에 다른 글자로 더 또렷이 읽었으면 새것을 믿는다 (나타나는 도중에 잘못 읽은 글자)
  const better=g=>!hid(g)&&now.some(v=>v.c!==g.c&&v.sure>g.sure+.02&&Math.min(v.r,g.r)-Math.max(v.l,g.l)>(g.r-g.l)*.6);
  const keep=[];for(const g of was)if(!dirty.some(r=>overlap(at(g),r))){if(!better(g))keep.push({...g})}else if(like&&hid(g))keep.push({c:g.c,sure:g.sure,air:g.air,or:g.or,l:g.l,r:g.r});
  if(!keep.length)return letters;
  const rest=letters.filter(g=>!solid(g)||!keep.some(k=>Math.min(k.r,g.r)-Math.max(k.l,g.l)>Math.min(k.r-k.l,g.r-g.l)*.35));
  return [...rest,...keep].sort((a,b)=>a.l-b.l||a.r-b.r);
}

export function createBrain(B,wrap){
  const screens=new Map();let serial=0;
  const plain={levels:[],article:true,lesson:true,school:true};
  const screen=id=>{let s=screens.get(id);if(!s)screens.set(id,s={lines:[],stale:[],shown:new Map(),before:[]});return s};
  /**
   * 바뀐 자리에 걸친 글줄을 덜어 낸다. 색은 새로 읽은 줄이 들어올 때 바꿔치기하고(깜빡이지 않게), 다 읽은 뒤에 finish로 마무리한다.
   * drop: 화면에서 이미 가려 둔 글줄의 번호, held: 영상 위에 그대로 있는 글줄의 번호
   */
  function forget(id,rects,drop=[],held=[]){
    const s=screen(id),off=new Set(drop),keep=new Set(held);
    s.lines=s.lines.filter(l=>{
      if(keep.has(l.id)||!off.has(l.id)&&!rects.some(r=>overlap(l.box,r)))return true;
      l.lost=!l.marks?.length||l.marks.some(b=>rects.some(r=>overlap(b,r)));s.stale.push(l);return false;
    });
    for(const l of s.stale)if(off.has(l.id))l.lost=true;
  }
  /** 읽기가 끝났다. 대신할 줄이 나오지 않은 옛 글줄은 버리고, 색칠한 낱말이 그대로인 줄은 되살린다. 버린 번호를 돌려준다. */
  function finish(id){
    const s=screen(id),gone=[];
    for(const l of s.stale)if(!l.lost)s.lines.push(l);else if(s.shown.delete(l.id))gone.push(l.id);
    s.stale=[];return gone;
  }
  /**
   * 우리 색이 화면 그림에 함께 잡히는 컴퓨터: 읽을 그림에서 색을 올려 둔 자리를, 떠 두었던 원래 화소로 되돌린다.
   * worn: 지금 색이 보이는 글줄의 번호. 색이 놓인 자리는 바뀌면 곧바로 가리므로, 보이는 동안은 밑의 글이 그대로다.
   */
  function strip(id,worn,px,w,h,[x,y]){
    const s=screen(id),on=new Set(worn);
    for(const l of [...s.lines,...s.stale])if(on.has(l.id)&&l.cores)for(const [a,b,c,d] of l.cores){
      const [bx,by]=l.box,{up,down,whole,w:cw,h:ch}=l.crop,x0=Math.max(a,bx,x),x1=Math.min(c,bx+cw,x+w),y0=Math.max(b,by-up,y),y1=Math.min(d,by+ch+down,y+h);
      if(x1>x0)for(let Y=y0;Y<y1;Y++){const from=((Y-by+up)*cw+x0-bx)*4;px.set(whole.subarray(from,from+(x1-x0)*4),((Y-y)*w+x0-x)*4)}
    }
  }
  /** 글줄이 얼마나 또렷이 읽혔는지 */
  const clear1=l=>{const g=l.letters.filter(g=>HAN.test(g.c));return g.length?g.reduce((n,v)=>n+v.sure,0)/g.length:0};
  /** 흐릿하게 읽혀 한 번 더 꼼꼼히 읽어 볼 글줄인지 */
  const faint=l=>l.letters.some(g=>HAN.test(g.c)&&g.sure<.88);
  /** 새로 읽은 글줄을 넣는다. px: 읽은 네모의 그림, [x,y]: 네모의 화면 자리, job: 읽은 일(번호 id, 바뀐 자리 odd, 화살표 자리 arrow). 밀려난 옛 글줄의 번호를 돌려준다. */
  function add(id,found,px,w,h,[x,y],{id:job,odd=[],arrow,film=false,careful=false}={}){
    const s=screen(id),gone=[];
    for(const f of found){
      // 꼼꼼히 다시 읽은 것이 먼저 읽은 것보다 또렷할 때만 바꾼다
      if(careful){const b=[f.box[0]+x,f.box[1]+y,f.box[2]+x,f.box[3]+y],was=s.lines.filter(l=>l.job!==job&&shared(l.box,b)>Math.min(area(l.box),area(b))*.5);if(was.length&&(clear1(f)<Math.min(...was.map(clear1))+.02||was.reduce((n,l)=>n+l.letters.filter(g=>HAN.test(g.c)).length,0)>f.letters.filter(g=>HAN.test(g.c)).length+1))continue}
      const [l,t,r,b]=f.box,cw=r-l,ch=b-t,box=[l+x,t+y,r+x,b+y];
      let letters=f.letters;for(const g of letters){g.l+=x;g.r+=x}
      // 글자 사이에 놓인 마우스 화살표가 숫자나 기호로 흐릿하게 읽힌 것은 버린다 (지1역 → 지역)
      if(arrow&&overlap(box,arrow))letters=letters.filter(g=>g.c===' '||HAN.test(g.c)||g.sure>.9||g.l+g.r<arrow[0]*2||g.l+g.r>arrow[2]*2);
      const old=v=>{if(v.job===job||!replaces(box,v.box))return true;letters=recall(letters,v,box,careful?[box]:odd,arrow);if(s.shown.delete(v.id))gone.push(v.id);return false};
      s.lines=s.lines.filter(old);s.stale=s.stale.filter(old);
      letters=mend(spaced(letters,wrap),B);
      if(!letters.some(g=>HAN.test(g.c)))continue;
      // 글자 위에 놓일 별과 아래에 놓일 뜻의 바탕까지 알 수 있게 줄 위쪽(up)과 아래쪽(down)도 조금 떠 둔다
      const up=Math.min(t,Math.ceil(ch*.5)),down=Math.min(h-b,Math.ceil(ch*.7)),whole=new Uint8Array(cw*(up+ch+down)*4),crop={w:cw,h:ch,px:whole.subarray(up*cw*4),up,down,whole};
      for(let i=0;i<up+ch+down;i++)whole.set(px.subarray(((t-up+i)*w+l)*4,((t-up+i)*w+r)*4),i*cw*4);
      s.lines.push({id:++serial,job,box,bg:f.bg,dark:f.dark,bars:f.bars,rough:f.rough||film,film,letters,crop,shaken:f.shaken});
    }
    return gone;
  }
  /**
   * 화면의 글 전체를 다시 읽어 색칠할 것을 만든다.
   * 되돌리는 값: 새로 그리거나 바뀐 글줄 [{id, box, marks}], 색이 없어진 글줄의 번호 gone
   */
  async function paint(id,{sheer=false,pen=null,ratio=1}={}){
    const s=screen(id),paras=arrange(s.lines),blocks=paras.map(p=>{const v=textOf(p,wrap);return {...v,group:p.group}});
    const all=blocks.map(b=>b.text).join('\n'),topic=B.profile(all.slice(0,3000));
    const hits=B.page(blocks.map(b=>({text:b.text,group:b.group,context:{...plain,levels:[B.profile(b.text),topic]}})),{lesson:true,around:s.before.map(t=>[t,.3])});
    const per=new Map();
    blocks.forEach((b,i)=>{
      for(const hit of hits[i]){
        if(!hit.origin)continue;
        const cells=hit.at.map(k=>b.at[k]);
        if(cells.some(c=>!c))continue;
        const parts=hit.at.map((_,k)=>hit.origin[k]&&hit.origin[k]!=='·'?B.part(hit.word[k],hit.origin[k],hit.origin):undefined);
        if(!parts.some(v=>v&&v.color))continue;
        // 흐리게 읽힌 글자가 낀 낱말은 틀린 글자일 수 있어 칠하지 않는다
        if(cells.reduce((n,[l,k])=>n+l.letters[k].sure,0)/cells.length<.62)continue;
        const word={word:hit.word,origin:hit.origin,gloss:hit.gloss||'',guess:!!hit.provisional,parts:hit.at.map((_,k)=>parts[k]?{sound:hit.word[k],meaning:globalThis.BichumHun?.shortHun?.(hit.word[k]+hit.origin[k],parts[k].meaning,hit.origin)??parts[k].meaning,color:parts[k].color}:{sound:hit.word[k]})};
        // 줄이 바뀌며 나뉜 낱말은 줄마다 따로 그린다
        for(const line of new Set(cells.map(c=>c[0]))){
          let list=per.get(line);if(!list)per.set(line,list=[]);
          list.push({word,glyphs:cells.map(([l,k],n)=>l===line&&parts[n]?.color?[k,hun(hit.word[n],hit.origin[n],parts[n].meaning),parts[n]]:null).filter(Boolean)});
        }
      }
    });
    const lines=[],gone=[],draft=[];
    for(const line of s.lines){
      const list=per.get(line)||[],key=list.map(m=>m.word.word+m.word.origin+m.word.guess+m.glyphs.map(g=>g[0]).join()).join('|');
      // 아래에 새 글줄이 나타나 뜻이 그 줄의 높이에 걸치게 되었으면 뜻을 다시 놓는다
      if(s.shown.get(line.id)===key&&!(line.low>top(s,line)))continue;
      if(!key){if(s.shown.has(line.id)){gone.push(line.id);s.shown.delete(line.id)}continue}
      s.shown.set(line.id,key);
      const marks=[];
      for(const {word,glyphs} of list){
        const out=[];
        for(const [k,say,info] of glyphs){
          const g=line.letters[k],cell=g.cell??=stencil(line,g)||0;
          if(!cell)continue;
          const face=B.finish.ink(info,'light'),deep=B.finish.ink(info,'light','plain').c;if(g.tone!==info.color){g.tone=info.color;g.pixels=colour(cell,face,deep,sheer,cell.rough||line.film)}
          const star=B.star(info),light=contrast(cell.paper,[255,255,255])>contrast(cell.paper,[0,0,0]);
          out.push({x:cell.x,y:cell.y,w:cell.w,h:cell.h,pixels:g.pixels,cell,paper:cell.paper,word,say,tone:[face.c,deep],own:cell.ink,...(star?.stars?{star:{symbol:star.symbol,colour:info.color===B.palette[8]?(light?'#e1edff':'#525d70'):light?'#ffe076':'#895e00'}}:{})});
        }
        // box: 글자가 놓인 자리(마우스를 올리는 곳), core: 별까지 합쳐 색이 놓인 자리
        if(out.length)marks.push({word,glyphs:out,box:[Math.min(...out.map(g=>g.x)),Math.min(...out.map(g=>g.y)),Math.max(...out.map(g=>g.x+g.w)),Math.max(...out.map(g=>g.y+g.h))],top:Math.min(...out.map(g=>g.y-rise(g)))});
      }
      const glyphs=marks.flatMap(m=>m.glyphs);line.marks=marks.map(m=>m.box);
      if(!glyphs.length){line.cores=line.stars=[];gone.push(line.id);continue}
      line.stars=glyphs.filter(g=>g.star).map(g=>[g.x,g.y-rise(g),g.x+g.w,g.y]);draft.push([line,marks,glyphs]);
    }
    const stars=s.lines.flatMap(l=>l.stars||[]);
    for(const d of draft){
      const [line,marks,glyphs]=d,notes=pen?plan(line,glyphs,pen.faces,ratio,Math.min(below(s,line),top(s,line)),stars,next(s,line)):[];line.low=notes.length?Math.max(...notes.map(n=>n.y+n.h)):0;
      for(const n of notes)n.ink=readable(...n.glyph.tone.map(c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16))),n.under,lightly(n.under,n.glyph.own),4.6);
      const cores=marks.map(({box,top})=>[box[0],top,box[2],box[3]]);line.cores=[...cores,...notes.map(n=>[n.x,n.y,n.x+n.w,n.y+n.h])];d.push(notes,cores);
    }
    if(pen)await pen.write(draft.flatMap(d=>d[3]));
    for(const [line,marks,glyphs,notes,cores] of draft)lines.push({id:line.id,box:line.box,image:compose(glyphs,line.crop,line.box,sheer,notes,pen?.faces),shaken:!!line.shaken?.some(r=>cores.some(c=>overlap(r,[c[0]-6,c[1]-6,c[2]+6,c[3]+6]))),film:line.film,      // 읽는 사이에 바뀐 곳이 색칠할 낱말에 닿았을 때만 가린 채로 올린다
     pins:pins(glyphs,sheer),
      marks:marks.map(({word,box},i)=>({word,box,core:cores[i]})),notes:notes.map(n=>({text:n.text,box:[n.x,n.y,n.x+n.w,n.y+n.h],under:n.plate?null:n.under}))});
    return {lines,gone,text:all};
  }
  /** 획 한가운데의 화소 몇 개: [x, y, 원래 색 셋, 우리가 올린 색 셋과 진하기, 바탕색 셋]. 영상 위에서 글자가 그대로 있는지를 이 점들로 안다. */
  function pins(glyphs,sheer){
    const out=[],each=Math.max(4,Math.min(24,Math.ceil(96/glyphs.length))),light=(p,i)=>.3*p[i]+.59*p[i+1]+.11*p[i+2],clear=sheer?64:44;let faint=0;
    for(const {x,y,w,cell:{a,crop,paper,at:[l,t]},pixels} of glyphs){
      const deep=[];for(let i=0;i<a.length;i++)if(a[i]>.93)deep.push(i);
      for(let k=0;k<each&&deep.length;k++){const i=deep[Math.floor((k+.5)*deep.length/each)],X=i%w,Y=(i-X)/w,p=((t+Y)*crop.w+l+X)*4;if(Math.abs(light(crop.px,p)-light(paper,0))<clear)faint++;out.push(x+X,y+Y,crop.px[p],crop.px[p+1],crop.px[p+2],pixels[i*4],pixels[i*4+1],pixels[i*4+2],pixels[i*4+3]/255,...paper)}
    }
    // 나타나는 중이라 흐릿한 글은 빈 바탕과 가려낼 수 없다. 영상 위의 글로 붙들지 않고, 또렷해진 다음에 읽는다.
    return Float32Array.from(faint*12>out.length*.4?[]:out);
  }
  /** 바로 아래에 놓인 글줄들 */
  const under=(s,{box:[l,t,r,b]})=>s.lines.filter(({box:q})=>(q[1]+q[3])/2>(t+b)/2+(b-t)*.3&&q[1]<b+(b-t)*.7&&q[0]<r&&q[2]>l);
  /** 그 글줄들의 글자가 시작하는 높이. 글줄의 네모는 넉넉해서, 한글의 너비와 높이가 비슷한 것으로 어림한다. */
  const top=(s,line)=>Math.min(1/0,...under(s,line).map(q=>{const w=q.letters.filter(g=>HAN.test(g.c)).map(g=>g.r-g.l).sort((a,b)=>a-b);return Math.ceil((q.box[1]+q.box[3])/2-w[w.length>>1]*.5)+1}));
  /** 그 글줄들의 글자가 차지하는 가로 자리 */
  const next=(s,line)=>under(s,line).flatMap(q=>q.letters.filter(g=>g.c!==' ').map(g=>[g.l,g.r]));
  /** 사진 위의 글은 빈 바탕을 화소로 알 수 없어, 바로 아래 글줄의 위 끝까지만 뜻을 놓는다 */
  const below=(s,{box:[l,,r,b],rough})=>rough?Math.floor(Math.min(...s.lines.filter(({box:q})=>(q[1]+q[3])/2>b&&q[0]<r&&q[2]>l).map(({box:q})=>q[1]+(q[3]-q[1])*.1))):1/0;
  /** 화면이 통째로 바뀔 때 앞 화면의 글을 옅은 문맥으로 남긴다 */
  function turn(id,text){
    const s=screen(id);
    if(text&&text.length>12){s.before=[text.slice(0,1500),...s.before.filter(t=>t!==text)].slice(0,3)}
  }
  const clear=id=>{if(id===undefined)screens.clear();else screens.delete(id)};
  /** 켤 때 미리 데워 둔다 */
  function start(){
    warm(B.palette.map(color=>[B.finish.ink({color},'light'),B.finish.ink({color},'light','plain').c]));
    for(let k=0;k<3;k++)B.page([{text:'우리 지역의 문화유산을 조사하는 방법을 알아봅시다. 원의 지름과 원주를 구하고 알맞은 수를 써넣으세요. 식물이 자라는 과정을 관찰합니다.',group:0,context:{...plain,levels:[]}}],{lesson:true,around:[]});
  }
  return {start,faint,add,paint,forget,finish,strip,turn,clear,screen};
}
