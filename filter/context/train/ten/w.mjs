import fs from 'node:fs'
import {openWords} from '/home/claude/win/app/brain.js'
const [,,dir,...W]=process.argv
const B=openWords(f=>fs.readFileSync(dir+'/'+f,'utf8'))
const L=W.length===1&&W[0].endsWith('.txt')?fs.readFileSync(W[0],'utf8').split(/\s+/).filter(Boolean):W
const o=[]
for(const w of L){const s=w+' ';let h=[];try{h=B.page([{text:s,group:0,context:{levels:[4,4],article:true,lesson:true,school:true}}],{lesson:true})[0]}catch{o.push(w+':오류');continue}
const q=[...s.trim()].map(()=>'·');for(const v of h)v.at.forEach((k,i)=>{if(v.origin?.[i])q[k]=v.origin[i]});o.push(w+':'+q.join(''))}
console.log(o.join(' '))
