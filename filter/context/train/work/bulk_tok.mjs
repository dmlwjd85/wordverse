// 글 묶음을 줄기 번호로 바꿔 저장 (임베딩 학습용)
import fs from 'node:fs'
import readline from 'node:readline'
import {tokenizer} from '/home/claude/ctx/tokens.js'
const W='/home/claude/eval/work/'
const rows=JSON.parse(fs.readFileSync(W+'tok_table.json')),tl=JSON.parse(fs.readFileSync(W+'tails.json')).slice(0,2500)
const ids=new Map(),names=[],table=new Map(),verbs=new Set()
for(const [s,[st]] of rows){let i=ids.get(st);if(i===undefined){i=names.length;ids.set(st,i);names.push(st);if(st[0]==='~')verbs.add(i)}table.set(s,i)}
const tails=new Set(tl.map(t=>t[0]))
const tok=tokenizer(table,tails,verbs)
fs.writeFileSync(W+'stems.json',JSON.stringify(names))
if(process.argv[2]==='demo'){
  for(const t of ['원의 지름과 원주를 구하려고 합니다. □ 안에 알맞은 수를 써 넣으세요.','사회문화적으로 직사각형의넓이를 구했어요','고양이가 산을 넘어 갔다','조선 후기에 영조와 정조는 탕평책을 펼쳤다']){const o=[];tok(t,(i,a,b)=>o.push(names[i]+'['+t.slice(a,b)+']'));console.log(o.join(' '))}
  console.log(names.length,table.size,tails.size);process.exit()
}
const out=fs.createWriteStream(W+'w2v.txt',{highWaterMark:1<<22})
let n=0,c=0,t0=Date.now()
async function each(file,get){
  const rl=readline.createInterface({input:fs.createReadStream(W+file,{highWaterMark:1<<22}),crlfDelay:Infinity})
  for await(const l of rl){
    const text=get(JSON.parse(l));if(!text)continue
    let buf='';const k=tok(text,i=>{buf+=i+' '})
    if(k<3)continue
    n++;c+=k
    if(!out.write(buf.trimEnd()+'\n'))await new Promise(r=>out.once('drain',r))
  }
  console.log(file,n,c,(Date.now()-t0)/1000|0,'s')
}
await each('docs_misc.jsonl',d=>d.x)
await each('docs_wiki.jsonl',d=>d.t+'\n'+d.x)
// 사전 뜻풀이와 예문: 표제어마다 한 글
await each('kr.jsonl',e=>e.s.map(s=>e.w+' '+s.d+' '+s.ex.map(x=>x[1]).join(' ')).join('\n'))
await each('st.jsonl',e=>e.wt==='고유어'&&!e.s.some(s=>s.ex.length)?'':e.w.replace(/[-^ㆍ]/g,'')+' '+e.s.map(s=>s.d+' '+s.ex.filter(x=>!x[1]).map(x=>x[0].replace(/<[^>]+>/g,'')).join(' ')).join('\n'))
out.end();console.log('done',n,c)
