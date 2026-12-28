// 앞 판과 새 판이 달리 칠한 곳을 일반 글에서 모아 본다
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {loadBichum} from '/home/claude/eval/work/lib_engine.mjs'
const [,,which]=process.argv
const B=loadBichum()
const {connect}=await import(which==='old'?'/tmp/oldctx/glue.js':'/home/claude/ctx/glue.js')
connect(B,JSON.parse(fs.readFileSync(which==='old'?'/tmp/oldctx/data.json':'/home/claude/ctx/data.json','utf8')))
const docs=fs.readFileSync('/tmp/sample_docs.jsonl','utf8').trim().split('\n').map(l=>JSON.parse(l)),ctx={levels:[],article:true,lesson:true,school:true}
const out=[]
docs.forEach((t,i)=>{const h=B.page([{text:t,group:0,context:ctx}],{lesson:true})[0];out.push(h.filter(v=>v.origin).map(v=>[v.start,v.word,v.origin]))})
fs.writeFileSync('/tmp/hits_'+which+'.json',JSON.stringify(out));console.log(which,out.reduce((n,v)=>n+v.length,0))
