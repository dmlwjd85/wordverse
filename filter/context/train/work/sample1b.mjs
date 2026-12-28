// 한 글자 말이 든 문장을 꼬리마다 넉넉히 뽑는다
import fs from 'node:fs';import readline from 'node:readline'
const W='/home/claude/eval/work/',J=f=>JSON.parse(fs.readFileSync(W+f,'utf8'))
const one=J('one_inv.json'),tails=new Set(J('tails.json').slice(0,3010).map(t=>t[0]))
const bag=new Map(),seen=new Map()
let rnd=777;const R=()=>(rnd=(rnd*1103515245+12345)&0x7fffffff)/0x7fffffff
function put(k,s,at){
  const n=(seen.get(k)||0)+1;seen.set(k,n)
  let b=bag.get(k);if(!b)bag.set(k,b=[])
  if(b.length<160)b.push([s,at]);else{const j=Math.floor(R()*n);if(j<160)b[j]=[s,at]}
}
const runs=/[가-힣]+/gu
function sent(s){
  if(s.length<6||s.length>200)return
  runs.lastIndex=0;let m
  while((m=runs.exec(s))){const r=m[0];if(one[r[0]]&&tails.has(r.slice(1)))put(r[0]+'|'+r.slice(1),s,m.index)}
}
const cut=/(?<=[다요까죠오네음함됨]\.)\s+|(?<=[!?])\s+|\n+/
let i=0
for(const f of ['docs_misc.jsonl','docs_wiki.jsonl']){
  const rl=readline.createInterface({input:fs.createReadStream(W+f,{highWaterMark:1<<22})})
  for await(const l of rl){if((i++)%(f==='docs_wiki.jsonl'?5:1))continue;for(const s of JSON.parse(l).x.split(cut))sent(s.trim())}
}
for(const l of fs.readFileSync(W+'kr.jsonl','utf8').split('\n')){if(!l)continue;for(const s of JSON.parse(l).s)for(const x of s.ex)for(const y of x[1].split(' / '))sent(y)}
// 꼬리마다 √빈도에 맞춰, 한 글자에 3200개까지
const by={};for(const [k,b] of bag){const [w,t]=k.split('|');(by[w]??=[]).push([t,b,seen.get(k)])}
const o=fs.createWriteStream(W+'stage1b.tsv');let n=0
for(const w in by){
  const r=by[w].sort((a,b)=>b[2]-a[2]);let left=3200
  const want=r.map(v=>Math.min(v[1].length,Math.ceil(Math.sqrt(v[2])*3)))
  const tot=want.reduce((a,b)=>a+b,0),q=Math.min(1,left/tot)
  r.forEach(([t,b,c],j)=>{const m=Math.max(1,Math.round(want[j]*q));for(const [s,at] of b.slice(0,m)){o.write([w,t,at,c,s].join('\t')+'\n');n++}})
}
o.end();console.log('한 글자 문장',n,Object.keys(by).length)
