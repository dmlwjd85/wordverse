// 읽은 글을 모아 두고, 글 전체의 문맥으로 한자어를 찾아 색칠할 자리를 만든다.
// 화면마다 글줄 목록을 들고 있다가 바뀐 곳만 갈아 끼운다. 아무것도 저장하지 않는다.
import vm from 'node:vm';
import {settle} from './wrap.js';
import {stencil,colour,contrast} from './ink.js';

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

/** 띄어쓰기는 글자 사이의 간격으로 정한다. 읽기 모델은 작은 글자에서 빈칸을 자주 빠뜨린다. */
export function spaced(letters){
  const g=letters.filter(v=>v.c!==' '),model=new Set();
  let k=0;for(const v of letters){if(v.c===' ')model.add(k);else k++}
  const mid=g.map(v=>(v.l+v.r)/2),step=[],gap=[];
  for(let i=1;i<g.length;i++)if(HAN.test(g[i].c)&&HAN.test(g[i-1].c)){step.push(mid[i]-mid[i-1]);gap.push(g[i].l-g[i-1].r)}
  const pitch=step.sort((a,b)=>a-b)[Math.floor(step.length*.35)]||0,usual=middle(gap)/(pitch||1),out=[];
  g.forEach((v,i)=>{
    if(i){
      const e=(v.l-g[i-1].r)/(pitch||v.r-v.l||1);
      let open=model.has(i);
      if(step.length>3&&HAN.test(v.c)&&HAN.test(g[i-1].c)){
        const d=(mid[i]-mid[i-1])/pitch;
        open=(d-1)+(e-usual)>.32||d>1.28;
      }else if(!open)open=e>.42&&!/[.,!?)\]}”’·:;%]/.test(v.c);
      if(open)out.push({c:' ',l:g[i-1].r,r:v.l,sure:1});
    }
    out.push(v);
  });
  return out;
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
      if(gap<-h*.4||gap>Math.min(h,ph)*1.15||Math.max(h,ph)/Math.min(h,ph)>1.38||q.dark!==l.dark)continue;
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

export function createBrain(B,wrap){
  const screens=new Map();let serial=0;
  const plain={levels:[],article:true,lesson:true,school:true};
  const screen=id=>{let s=screens.get(id);if(!s)screens.set(id,s={lines:[],stale:[],shown:new Map(),before:[]});return s};
  /**
   * 바뀐 자리에 걸친 글줄을 덜어 낸다. 색은 새로 읽은 줄이 들어올 때 바꿔치기하고(깜빡이지 않게), 다 읽은 뒤에 finish로 마무리한다.
   * drop: 화면에서 이미 가려 둔 글줄의 번호
   */
  function forget(id,rects,drop=[]){
    const s=screen(id),off=new Set(drop);
    s.lines=s.lines.filter(l=>{
      if(!off.has(l.id)&&!rects.some(r=>overlap(l.box,r)))return true;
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
  /** 새로 읽은 글줄을 넣는다. px: 읽은 네모의 그림, [x,y]: 네모의 화면 자리, job: 한 번에 읽은 것끼리 같은 번호. 밀려난 옛 글줄의 번호를 돌려준다. */
  function add(id,found,px,w,h,[x,y],job){
    const s=screen(id),gone=[];
    for(const f of found){
      const [l,t,r,b]=f.box,cw=r-l,ch=b-t,box=[l+x,t+y,r+x,b+y];
      const old=v=>{if(v.job===job||!replaces(box,v.box))return true;if(s.shown.delete(v.id))gone.push(v.id);return false};
      s.lines=s.lines.filter(old);s.stale=s.stale.filter(old);
      const letters=spaced(f.letters);
      if(!letters.some(g=>HAN.test(g.c)))continue;
      const crop={w:cw,h:ch,px:new Uint8Array(cw*ch*4)};
      for(let i=0;i<ch;i++)crop.px.set(px.subarray(((t+i)*w+l)*4,((t+i)*w+r)*4),i*cw*4);
      for(const g of letters){g.l+=x;g.r+=x}
      s.lines.push({id:++serial,job,box,bg:f.bg,dark:f.dark,bars:f.bars,letters,crop,shaken:f.shaken});
    }
    return gone;
  }
  /**
   * 화면의 글 전체를 다시 읽어 색칠할 것을 만든다.
   * 되돌리는 값: 새로 그리거나 바뀐 글줄 [{id, box, marks}], 색이 없어진 글줄의 번호 gone
   */
  function paint(id,{sheer=false}={}){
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
          list.push({word,glyphs:cells.map(([l,k],n)=>l===line&&parts[n]?.color?[k,hit.word[n]+hit.origin[n],parts[n]]:null).filter(Boolean)});
        }
      }
    });
    const lines=[],gone=[];
    for(const line of s.lines){
      const list=per.get(line)||[],key=list.map(m=>m.word.word+m.word.origin+m.word.guess+m.glyphs.map(g=>g[0]).join()).join('|');
      if(s.shown.get(line.id)===key)continue;
      if(!key){if(s.shown.has(line.id)){gone.push(line.id);s.shown.delete(line.id)}continue}
      s.shown.set(line.id,key);
      const marks=[];
      for(const {word,glyphs} of list){
        const out=[];
        for(const [k,,info] of glyphs){
          const g=line.letters[k],cell=g.cell??=stencil(line,g)||0;
          if(!cell)continue;
          if(g.tone!==info.color){g.tone=info.color;g.pixels=colour(cell,line.crop,B.finish.ink(info,'light'),B.finish.ink(info,'light','plain').c,sheer)}
          const star=B.star(info),light=contrast(cell.paper,[255,255,255])>contrast(cell.paper,[0,0,0]);
          out.push({x:cell.x,y:cell.y,w:cell.w,h:cell.h,pixels:g.pixels,...(star?.stars?{star:star.symbol,starColour:info.color===B.palette[8]?(light?'#e1edff':'#525d70'):light?'#ffe076':'#895e00'}:{})});
        }
        if(out.length)marks.push({word,glyphs:out,box:[Math.min(...out.map(g=>g.x)),Math.min(...out.map(g=>g.y)),Math.max(...out.map(g=>g.x+g.w)),Math.max(...out.map(g=>g.y+g.h))]});
      }
      line.marks=marks.map(m=>m.box);
      lines.push({id:line.id,box:line.box,marks,shaken:line.shaken});
    }
    return {lines,gone,text:all};
  }
  /** 화면이 통째로 바뀔 때 앞 화면의 글을 옅은 문맥으로 남긴다 */
  function turn(id,text){
    const s=screen(id);
    if(text&&text.length>12){s.before=[text.slice(0,1500),...s.before.filter(t=>t!==text)].slice(0,3)}
  }
  const clear=id=>{if(id===undefined)screens.clear();else screens.delete(id)};
  return {add,paint,forget,finish,turn,clear,screen};
}
