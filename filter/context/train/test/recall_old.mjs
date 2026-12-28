import fs from 'node:fs'
(0,eval)(fs.readFileSync('/tmp/ext172/engine.js','utf8')+';globalThis.Bichum=Bichum')
const B=globalThis.Bichum,ctx={levels:[],article:true,lesson:true,school:true}
const rows=fs.readFileSync('recall.tsv','utf8').split('\n')
const E=fs.readFileSync('/home/claude/eval/work/kr.jsonl','utf8').trim().split('\n').map(l=>JSON.parse(l))
const src=fs.readFileSync('recall.mjs','utf8').split('for(const e of E){')[1].split('fs.writeFileSync')[0]
const H=/[\u3400-\u9fff\uf900-\ufaff]/,out=[],byLv={};let seen=0
const body=src.replace("B.page([{text:t,group:0,context:ctx}],{lesson:true})[0]","B.analyze(t,false,ctx)").replace(/const D=JSON[\s\S]*/,'')
new Function('E','B','H','ctx','out','byLv','seen','for(const e of E){'+body)(E,B,H,ctx,out,byLv,seen)
console.log(JSON.stringify(Object.fromEntries(Object.entries(byLv).map(([k,[n,a,b]])=>[k,[n,(a/n).toFixed(3),(b/n).toFixed(3)]]))))
