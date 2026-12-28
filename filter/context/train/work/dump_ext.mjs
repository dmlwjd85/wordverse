import fs from 'node:fs'
;(0,eval)(fs.readFileSync('/home/claude/bichum-filter/engine.js','utf8')+';globalThis.Bichum=Bichum')
const B=globalThis.Bichum
const t=JSON.parse(fs.readFileSync('terms252.json'))
console.log(Object.keys(B), B.choicesFor.length)
let n=0,missing=0,diff=0;const out={}
for(const w of Object.keys(t)){let c;try{c=B.choicesFor(w)}catch{c=null}
 if(!c||!c.length){missing++;continue}
 n++;out[w]=c.map(v=>Array.isArray(v)?v:[v.origin,v.topics,v.gloss])
 const a=new Set(out[w].map(v=>v[0])),b=new Set(t[w].map(v=>v[0]))
 if([...b].some(x=>!a.has(x)))diff++}
fs.writeFileSync('terms_ext.json',JSON.stringify(out));console.log('ext',n,'missing',missing,'252에만 있는 뜻',diff)
console.log(JSON.stringify(B.choicesFor('경기')).slice(0,500))
