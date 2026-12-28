// 글을 좁은 칸에 접어 넣었을 때 줄 끝에서 갈라진 낱말을 잘못 칠하는지 센다
//   DOCS=docs.json node measure.mjs now any 503     (any: 글자마다 접기, word: 말마디마다 접기)
//   docs.json: [[출처, 글], …]
import fs from 'node:fs';
import {openWords,textOf as fresh} from '../app/brain.js';
import {createWrap} from '../app/wrap.js';
const W=createWrap(new Int8Array(fs.readFileSync(new URL('../app/models/wrap.bin',import.meta.url)).buffer.slice(0)));const now=p=>fresh(p,W);
const B=openWords(f=>fs.readFileSync(new URL('../app/engine/'+f,import.meta.url),'utf8')),docs=JSON.parse(fs.readFileSync(process.env.DOCS));
const plain={levels:[],article:true,lesson:true,school:true},HAN=/[가-힣]/;
let seed=7;const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;
const wide=c=>HAN.test(c)?20:c===' '?6:/[A-Za-z0-9]/.test(c)?11:/[.,!?'"()·:;]/.test(c)?7:18;
/** 크롬처럼 접는다. mode 'any': 글자마다, 'word': 어절마다 */
export function fold(text,width,mode){
  const lines=[];let cur=[],x=0;
  const push=()=>{while(cur.length&&cur.at(-1).c===' ')cur.pop();if(cur.length)lines.push(cur);cur=[];x=0};
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='\n'){push();lines.at(-1)&&(lines.at(-1).end=true);continue}
    const w=wide(c);
    if(x+w>width&&c!==' '&&!/[.,!?)\]}”’'"]/.test(c)){
      if(mode==='word'||!HAN.test(c)&&cur.length&&!HAN.test(cur.at(-1).c)&&cur.at(-1).c!==' '){
        let k=cur.length;while(k>0&&cur[k-1].c!==' ')k--;
        if(k>0){const rest=cur.splice(k);push();for(const g of rest){g.l-=rest[0].l0??0}
          cur=rest;x=0;for(const g of cur){const v=g.r-g.l;g.l=x;g.r=x+v;x+=v}}
        else push();
      }else push();
    }
    if(c===' '&&!cur.length)continue;
    cur.push({c,l:x,r:x+w,i,sure:1});x+=w;
  }
  push();return lines;
}
export function paras(text,width,mode){
  const out=[];let p=[];
  fold(text,width,mode).forEach((letters,n)=>{p.push({box:[letters[0].l,n*32,letters.at(-1).r,n*32+24],letters});if(letters.end){out.push(p);p=[]}});
  if(p.length)out.push(p);
  return out.map(lines=>({lines,right:Math.max(...lines.map(l=>l.box[2]))}));
}
const hits=text=>B.page([{text,group:0,context:{...plain,levels:[B.profile(text),B.profile(text)]}}],{lesson:true})[0];
export function paintOf(list,at){const m=new Map();for(const h of list){if(!h.origin)continue;h.at.forEach((k,n)=>{const j=at(k);if(j!==undefined&&h.origin[n]&&h.origin[n]!=='·')m.set(j,h.origin[n])})}return m}
const which=process.argv[2]||'now',mode=process.argv[3]||'any',limit=+process.argv[4]||400;
let join=now;
if(which==='space')join=(p,t)=>glueAll(p,' ');
if(which==='glue')join=(p,t)=>glueAll(p,'');
if(which.endsWith('.mjs'))join=(await import(new URL(which,import.meta.url))).textOf;
function glueAll(para,s){let text='';const at=[];para.lines.forEach((l,n)=>{if(n){const full=para.right-para.lines[n-1].box[2]<36,g=full?s:'\n';text+=g;for(const _ of g)at.push(null)}l.letters.forEach((g,i)=>{text+=g.c;at.push(g.c===' '?null:[l,i])})});return {text,at}}
let edges=0,cutEdges=0,wrong=0,miss=0,kept=0,right=0,bad=[],pts=0,ptsOk=0,t0=performance.now();
for(const [src,text] of docs.slice(0,limit)){
  const width=(18+Math.floor(rnd()*30))*20,ps=paras(text,width,mode);
  const ref=paintOf(hits(text),k=>k);
  for(const p of ps){
    const {text:t,at}=join(p,B.tokens);
    const got=paintOf(hits(t),k=>at[k]?at[k][0].letters[at[k][1]].i:undefined);
    p.lines.forEach((l,n)=>{
      if(!n)return;
      const prev=p.lines[n-1],a=prev.letters.at(-1).i,b=l.letters[0].i;
      if(!HAN.test(text[a])||!HAN.test(text[b])||!process.env.ALL&&p.right-prev.box[2]>=36)return;
      edges++;const inside=b===a+1;if(inside)cutEdges++;
      const k=t.length&&at.findIndex(v=>v&&v[0]===l&&v[1]===0),joined=at[k-1]!==null&&at[k-1]!==undefined;
      pts++;if(joined===inside)ptsOk++;
      // 갈라진 자리의 어절만 본다
      let s=a,e=b;while(s>0&&HAN.test(text[s-1]))s--;while(e+1<text.length&&HAN.test(text[e+1]))e++;
      let w=0,m=0;
      for(let i=s;i<=e;i++){if(i>a&&i<b)continue;const g=got.get(i),r=ref.get(i);if(g&&g!==r)w++;else if(r&&!g)m++;else if(r)right++}
      if(w){wrong++;if(bad.length<40)bad.push(text.slice(s,a+1)+'/'+text.slice(b,e+1)+' → '+[...text.slice(s,e+1)].map((c,i)=>got.get(s+i)||c).join(''))}
      if(m)miss++;
    });
  }
}
console.log(which,mode,'줄 바뀐 자리',edges,'그중 낱말 속',cutEdges,'붙임 판단',(100*ptsOk/pts).toFixed(1)+'%','| 잘못 칠함',wrong,(100*wrong/edges).toFixed(2)+'%','빠뜨림',miss,(100*miss/edges).toFixed(2)+'%','맞은 글자',right,((performance.now()-t0)/1000).toFixed(0)+'s');
if(process.env.V)console.log(bad.join('\n'));
