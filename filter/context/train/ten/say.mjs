// 문장을 넣어 어떻게 칠하는지 본다: node say.mjs 엔진폴더 '문장' '문장' …
import fs from 'node:fs'
import {openWords} from '/home/claude/win/app/brain.js'
const [,,dir,...S]=process.argv
const B=openWords(f=>fs.readFileSync(dir+'/'+f,'utf8'))
export const show=(x,hits)=>{const o=[...x].map(()=>'');for(const h of hits)h.at.forEach((k,i)=>{if(h.origin?.[i]&&h.origin[i]!=='·')o[k]=h.origin[i]+(h.provisional?'?':'')});return [...x].map((c,i)=>o[i]?c+'('+o[i]+')':c).join('')}
for(const s of S){const lv=B.profile(s);console.log(show(s,B.page([{text:s,group:0,context:{levels:[lv,lv],article:true,lesson:true,school:true}}],{lesson:true})[0]))}
