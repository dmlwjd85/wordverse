// 헷갈리는 말이 든 문장을 고르게 뽑는다 (형태소 분석기로 정답을 붙일 자료)
import fs from 'node:fs';import readline from 'node:readline'
const W='/home/claude/eval/work/',J=f=>JSON.parse(fs.readFileSync(W+f,'utf8'))
const inv=J('inv.json'),one=J('one_inv.json'),tails=new Set(J('tails.json').slice(0,3010).map(t=>t[0]))
const need=new Map()
const pr=new Map()
{const tot={},low={}
for(const [w,t,a,n] of J('wt.json')){if(n>=8){const q=a/n;pr.set(w+'|'+t,q>.015&&q<.985?(n>=40?110:50):q<=.015?24:10)}if(n>=6&&a/n<.95){low[w]=(low[w]||0)+n}tot[w]=(tot[w]||0)+n}
for(const w in low)if(low[w]>=8)need.set(w,low[w])}
console.log('두 글자 이상',need.size)
const bag=new Map(),seen=new Map()
let rnd=12345;const R=()=>(rnd=(rnd*1103515245+12345)&0x7fffffff)/0x7fffffff
function put(key,t,s,at,cap){
  const k=key+'|'+t,n=(seen.get(k)||0)+1;seen.set(k,n)
  let b=bag.get(k);if(!b)bag.set(k,b=[])
  if(b.length<cap)b.push([s,at]);else{const j=Math.floor(R()*n);if(j<cap)b[j]=[s,at]}
}
const runs=/[가-힣]+/gu
function sent(s){
  if(s.length<6||s.length>220)return
  runs.lastIndex=0;let m
  while((m=runs.exec(s))){
    const r=m[0]
    for(let k=Math.min(8,r.length);k>1;k--){const w=r.slice(0,k);if(inv[w]&&tails.has(r.slice(k))){if(need.has(w))put(w,r.slice(k),s,m.index,pr.get(w+'|'+r.slice(k))||8);break}}
    // 한 글자는 sample1b 가 맡는다
  }
}
const cut=/(?<=[다요까죠오네음함됨]\.)\s+|(?<=[!?])\s+|\n+/
let i=0
for(const f of ['docs_misc.jsonl','docs_wiki.jsonl']){
  const rl=readline.createInterface({input:fs.createReadStream(W+f,{highWaterMark:1<<22})})
  for await(const l of rl){if((i++)%(f==='docs_wiki.jsonl'?4:1))continue;for(const s of JSON.parse(l).x.split(cut))sent(s.trim())}
}
for(const l of fs.readFileSync(W+'kr.jsonl','utf8').split('\n')){if(!l)continue;for(const s of JSON.parse(l).s)for(const x of s.ex)for(const y of x[1].split(' / '))sent(y)}
const o=fs.createWriteStream(W+'stage1.tsv');let n=0
for(const [k,b] of bag){const [w,t]=k.split('|');for(const [s,at] of b){o.write([w,t,at,seen.get(k),s].join('\t')+'\n');n++}}
o.end();console.log('뽑은 문장',n,'짝',bag.size)
