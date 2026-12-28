import {load,grade,blank,show} from './sheet.mjs'
import {loadBichum} from '/home/claude/eval/work/lib_engine.mjs'
const B=loadBichum(process.argv[3]),P=load(process.env.SHEET||undefined),S=blank(),log=[]
for(const p of P){const all=p.lines.map(l=>l.text).join('\n'),lv=B.profile(all)
  for(const l of p.lines){const hits=B.analyze(l.text,false,{levels:[B.profile(l.text),lv],article:true,lesson:true,school:true})
    grade(l,hits,B.part,S,(t,g,li,pt)=>log.push(`${t}\t${g.w}\t${g.h||'-'}\t${pt.slice(g.a,g.a+g.w.length).map(c=>c||'·').join('')}\t${li.text.slice(Math.max(0,g.a-14),g.a)}⟦${g.w}⟧${li.text.slice(g.a+g.w.length,g.a+g.w.length+12)}`))}}
show('지금 엔진(1.7.2)',S)
if(process.argv[2])console.log(log.join('\n'))
