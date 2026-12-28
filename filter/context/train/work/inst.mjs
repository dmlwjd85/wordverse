// 뜻이 확인된 예문에서 둘레 낱말을 뽑는다.
import fs from 'node:fs'
import readline from 'node:readline'
import {tokenizer} from '/home/claude/ctx/tokens.js'
import {loadBichum} from './lib_engine.mjs'
const B=loadBichum()
const W='/home/claude/eval/work/'
const J=f=>JSON.parse(fs.readFileSync(W+f,'utf8'))
const rows=J('tok_table.json'),names=J('stems.json'),tl=J('tails.json').slice(0,2500)
const ids=new Map(names.map((n,i)=>[n,i])),table=new Map(),verbs=new Set()
names.forEach((n,i)=>{if(n[0]==='~')verbs.add(i)})
for(const [s,[st]] of rows)table.set(s,ids.get(st))
const tails=new Set(tl.map(t=>t[0]))
const tok=tokenizer(table,tails,verbs)
const inv=J('inv.json'),one=J('one_inv.json'),verb1=J('verb1.json'),alias=J('alias.json')
const VAR={'敎':'教','絕':'絶','眞':'真','牀':'床','隷':'隸','箇':'個','强':'強','淸':'清','靑':'青','旣':'既','黃':'黄','衞':'衛','産':'産','內':'內','戶':'戶','硏':'研','尙':'尚','卽':'即','曆':'曆','峯':'峰','裏':'裡','眾':'衆'}
const senses=w=>w.length===1?one[w]:inv[w]
const want=w=>{const s=senses(w);return s&&Object.keys(s).length>1}
const fitH=(w,h)=>{const s=senses(w);if(!s)return;if(s[h])return h;const al=alias[w]?.[h]||alias[w]?.[[...h].map(c=>VAR[c]||c).join('')];if(al&&s[al])return al;const v=[...h].map(c=>VAR[c]||c).join('');if(s[v])return v;const back=Object.keys(s).find(k=>k&&k.length===h.length&&[...k].every((c,i)=>c===h[i]||c==='·'||VAR[h[i]]===c||VAR[c]===h[i]));return back}
const VB=/^(하|해|했|한|할|합|함|하[가-힣]|되|된|될|됐|돼|됨|됩|시키|시켜|시켰|시킨|시킬|시킵)/
const out=fs.createWriteStream(W+'inst.tsv',{highWaterMark:1<<22}),dout=fs.createWriteStream(W+'docs_tok.tsv',{highWaterMark:1<<22})
const count={};let nd=0,ni=0
const END=/[.!?。\n]/
function sentence(x,a,b){
  let l=a,r=b
  const stop=p=>END.test(x[p])&&!(x[p]==='.'&&/[0-9]/.test(x[p-1]||'')&&/[0-9]/.test(x[p+1]||''))
  while(l>0&&!stop(l-1)&&a-l<260)l--
  while(r<x.length&&!stop(r)&&r-b<260)r++
  return [l,r]
}
function tokensOf(x){const t={id:[],a:[],b:[]};tok(x,(i,a,b)=>{t.id.push(i);t.a.push(a);t.b.push(b)});return t}
let docProf=null,lastLR='',lastHits=[]
function emit(key,sense,src,doc,x,T,a,b,tail,word){
  const [l,r]=sentence(x,a,b)
  let eng='-'
  if(word.length>1){
    const k=doc+':'+l+':'+r+':'+(doc<0?x:'')
    if(k!==lastLR){lastLR=k;const st=x.slice(l,r).replace(/[\u3400-\u9fff\uf900-\ufaff]/g,' ');lastHits=B.analyze(st,false,{levels:[B.profile(st),...(docProf?[docProf]:[])],article:true,lesson:true,school:true})}
    const h=lastHits.find(h=>h.start===a-l&&h.word===word)
    eng=h?(h.origin||'')+'|'+(h.basis||'')+(h.provisional?'~':''):'-'
  }
  // 둘레 낱말: 같은 낱말은 뺀다
  let lo=0,hi=T.a.length
  while(lo<hi){const m=(lo+hi)>>1;if(T.a[m]<l)lo=m+1;else hi=m}
  const L=[],R=[]
  for(let i=lo;i<T.a.length&&T.a[i]<r;i++){
    if(T.b[i]<=a){if(x.slice(T.a[i],T.b[i])!==word)L.push(T.id[i])}
    else if(T.a[i]>=b&&!(T.a[i]<b+tail.length)){if(x.slice(T.a[i],T.b[i])!==word)R.push(T.id[i])}
    else if(T.a[i]>=b){R.push(T.id[i])}
  }
  L.reverse()
  const num=/[0-9]\s?$/.test(x.slice(Math.max(0,a-2),a))?1:0
  const s=L.slice(0,14).map((v,i)=>v+':-'+(i+1)).concat(R.slice(0,14).map((v,i)=>v+':'+(i+1))).join(' ')
  out.write(key+'\t'+sense+'\t'+src+'\t'+doc+'\t'+tail+'\t'+num+'\t'+s+'\t'+eng+'\n');ni++
  const c=count[key]??={};c[sense]=(c[sense]||0)+1
}
const runs=/[가-힣]+/gu
// 1) 사전 예문
function dict(e,src,examples,sense,key,word,verb){
  for(const x of examples){
    if(!x)continue
    let T,m;runs.lastIndex=0
    while((m=runs.exec(x))){
      const s=m[0]
      if(!s.startsWith(word))continue
      const tail=s.slice(word.length)
      if(verb?!VB.test(tail):(tail&&!tails.has(tail)))continue
      T??=tokensOf(x)
      emit(key,sense,src,-1,x,T,m.index,m.index+word.length,tail,word);break
    }
  }
}
const Hh=/[\u3400-\u9fff\uf900-\ufaff]/
const SUF=/(하다|되다|시키다|스럽다|롭다)$/
function entry(w,o,exs,src){
  if(!w||!/^[가-힣]+$/.test(w))return
  const isH=Hh.test(o||'')
  const alts=isH?(o.normalize('NFKC').replace(/\s/g,'').split(/[\/,]/)):['']
  const pick=(word,list)=>{for(const a of list){const f=a===''?(senses(word)?.['']?'':undefined):fitH(word,[...a].map(c=>Hh.test(c)?c:'·').join(''));if(f!==undefined)return f}}
  if(want(w)){const f=pick(w,alts);if(f!==undefined)dict(null,src,exs,f,w,w,false)}
  const m=SUF.exec(w)
  if(m&&isH){
    const b=w.slice(0,m.index)
    if(b.length>1&&want(b)){const f=pick(b,alts.map(a=>a.slice(0,b.length)));if(f!==undefined)dict(null,src,exs,f,b,b,false)}
    if(b.length===1&&verb1[b]&&Object.keys(verb1[b]).length>1&&m[1]!=='스럽다'&&m[1]!=='롭다'){
      const f=alts.map(a=>a[0]).find(h=>verb1[b][h]||verb1[b][VAR[h]]);if(f)dict(null,src,exs,verb1[b][f]?f:VAR[f],b+'~',b,true)
    }
  }
}
for(const l of fs.readFileSync(W+'kr.jsonl','utf8').split('\n')){if(!l)continue;const e=JSON.parse(l);if(e.u==='단어')entry(e.w,e.h,e.s.flatMap(s=>s.ex.flatMap(x=>x[1].split(' / '))),'k')}
console.log('기초사전',ni)
{const rl=readline.createInterface({input:fs.createReadStream(W+'st.jsonl')})
for await(const l of rl){const e=JSON.parse(l);const ex=e.s.flatMap(s=>s.ex.filter(x=>!x[1]).map(x=>x[0].replace(/<[^>]+>/g,'')));if(ex.length)entry(e.w.replace(/[-^ㆍ]/g,''),e.o.some(o=>o[1]==='한자')?e.o.map(o=>o[0]).join(''):'',ex,'s')}}
console.log('표준사전까지',ni)
// 2) 위키: 한자가 적힌 자리와 같은 글의 같은 낱말
{const rl=readline.createInterface({input:fs.createReadStream(W+'docs_wiki.jsonl',{highWaterMark:1<<22})})
for await(const l of rl){
  const d=JSON.parse(l);if(!d.a.length||/동음이의/.test(d.t))continue
  const map=new Map()
  for(const [at,w,h0] of d.a){
    if(!want(w))continue
    const h=fitH(w,h0)
    const v=map.get(w);const s=h===undefined?'?'+h0:h
    if(v===undefined)map.set(w,s);else if(v!==s)map.set(w,null)
  }
  for(const [w,s] of map)if(s===null)map.delete(w)
  if(!map.size)continue
  const x=d.t+'\n'+d.x,T=tokensOf(x)
  docProf=B.profile(x.replace(/[\u3400-\u9fff\uf900-\ufaff]/g,' '))
  dout.write(nd+'\t'+T.id.slice(0,3000).join(' ')+'\n')
  const seen={}
  const ann=new Set(d.a.map(v=>v[0]+d.t.length+1))
  runs.lastIndex=0;let m
  while((m=runs.exec(x))){
    const s=m[0]
    for(let k=Math.min(s.length,8);k>0;k--){
      const w=s.slice(0,k)
      if(!map.has(w))continue
      const tail=s.slice(k)
      if(tail&&!tails.has(tail))continue
      if(k===1&&!ann.has(m.index))continue
      const n=seen[w]=(seen[w]||0)+1
      if(n>5&&!ann.has(m.index))break
      emit(w,map.get(w),'w',nd,x,T,m.index,m.index+k,tail,w);break
    }
  }
  nd++
}}
console.log('위키까지',ni,'글',nd)
out.end();dout.end()
fs.writeFileSync(W+'inst_count.json',JSON.stringify(count))
const words=Object.keys(count);console.log('낱말',words.length,'뜻 둘 이상 예문',words.filter(w=>Object.keys(count[w]).filter(s=>s[0]!=='?').length>1).length)
