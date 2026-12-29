// 읽은 글을 모아 두고, 글 전체의 문맥으로 한자어를 찾아 색칠할 자리를 만든다.
// 화면마다 글줄 목록을 들고 있다가 바뀐 곳만 갈아 끼운다. 아무것도 저장하지 않는다.
import vm from 'node:vm';
import {settle} from './wrap.js';
import {stencil,colour,contrast,compose,rise,warm} from './ink.js';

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
  const keep=[];for(const g of was)if(!dirty.some(r=>overlap(at(g),r)))keep.push({...g});else if(like&&hid(g))keep.push({c:g.c,sure:g.sure,l:g.l,r:g.r});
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
  /**
   * 우리 색이 화면 그림에 함께 잡히는 컴퓨터: 읽을 그림에서 색을 올려 둔 자리를, 떠 두었던 원래 화소로 되돌린다.
   * worn: 지금 색이 보이는 글줄의 번호. 색이 놓인 자리는 바뀌면 곧바로 가리므로, 보이는 동안은 밑의 글이 그대로다.
   */
  function strip(id,worn,px,w,h,[x,y]){
    const s=screen(id),on=new Set(worn);
    for(const l of [...s.lines,...s.stale])if(on.has(l.id)&&l.cores)for(const [a,b,c,d] of l.cores){
      const [bx,by]=l.box,{up,whole,w:cw,h:ch}=l.crop,x0=Math.max(a,bx,x),x1=Math.min(c,bx+cw,x+w),y0=Math.max(b,by-up,y),y1=Math.min(d,by+ch,y+h);
      if(x1>x0)for(let Y=y0;Y<y1;Y++){const from=((Y-by+up)*cw+x0-bx)*4;px.set(whole.subarray(from,from+(x1-x0)*4),((Y-y)*w+x0-x)*4)}
    }
  }
  /** 새로 읽은 글줄을 넣는다. px: 읽은 네모의 그림, [x,y]: 네모의 화면 자리, job: 읽은 일(번호 id, 바뀐 자리 odd, 화살표 자리 arrow). 밀려난 옛 글줄의 번호를 돌려준다. */
  function add(id,found,px,w,h,[x,y],{id:job,odd=[],arrow}={}){
    const s=screen(id),gone=[];
    for(const f of found){
      const [l,t,r,b]=f.box,cw=r-l,ch=b-t,box=[l+x,t+y,r+x,b+y];
      let letters=f.letters;for(const g of letters){g.l+=x;g.r+=x}
      // 글자 사이에 놓인 마우스 화살표가 숫자나 기호로 흐릿하게 읽힌 것은 버린다 (지1역 → 지역)
      if(arrow&&overlap(box,arrow))letters=letters.filter(g=>g.c===' '||HAN.test(g.c)||g.sure>.9||g.l+g.r<arrow[0]*2||g.l+g.r>arrow[2]*2);
      const old=v=>{if(v.job===job||!replaces(box,v.box))return true;letters=recall(letters,v,box,odd,arrow);if(s.shown.delete(v.id))gone.push(v.id);return false};
      s.lines=s.lines.filter(old);s.stale=s.stale.filter(old);
      letters=spaced(letters);
      if(!letters.some(g=>HAN.test(g.c)))continue;
      // 글자 위에 놓일 별의 바탕까지 알 수 있게 줄 위쪽(up)도 조금 떠 둔다
      const up=Math.min(t,Math.ceil(ch*.5)),whole=new Uint8Array(cw*(ch+up)*4),crop={w:cw,h:ch,px:whole.subarray(up*cw*4),up,whole};
      for(let i=0;i<ch+up;i++)whole.set(px.subarray(((t-up+i)*w+l)*4,((t-up+i)*w+r)*4),i*cw*4);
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
          if(g.tone!==info.color){g.tone=info.color;g.pixels=colour(cell,B.finish.ink(info,'light'),B.finish.ink(info,'light','plain').c,sheer)}
          const star=B.star(info),light=contrast(cell.paper,[255,255,255])>contrast(cell.paper,[0,0,0]);
          out.push({x:cell.x,y:cell.y,w:cell.w,h:cell.h,pixels:g.pixels,paper:cell.paper,...(star?.stars?{star:{symbol:star.symbol,colour:info.color===B.palette[8]?(light?'#e1edff':'#525d70'):light?'#ffe076':'#895e00'}}:{})});
        }
        // box: 글자가 놓인 자리(마우스를 올리는 곳), core: 별까지 합쳐 색이 놓인 자리
        if(out.length)marks.push({word,glyphs:out,box:[Math.min(...out.map(g=>g.x)),Math.min(...out.map(g=>g.y)),Math.max(...out.map(g=>g.x+g.w)),Math.max(...out.map(g=>g.y+g.h))],top:Math.min(...out.map(g=>g.y-rise(g)))});
      }
      line.marks=marks.map(m=>m.box);line.cores=marks.map(({box,top})=>[box[0],top,box[2],box[3]]);
      const glyphs=marks.flatMap(m=>m.glyphs);
      if(!glyphs.length){gone.push(line.id);continue}
      lines.push({id:line.id,box:line.box,image:compose(glyphs,line.crop,line.box,sheer),marks:marks.map(({word,box},i)=>({word,box,core:line.cores[i]})),shaken:line.shaken});
    }
    return {lines,gone,text:all};
  }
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
  return {start,add,paint,forget,finish,strip,turn,clear,screen};
}
