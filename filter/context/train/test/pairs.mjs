import fs from 'node:fs'
import {loadBichum} from '/home/claude/eval/work/lib_engine.mjs'
import {connect} from '/home/claude/ctx/glue.js'
const P=JSON.parse(fs.readFileSync('/home/claude/catchhunter/tools/lesson-pairs.json'))
const B=loadBichum([process.env.ENGINE||'/home/claude/eval/engine_171.js']),A=B.analyze,profile=B.profile
const basis={};let o=0,n=0,t=0;const bad=[]
const olds=P.flatMap(([w,s,h1,o1,h2,o2])=>[[h1,o1],[h2,o2]].map(([h,g])=>{const x=A(s,false,{levels:[profile(h),profile(h+' '+s)],article:true,lesson:true,school:true}).find(v=>v.word===w);basis[(x?.basis||'-')+(x?.origin===g?' 맞음':' 틀림')]=(basis[(x?.basis||'-')+(x?.origin===g?' 맞음':' 틀림')]||0)+1;return x?.origin===g}))
connect(B,JSON.parse(fs.readFileSync(process.env.DATA||'/home/claude/ctx/data.json','utf8')))
let i=0
for(const [w,s,h1,o1,h2,o2] of P)for(const [h,g] of [[h1,o1],[h2,o2]]){
  const ctx={levels:[profile(h),profile(h+' '+s)],article:true,lesson:true,school:true}
  const [,hits]=B.page([{text:h,group:0,context:ctx},{text:s,group:0,context:ctx}],{lesson:true}),x=hits.find(v=>v.word===w)
  t++;if(olds[i++])o++;if(x?.origin===g)n++;else bad.push(`${w} ${g}←${x?.origin||'-'}(${x?.p?.toFixed(2)}) [${h}]`)
}
console.log('제목으로 뜻 고르기',t,'지금 엔진',o,'새 엔진',n);console.log(bad.join('\n'));if(process.argv[2])console.log(basis)
