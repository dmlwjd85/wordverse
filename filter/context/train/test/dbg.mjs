// 한 줄의 판단 근거: node dbg.mjs "글 전체" 낱말 …
import fs from 'node:fs'
import {loadBichum} from '/home/claude/eval/work/lib_engine.mjs'
import {createReader} from '/home/claude/ctx/reader.js'
const B=loadBichum(),d=JSON.parse(fs.readFileSync('/home/claude/ctx/data.json','utf8'))
const lookup=w=>{const h=B.analyze(w,false,{levels:[],article:true,lesson:true,school:true}).find(h=>h.start===0&&h.word===w);return h&&h.origin?{origin:h.origin,gloss:h.gloss}:null}
const R=createReader(d,{part:B.part,senses:w=>B.choicesFor(w),lookup,debug:m=>console.log('   ',m)})
for(const text of process.argv.slice(2)){
  const ls=text.split('|'),all=ls.join('\n'),v=R.view([[all,1]],true),lv=B.profile(all)
  v.agree=null;const quiet=R.debugOff
  v.agree=R.agree(ls.map(l=>R.read(l,B.analyze(l,false,{levels:[B.profile(l),lv],article:true,lesson:true,school:true}),v)));console.log('======== 두 번째')
  for(const l of ls){console.log('▶',l);const o=B.analyze(l,false,{levels:[B.profile(l),lv],article:true,lesson:true,school:true});const h=R.read(l,o,v)
  console.log('  ',h.map(x=>x.word+x.origin+(x.p??1).toFixed(2)+(x.provisional?'~':'')).join(' '))}
}
