// 지금 엔진이 칠한 말이 형태소 경계와 어긋나는지
import fs from 'node:fs';import readline from 'node:readline'
import {loadBichum} from './lib_engine.mjs'
const B=loadBichum(process.argv[2]?.split(',')||undefined)
const al=new Map()
for(const l of fs.readFileSync('align.jsonl','utf8').split('\n')){const [c,t,r]=l.split('\t');if(!t)continue;const m={};for(const x of (r||'').split(' ')){const [k,v]=x.split(':');if(v)m[k]=+v}al.set(c,[+t,m])}
const by=new Map();let hits=0,fp=0,ns=0
const limit=+process.argv[3]||40000
const rl=readline.createInterface({input:fs.createReadStream('docs_misc.jsonl')})
let skip=0
for await(const l of rl){
  if(skip++%9)continue
  for(const s of JSON.parse(l).x.split('\n')){
    if(s.length<8||s.length>300)continue
    ns++
    const ctx={levels:[B.profile(s)],article:true,lesson:true,school:true}
    for(const h of B.analyze(s,false,ctx)){
      if(!h.origin)continue
      hits++
      let a=h.start,b=h.end;while(a>0&&/[가-힣]/.test(s[a-1]))a--;while(b<s.length&&/[가-힣]/.test(s[b]))b++
      const run=s.slice(a,b),r=al.get(run);if(!r)continue
      const ok=(r[1][h.end-a]||0)/r[0]
      if(ok<.5&&r[0]>=5){fp++;const k=h.word+' '+h.origin+(h.provisional?'~':'')+' ← '+run;const v=by.get(k)||[0,ok.toFixed(2),s.slice(Math.max(0,a-18),b+14)];v[0]++;by.set(k,v)}
    }
  }
  if(ns>limit)break
}
console.log('문장',ns,'칠한 말',hits,'경계 어긋남',fp)
for(const [k,v] of [...by].sort((a,b)=>b[1][0]-a[1][0]).slice(0,110))console.log(v[0],k,v[1],'|',v[2])
