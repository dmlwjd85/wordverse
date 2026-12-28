// 엔진이 모르는 한자어 가운데 실제 글에 자주 나오는 것을 찾는다. 사전은 우리말샘(표준국어대사전 포함)
//   node vocab.mjs 몇째 나눔    글의 일부만 센다
import fs from 'node:fs';import readline from 'node:readline'
import {openWords} from '/home/claude/win/app/brain.js'
import {tails} from '/home/claude/eval/work/rt.mjs'
const part=+process.argv[2],of=+process.argv[3],B=openWords(f=>fs.readFileSync('/home/claude/bichum-filter/'+f,'utf8'))
const HJ=/[\u3400-\u9fff\uf900-\ufaff]/,D=new Map(),native=new Set()
{const rl=readline.createInterface({input:fs.createReadStream('/home/claude/eval/work/op.jsonl')})
for await(const l of rl){
  const e=JSON.parse(l),w=e.w.replace(/[-^ㆍ]/g,'');if(!/^[가-힣]{2,8}$/.test(w))continue
  if(!HJ.test(e.o.map(o=>o[0]).join(''))){native.add(w);continue}
  if(e.p&&!/명사|부사|관형사|수사|어근|대명사|품사 없음/.test(e.p))continue
  D.set(w,(D.get(w)||0)+1)
}}
let known=0;const K=new Set();for(const w of [...D.keys()])if(B.word(w)){K.add(w);D.delete(w);known++}
console.log('사전의 한자어',D.size+known,'엔진이 아는 말',known,'모르는 말',D.size)
const isK=w=>K.has(w),own=s=>Buffer.from(s,'utf16le').toString('utf16le');
const cnt=new Map(),ctx=new Map(),runs=/[가-힣]+/gu;let n=0,c=0
const rl=readline.createInterface({input:fs.createReadStream('/home/claude/eval/big/docs_fw'+(part%2?4:3)+'.jsonl',{highWaterMark:1<<22})})
let i=0
for await(const l of rl){
  if((i++)%of!==(part>>1))continue
  const x=JSON.parse(l).x;n++;c+=x.length;const inDoc=new Set()
  runs.lastIndex=0;let m
  while((m=runs.exec(x))){
    const s=m[0],top=Math.min(8,s.length)
    for(let k=top;k>1;k--){
      const w=s.slice(0,k);if(k<s.length&&!tails.has(s.slice(k)))continue
      if(isK(w)||native.has(w)&&!D.has(w))break
      if(!D.has(w))continue
      if(inDoc.has(w))break
      inDoc.add(w);const key=cnt.has(w)?w:own(w),q=(cnt.get(w)||0)+1;cnt.set(key,q)
      let b=ctx.get(w);if(!b)ctx.set(own(w),b=[]);const near=()=>[own(x.slice(Math.max(0,m.index-45),m.index).replace(/\s/g,' ')),own(s),own(x.slice(m.index+s.length,m.index+s.length+45).replace(/\s/g,' '))]
      if(b.length<24)b.push(near());else{const j=Math.floor(Math.random()*q);if(j<24)b[j]=near()}
      break
    }
  }
}
const list=[...cnt].filter(([,q])=>q>=3).sort((a,b)=>b[1]-a[1])
fs.writeFileSync('vocab_'+part+'.json',JSON.stringify(list.map(([w,q])=>[w,q,native.has(w)?1:0,ctx.get(w)])))
console.log('글',n,(c/1e6).toFixed(0)+'M글자','3번 넘게 나온 말',list.length,list.slice(0,60).map(v=>v[0]+v[1]).join(' '))
