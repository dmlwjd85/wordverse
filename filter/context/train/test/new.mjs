import fs from 'node:fs'
import {load,grade,blank,show} from './sheet.mjs'
import {loadBichum} from '/home/claude/eval/work/lib_engine.mjs'
import {createReader} from '/home/claude/ctx/reader.js'
const B=loadBichum(process.env.ENGINE?[process.env.ENGINE]:undefined),d=JSON.parse(fs.readFileSync('/home/claude/ctx/data.json','utf8'))
if(process.env.VOTE==='0')d.vote={}
const lookup=w=>{const h=B.analyze(w,false,{levels:[],article:true,lesson:true,school:true}).find(h=>h.start===0&&h.word===w);return h&&h.origin?{origin:h.origin,gloss:h.gloss}:null}
const R=createReader(d,{part:B.part,senses:w=>B.choicesFor(w),lookup})
const P=load(process.env.SHEET||undefined),S=blank(),log=[]
let t0=performance.now()
for(const p of P){
  const all=p.lines.map(l=>l.text).join('\n'),lv=B.profile(all)
  const olds=p.lines.map(l=>B.analyze(l.text,false,{levels:[B.profile(l.text),lv],article:true,lesson:true,school:true}))
  const v=R.view([[all,1]],true)
  let hs=p.lines.map((l,i)=>R.read(l.text,olds[i],v))
  v.agree=R.agree(hs);hs=p.lines.map((l,i)=>R.read(l.text,olds[i],v))
  p.lines.forEach((l,i)=>grade(l,hs[i],B.part,S,(t,g,li,pt)=>{const h=hs[i].find(h=>h.start<=g.a&&h.end>g.a);log.push(`${t}\t${g.w}\t${g.h||'-'}\t${pt.slice(g.a,g.a+g.w.length).map(c=>c||'·').join('')}\t${h?h.word+' '+h.p?.toFixed(2)+' '+h.basis:''}\t${li.text.slice(Math.max(0,g.a-14),g.a)}⟦${g.w}⟧${li.text.slice(g.a+g.w.length,g.a+g.w.length+12)}`)}))
}
show('새 엔진',S);console.log('시간',(performance.now()-t0).toFixed(0),'ms')
if(process.argv[2])console.log(log.join('\n'))
