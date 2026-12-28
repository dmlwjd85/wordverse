import fs from 'node:fs'
import {openWords} from '/home/claude/win/app/brain.js'
const [,,dir,s]=process.argv
const src=fs.readFileSync(dir+'/context.js','utf8').replace("const R=createReader(data,{part:B.part,senses:rows,lookup})","const R=createReader(data,{part:B.part,senses:rows,lookup,debug:t=>console.log('  ·',t)})")
const B=openWords(f=>f==='context.js'?src:fs.readFileSync(dir+'/'+f,'utf8'))
const lv=B.profile(s);for(const h of B.page([{text:s,group:0,context:{levels:[lv,lv],article:true,lesson:true,school:true}}],{lesson:true})[0])console.log(h.word,h.origin,h.basis,h.p?.toFixed(2),h.start)
