// 같은 글의 다른 낱말과 한자를 나누어 쓰는지: 뜻마다 글자별로 센다
import fs from 'node:fs';import readline from 'node:readline'
import {W,J,tails,inv,one,alias} from './rt.mjs'
import {loadBichum} from './lib_engine.mjs'
import {strip} from './strip.mjs'
import {createReader} from '/home/claude/ctx/reader.js'
const B=loadBichum(),d0=JSON.parse(fs.readFileSync('/home/claude/ctx/data.json','utf8')),R=createReader(d0,{part:B.part,senses:w=>B.choicesFor(w)})
const step=+process.argv[2]||5
const o=fs.createWriteStream(W+'agree.tsv');let nd=0,n=0,t0=Date.now()
const rl=readline.createInterface({input:fs.createReadStream(W+'docs_wiki.jsonl',{highWaterMark:1<<22})})
const need=new Map()
for(const l of fs.readFileSync(W+'lab.tsv','utf8').split('\n')){const r=l.split('\t');if(r[2]==='w'&&r[0].length>1){let s=need.get(r[3]);if(!s)need.set(r[3],s=new Set());s.add(r[0])}}
const ids=[...need.keys()].map(Number).sort((a,b)=>a-b)
console.log('글',ids.length)
// dump_lab 과 같은 차례로 센다
const {fitWant}=await import('./docorder.mjs')
for await(const l of rl){
  const d=JSON.parse(l);if(!d.a.length||/동음이의/.test(d.t))continue
  if(!fitWant(d))continue
  const id=nd++
  if(id%step||!need.has(''+id))continue
  const x=(d.t+'\n'+strip(d.x).text).slice(0,6000),lines=x.split('\n').filter(Boolean),pf=B.profile(x)
  const olds=lines.map(t=>B.analyze(t,false,{levels:[B.profile(t),pf],article:true,lesson:true,school:true})),v=R.view([[x,1]])
  const H=new Map()
  lines.forEach((t,i)=>{for(const h of R.read(t,olds[i],v)){if((h.p??1)<.88||!h.origin)continue;[...h.origin].forEach((c,k)=>{if(c==='·')return;const key=h.word[k]+c;let s=H.get(key);if(!s)H.set(key,s=new Map());s.set(h.word,(s.get(h.word)||0)+1)})}})
  for(const w of need.get(''+id)){
    const out=[]
    for(const h of Object.keys(inv[w])){if(!h)continue
      out.push(h+':'+[...h].map((c,k)=>{if(c==='·')return 0;const s=H.get(w[k]+c);if(!s)return 0;let m=0;for(const q of s.keys())if(q!==w&&!q.includes(w)&&!w.includes(q))m++;return m}).join('/'))}
    o.write(id+'\t'+w+'\t'+out.join(',')+'\n');n++
  }
  if(n%5000<3)process.stdout.write('.')
}
o.end();console.log('줄',n,(Date.now()-t0)/1000|0,'s')
