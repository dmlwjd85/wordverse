import fs from 'node:fs'
import {load,grade,blank,show} from './sheet.mjs'
import {loadBichum} from '/home/claude/eval/work/lib_engine.mjs'
import {connect} from '/home/claude/ctx/glue.js'
const B=loadBichum([process.env.ENGINE||'/home/claude/eval/engine_slim.js']),profile=B.profile
let t0=performance.now()
connect(B,JSON.parse(fs.readFileSync('/home/claude/ctx/data.json','utf8')))
console.log('준비',(performance.now()-t0).toFixed(0),'ms')
const P=load(process.env.SHEET||undefined),S=blank(),log=[];let ms=0
for(const p of P){
  const all=p.lines.map(l=>l.text).join('\n'),lv=profile(all)
  t0=performance.now()
  const hs=B.page(p.lines.map(l=>({text:l.text,group:0,context:{levels:[profile(l.text),lv],article:true,lesson:true,school:true}})),{lesson:true})
  ms+=performance.now()-t0
  p.lines.forEach((l,i)=>grade(l,hs[i],B.part,S,(t,g,li,pt)=>log.push(`${t}\t${g.w}\t${g.h||'-'}\t${pt.slice(g.a,g.a+g.w.length).map(c=>c||'·').join('')}\t${li.text.slice(Math.max(0,g.a-14),g.a)}⟦${g.w}⟧${li.text.slice(g.a+g.w.length,g.a+g.w.length+12)}`)))
}
show('이음 코드',S);console.log('한 쪽 평균',(ms/P.length).toFixed(1),'ms')
if(process.argv[2])console.log(log.join('\n'))
