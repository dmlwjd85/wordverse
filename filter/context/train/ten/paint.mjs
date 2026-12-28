// 엔진 하나로 글을 칠해 적어 둔다: node paint.mjs 폴더 나올파일 글수 [건너뛸 글] [원본]
import fs from 'node:fs';import readline from 'node:readline'
import {openWords} from '/home/claude/win/app/brain.js'
const [,,dir,out,N='1500',skip='0',src='/home/claude/eval/big/docs_fw2.jsonl']=process.argv
const E=openWords(f=>fs.readFileSync(dir+'/'+f,'utf8')),o=fs.createWriteStream(out);let n=0,k=0,t=0,c=0
for await(const l of readline.createInterface({input:fs.createReadStream(src)})){
  if(k++<+skip)continue
  if(n++>=+N)break
  const x=JSON.parse(l).x.slice(0,2500),lv={levels:[E.profile(x.slice(0,2000))],article:true,lesson:false,school:false},t0=performance.now()
  const hs=E.page([{text:x,group:0,context:lv}],{lesson:false})[0];t+=performance.now()-t0;c+=x.length
  const p=[];for(const h of hs)h.at.forEach((q,i)=>{if(h.origin?.[i]&&h.origin[i]!=='·')p.push(q+':'+h.origin[i])})
  o.write(JSON.stringify([k-1,p.join(' ')])+'\n')
}
o.end();console.log(dir,'글',n-1,'글자',c,'천 글자에',(t/c*1000).toFixed(2),'ms')
