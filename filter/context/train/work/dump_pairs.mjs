import fs from 'node:fs'
;(0,eval)(fs.readFileSync('/home/claude/bichum-filter/engine.js','utf8')+';globalThis.Bichum=Bichum')
const B=globalThis.Bichum,out={}
let n=0
for(let c=0xac00;c<=0xd7a3;c++){const s=String.fromCharCode(c);const r=B.readings(s);if(r&&r.length){out[s]=r.map(v=>[v.key.slice(1),v.meaning,v.color,v.grade]);n+=r.length}}
fs.writeFileSync('pairs.json',JSON.stringify(out));console.log(Object.keys(out).length,n)
console.log(JSON.stringify(B.readings('수')).slice(0,1500))
