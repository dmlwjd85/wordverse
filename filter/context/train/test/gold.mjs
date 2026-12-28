// 시험지의 정답이 사전에 있는 한자인지 본다 (엔진의 답은 보지 않는다)
import fs from 'node:fs';import readline from 'node:readline';import {load,sameHanja} from './sheet.mjs'
const G=new Map();for(const p of load(process.argv[2]))for(const l of p.lines)for(const g of l.gold)if(g.h){const k=g.w;(G.get(k)||G.set(k,new Set()).get(k)).add(g.h)}
const D=new Map();for await(const l of readline.createInterface({input:fs.createReadStream('/home/claude/eval/work/op.jsonl')})){const e=JSON.parse(l),w=e.w.replace(/[-^ㆍ]/g,'');if(G.has(w))(D.get(w)||D.set(w,new Set()).get(w)).add(e.o.map(o=>o[0]).join('').normalize('NFKC'))}
let n=0;for(const [w,hs] of G)for(const h of hs){n++;const d=[...(D.get(w)||[])];if(!d.some(x=>x.length===h.length&&[...h].every((c,i)=>c==='·'||sameHanja(c,x[i]))||x.includes(h)))console.log(w,h,'사전:',d.join(' ')||'없음')}
console.log('정답',n)
