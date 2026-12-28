// 후보 낱말 뒤에 무엇이 이어지는지: 토씨가 고르게 붙어야 온전한 낱말이다
import fs from 'node:fs';import readline from 'node:readline'
const W='/home/claude/eval/w10/',J=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const [,,inp,out,...files]=process.argv
const cand=new Map(Object.keys(J(inp)).map(w=>[w,{n:0,d:0,last:-1,t:new Map(),long:0}])),tails=new Set(J(W+'tails.json').slice(0,3010).map(t=>t[0])),runs=/[가-힣]+/gu
const heads=new Set([...cand.keys()].map(w=>w.slice(0,2)));let n=0
for(const f of files)for await(const l of readline.createInterface({input:fs.createReadStream(f,{highWaterMark:1<<22})})){
  n++;const x=JSON.parse(l).x;let m;runs.lastIndex=0
  while((m=runs.exec(x))){const s=m[0];if(s.length<2||!heads.has(s.slice(0,2)))continue
    for(let k=Math.min(s.length,8);k>1;k--){const c=cand.get(s.slice(0,k));if(!c)continue;const t=s.slice(k);c.n++;if(c.last!==n){c.d++;c.last=n}if(!tails.has(t))c.long++;if(c.t.size<60||c.t.has(t))c.t.set(t,(c.t.get(t)||0)+1);break}}
}
fs.writeFileSync(out,JSON.stringify([...cand].map(([w,v])=>[w,v.n,v.d,v.long,[...v.t].sort((a,b)=>b[1]-a[1]).slice(0,14)])));console.log('글',n)
