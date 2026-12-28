// 옛 엔진 사전에 있는데 스스로는 찾지 않는 낱말
import fs from 'node:fs'
import {loadBichum} from '/home/claude/eval/work/lib_engine.mjs'
const B=loadBichum(),t=JSON.parse(fs.readFileSync('/home/claude/eval/work/terms252.json','utf8')),out={}
let n=0,m=0
for(const w in t){
  if(w.length<2)continue
  const j=(w.charCodeAt(w.length-1)-0xac00)%28?'을':'를'
  const h=B.analyze(w+j+' 보았다',false,{levels:[],article:true,lesson:true,school:true}).find(h=>h.start===0&&h.word===w)
  n++
  if(!h){out[w]=t[w];m++}
}
fs.writeFileSync('/home/claude/eval/work/refused.json',JSON.stringify(out));console.log(n,m,Object.keys(out).slice(0,300).join(' '))
