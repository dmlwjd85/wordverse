import fs from 'node:fs'
const d=JSON.parse(fs.readFileSync('/home/claude/ctx/data.json','utf8'))
const st=new Set(d.strong.split(' ')),wk=new Set(d.weak.split(' ')),nat=new Set(d.native.split(' '))
const wt={};for(const [w,t,a,n] of JSON.parse(fs.readFileSync('/home/claude/eval/work/wt.json')))(wt[w]??=[]).push([t,a,n])
for(const w of process.argv.slice(2))console.log(w,'조각',st.has(w),'약함',wk.has(w),'순',nat.has(w),'LEX',JSON.stringify(d.lex[w]||0).slice(0,50),'막힘',(d.blockT[w]+'').slice(0,40),'R',JSON.stringify(d.right[w]?.slice(1)||0).slice(0,100),'표',JSON.stringify((wt[w]||[]).sort((a,b)=>b[2]-a[2]).slice(0,6)))
