// 뜻 표시가 없는 글에서 같은 낱말의 자리를 모은다. (흔한 정도 계산과 되먹임 학습용)
import fs from 'node:fs';import readline from 'node:readline'
import {tokenizer} from '/home/claude/ctx/tokens.js'
import {loadBichum} from './lib_engine.mjs'
const B=loadBichum()
const W='/home/claude/eval/work/',J=f=>JSON.parse(fs.readFileSync(W+f,'utf8'))
const rows=J('tok_table.json'),names=J('stems.json'),tl=J('tails.json').slice(0,2500)
const ids=new Map(names.map((n,i)=>[n,i])),table=new Map(),verbs=new Set()
names.forEach((n,i)=>{if(n[0]==='~')verbs.add(i)});for(const [s,[st]] of rows)table.set(s,ids.get(st))
const tails=new Set(tl.map(t=>t[0])),tok=tokenizer(table,tails,verbs)
const inv=J('inv.json'),one=J('one_inv.json'),verb1=J('verb1.json')
const multi=new Set(Object.keys(inv).filter(w=>Object.keys(inv[w]).length>1))
const V1=new Set(Object.keys(verb1).filter(w=>Object.keys(verb1[w]).length>1))
const VB=/^(하|해|했|한|할|합|함|되|된|될|됐|돼|됨|됩|시키|시켜|시켰|시킨|시킬|시킵)/
let rnd=99;const R=()=>(rnd=(rnd*1103515245+12345)&0x7fffffff)/0x7fffffff
const CAP=+process.argv[2]||220
const store=new Map(),seen=new Map(),docs=[]
const END=/[.!?。\n]/
function sentence(x,a,b){let l=a,r=b;const stop=p=>END.test(x[p])&&!(x[p]==='.'&&/[0-9]/.test(x[p-1]||'')&&/[0-9]/.test(x[p+1]||''));while(l>0&&!stop(l-1)&&a-l<260)l--;while(r<x.length&&!stop(r)&&r-b<260)r++;return [l,r]}
const runs=/[가-힣]+/gu
let nd=0
function doc(x,src,cap){
  const T={id:[],a:[],b:[]};tok(x,(i,a,b)=>{T.id.push(i);T.a.push(a);T.b.push(b)})
  let used=false;const inDoc={}
  runs.lastIndex=0;let m
  const put=(key,word,tail,at)=>{
    if(src!=='u'&&(inDoc[key]=(inDoc[key]||0)+1)>2)return
    const kk=(src==='u'?'u:':'')+key
    const n=(seen.get(kk)||0)+1;seen.set(kk,n)
    let slot=store.get(kk);if(!slot)store.set(kk,slot=[])
    let j=slot.length;if(j>=cap){j=Math.floor(R()*n);if(j>=cap)return}
    const a=at,b=at+word.length,[l,r]=sentence(x,a,b),L=[],Rr=[]
    let lo=0,hi=T.a.length;while(lo<hi){const q=(lo+hi)>>1;if(T.a[q]<l)lo=q+1;else hi=q}
    for(let i=lo;i<T.a.length&&T.a[i]<r;i++){
      const s=x.slice(T.a[i],T.b[i])
      if(T.b[i]<=a){if(s!==word)L.push(T.id[i])}
      else if(T.a[i]>=b&&!(T.a[i]<b+tail.length)){if(s!==word)Rr.push(T.id[i])}
      else if(T.a[i]>=b)Rr.push(T.id[i])
    }
    L.reverse()
    const num=/[0-9]\s?$/.test(x.slice(Math.max(0,a-2),a))?1:0
    const toks=L.slice(0,14).map((v,i)=>v+':-'+(i+1)).concat(Rr.slice(0,14).map((v,i)=>v+':'+(i+1))).join(' ')
    slot[j]=[key,'?',src,nd,tail,num,toks,x.slice(Math.max(l,a-40),a)+'⟦'+word+'⟧'+x.slice(b,Math.min(r,b+40))].join('\t');used=true
  }
  while((m=runs.exec(x))){
    const s=m[0]
    for(let k=Math.min(s.length,8);k>1;k--){const w=s.slice(0,k);if(inv[w]&&tails.has(s.slice(k))){if(multi.has(w))put(w,w,s.slice(k),m.index);break}}
    if(one[s[0]]&&tails.has(s.slice(1)))put(s[0],s[0],s.slice(1),m.index)
    if(V1.has(s[0])&&VB.test(s.slice(1)))put(s[0]+'~',s[0],s.slice(1),m.index)
  }
  if(used)docs[nd]=T.id.slice(0,2500).join(' ')
  nd++
}
// 선생님 자료는 한 묶음(과목)을 한 글로
{const c=JSON.parse(fs.readFileSync('/home/claude/eval/corpus.json'));let buf=[],last='';
 const flush=()=>{if(buf.length)doc(buf.join('\n'),'u',1e9);buf=[]}
 c.forEach(([g,s],i)=>{if(g!==last||buf.length>=14){flush();last=g}buf.push(s)});flush()}
console.log('선생님 자료 글',nd)
let i=0
for(const f of ['docs_misc.jsonl','docs_wiki.jsonl']){
  const rl=readline.createInterface({input:fs.createReadStream(W+f,{highWaterMark:1<<22})})
  for await(const l of rl){if((i++)%(f==='docs_wiki.jsonl'?4:1))continue;const d=JSON.parse(l);if(d.id.startsWith('user'))continue;doc((d.t?d.t+'\n':'')+d.x,f==='docs_wiki.jsonl'?'w':d.id.slice(0,2),CAP)}
}
const o=fs.createWriteStream(W+'unl.tsv');let n=0
for(const b of store.values())for(const l of b){o.write(l+'\n');n++}
o.end();const p=fs.createWriteStream(W+'unl_docs.tsv');docs.forEach((d,i)=>{if(d!==undefined)p.write(i+'\t'+d+'\n')});p.end()
fs.writeFileSync(W+'freq.json',JSON.stringify(Object.fromEntries(seen)))
console.log('자리',n,'글',nd)
