// 후보 낱말이 누리집 글에 몇 편·몇 번 나오는지
import fs from 'node:fs';import readline from 'node:readline'
const W='/home/claude/eval/w10/',J=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const [,,inp,out,...files]=process.argv
const cand=new Map(Object.keys(J(inp)).map(w=>[w,[0,0,-1]])),tails=new Set(J(W+'tails.json').slice(0,3010).map(t=>t[0])),runs=/[가-힣]+/gu
const heads=new Set([...cand.keys()].map(w=>w.slice(0,2)));let n=0
for(const f of files)for await(const l of readline.createInterface({input:fs.createReadStream(f,{highWaterMark:1<<22})})){
  n++;const x=JSON.parse(l).x;let m;runs.lastIndex=0
  while((m=runs.exec(x))){const s=m[0];if(s.length<2||!heads.has(s.slice(0,2)))continue
    for(let k=Math.min(s.length,8);k>1;k--){const c=cand.get(s.slice(0,k));if(!c||k<s.length&&!tails.has(s.slice(k)))continue;c[0]++;if(c[2]!==n){c[1]++;c[2]=n}break}}
}
fs.writeFileSync(out,JSON.stringify([...cand].map(([w,v])=>[w,v[0],v[1]])));console.log('글',n)
