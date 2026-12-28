// lens-filter-252.js 안의 LensFilterCore를 꺼내 낱말표를 저장
import fs from 'node:fs'
const src=fs.readFileSync('/home/claude/catchhunter/app/src/main/assets/game/lens-filter-252.js','utf8')
const a=src.indexOf('var LensFilterCore'),b=src.indexOf('// CatchHunter 0.5.8')
const code=src.slice(a,b)+';globalThis.LensFilterCore=LensFilterCore'
;(0,eval)(code)
const {terms,part,recommend}=globalThis.LensFilterCore
const out={}
let n=0,multi=0
for(const w of Object.keys(terms)){n++;const s=terms[w][1];if(s.length>1)multi++;out[w]=s.map(([h,t,g])=>[h,t,g])}
fs.writeFileSync('terms252.json',JSON.stringify(out))
console.log('252',n,multi)
