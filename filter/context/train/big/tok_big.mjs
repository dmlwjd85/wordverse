// 큰 말뭉치를 낱말 줄기 번호(int32)로. 글 사이는 -1
//   node tok_big.mjs 나올파일 종류:파일 …
import fs from 'node:fs';import readline from 'node:readline'
import {tokenizer} from '/home/claude/ctx/tokens.js'
const W='/home/claude/eval/work/',J=f=>JSON.parse(fs.readFileSync(W+f,'utf8'))
const rows=J('tok_table.json'),tl=J('tails.json').slice(0,2500),names=J('stems.json'),ids=new Map(names.map((n,i)=>[n,i])),table=new Map(),verbs=new Set()
names.forEach((n,i)=>{if(n[0]==='~')verbs.add(i)});for(const [s,[st]] of rows)table.set(s,ids.get(st))
const tok=tokenizer(table,new Set(tl.map(t=>t[0])),verbs)
const fd=fs.openSync(process.argv[2],'w'),N=1<<20,buf=new Int32Array(N);let k=0,total=0,docs=0,chars=0,t0=Date.now()
const flush=()=>{fs.writeSync(fd,Buffer.from(buf.buffer,0,k*4));k=0}
const put=i=>{if(k===N)flush();buf[k++]=i;total++}
function doc(x){const a=k,t=total;const n=tok(x,put);put(-1);docs++;chars+=x.length}
for(const a of process.argv.slice(3)){
  const at=a.indexOf(':'),kind=a.slice(0,at),f=a.slice(at+1)
  const rl=readline.createInterface({input:fs.createReadStream(f,{highWaterMark:1<<22}),crlfDelay:Infinity})
  let some=[]
  for await(const l of rl){
    if(!l)continue
    if(kind==='doc'){const d=JSON.parse(l);doc(d.t?d.t+'\n'+d.x:d.x)}
    else if(kind==='kr'){const e=JSON.parse(l);doc(e.s.map(s=>e.w+' '+s.d+' '+s.ex.map(x=>x[1]).join(' ')).join('\n'))}
    else if(kind==='op'){const e=JSON.parse(l);doc(e.w.replace(/[-^ㆍ]/g,'')+' '+e.d.replace(/<[^>]+>/g,'')+' '+e.ex.map(x=>x.replace(/[{}]/g,'')).join(' '))}
    else if(kind==='line'&&l.length>14)doc(l)
  }
  console.log(f,docs,'편',(chars/1e6).toFixed(0)+'M글자',(total/1e6).toFixed(0)+'M낱말',((Date.now()-t0)/1000).toFixed(0)+'초')
}
flush();fs.closeSync(fd)
