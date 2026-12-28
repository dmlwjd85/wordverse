// 새로 모은 글에서 1단계(정말 그 낱말인가) 예문을 뽑는다. 이미 분명한 자리는 건너뛴다.
//   node sample2.mjs 나올파일 씨앗 문서파일...
import fs from 'node:fs';import readline from 'node:readline'
const W='/home/claude/eval/w10/',J=f=>JSON.parse(fs.readFileSync(W+f,'utf8'))
const [,,outf,seed,...files]=process.argv
const inv=J('inv.json'),one=J('one_inv.json'),tails=new Set(J('tails.json').slice(0,3010).map(t=>t[0]))
const cap=new Map(),tot={},ok={}
for(const [w,t,a,n] of J('wt.json')){const q=a/n;tot[w]=(tot[w]||0)+n;ok[w]=(ok[w]||0)+a
  cap.set(w+'|'+t,n>=40&&q>=.985?0:n>=8?(q>.015&&q<.985?(n>=40?60:30):q<=.015?8:4):6)}
const skip=new Set();for(const w in tot)if(tot[w]>=300&&ok[w]/tot[w]>=.995)skip.add(w)
const bag=new Map(),seen=new Map()
let rnd=+seed;const R=()=>(rnd=(rnd*1103515245+12345)&0x7fffffff)/0x7fffffff
const own=s=>Buffer.from(s,'utf16le').toString('utf16le')      // 긴 글을 붙들고 있지 않게 베낀다
function put(k,s,at,c){
  const n=(seen.get(k)||0)+1;seen.set(k,n)
  if(!c)return
  let b=bag.get(k);if(!b)bag.set(k,b=[])
  if(b.length<c)b.push([own(s),at]);else{const j=Math.floor(R()*n);if(j<c)b[j]=[own(s),at]}
}
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)
const runs=/[가-힣]+/gu
function sent(s){
  if(s.length<8||s.length>200)return
  runs.lastIndex=0;let m
  while((m=runs.exec(s))){
    const r=m[0];let hit=0
    for(let k=Math.min(8,r.length);k>1;k--){const w=r.slice(0,k),t=r.slice(k);if(tails.has(t)&&has(inv,w)){hit=1;if(!skip.has(w)){const key=w+'|'+t;put(key,s,m.index,cap.get(key)??5)}break}}
    if(!hit&&has(one,r[0])&&tails.has(r.slice(1)))put(r[0]+'|'+r.slice(1),s,m.index,60)
  }
}
const cut=/(?<=[다요까죠오네음함됨]\.)\s+|(?<=[!?])\s+|\n+/
let i=0
for(const f of files){
  const rl=readline.createInterface({input:fs.createReadStream(f,{highWaterMark:1<<22})})
  for await(const l of rl){for(const s of JSON.parse(l).x.split(cut))sent(s.trim());if(++i%200000===0)console.log(i,bag.size,Math.round(process.memoryUsage().rss/1e6)+'MB')}
}
const o=fs.createWriteStream(outf);let n=0
const by={};for(const [k,b] of bag){const [w,t]=k.split('|');(by[w]??=[]).push([t,b,seen.get(k)])}
for(const w in by){
  const r=by[w].sort((a,b)=>b[2]-a[2]),left=w.length===1?1800:260
  const want=r.map(v=>w.length===1?Math.min(v[1].length,Math.ceil(Math.sqrt(v[2])*2)):v[1].length)
  const sum=want.reduce((a,b)=>a+b,0),q=Math.min(1,left/sum)
  r.forEach(([t,b,c],j)=>{const m=Math.max(1,Math.round(want[j]*q));for(const [s,at] of b.slice(0,m)){o.write([w,t,at,c,s].join('\t')+'\n');n++}})
}
o.end();fs.writeFileSync(outf+'.count.json',JSON.stringify([...seen]))
console.log('뽑은 문장',n,'짝',bag.size,'본 짝',seen.size)
