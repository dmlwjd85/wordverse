import fs from 'node:fs'
import {loadBichum} from '/home/claude/eval/work/lib_engine.mjs'
const B=loadBichum(),d=JSON.parse(fs.readFileSync('/home/claude/ctx/data.json','utf8'))
const inv=JSON.parse(fs.readFileSync('/home/claude/eval/work/inv.json','utf8'))
for(const w of process.argv.slice(2)){
  const c=B.choicesFor(w)
  console.log(w,'| 옛 사전',c.map(v=>v[0]).join('/')||'-','| 옛 분석',JSON.stringify(B.analyze(w+'을 보았다',false,{levels:[],article:true,lesson:true,school:true}).map(h=>h.word+':'+h.origin)),'| 목록',Object.entries(inv[w]||{}).map(([h,v])=>(h||'0')+v[3]+v[2]).join('/')||'-','| LEX',JSON.stringify(d.lex[w]||0).slice(0,60),'SENSE',d.sense[w]?d.sense[w][0].join('/')+' '+d.sense[w][2]:'-','R',d.right[w]?.[1],'막힘',d.blockT[w]??'-')
}
