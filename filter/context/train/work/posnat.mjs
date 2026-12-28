// 부사·대명사처럼 품사로 갈리는 순우리말 (가장, 자주, 여기 …) 이 든 문장 뽑기
import fs from 'node:fs';import readline from 'node:readline'
import {W,J,tails} from './rt.mjs'
const inv=J('inv.json'),need=new Map()
for(const w in inv){const n=inv[w][''];if(n&&n[1].some(p=>/부사|대명사|관형사|감탄사|동사|형용사/.test(p))&&Object.keys(inv[w]).length>1)need.set(w,n[1])}
const got={},out=[];const runs=/[가-힣]+/gu
for(const f of ['docs_misc.jsonl','docs_wiki.jsonl']){let i=0
  const rl=readline.createInterface({input:fs.createReadStream(W+f,{highWaterMark:1<<22})})
  for await(const l of rl){if((i++)%5)continue
    for(const s of JSON.parse(l).x.split(/(?<=[다요까]\.)\s+|\n+/)){if(s.length<8||s.length>200)continue
      runs.lastIndex=0;let m
      while((m=runs.exec(s))){const r=m[0];for(let k=Math.min(5,r.length);k>1;k--){const w=r.slice(0,k);if(need.has(w)&&tails.has(r.slice(k))){if((got[w]=(got[w]||0)+1)<=160)out.push([w,r.slice(k),m.index,1,s.replace(/\t/g,' ')].join('\t'));break}}}}}}
fs.writeFileSync(W+'posnat.tsv',out.join('\n'));console.log(need.size,out.length,[...need.keys()].join(' '))
