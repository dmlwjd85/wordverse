import fs from 'node:fs'
import {loadBichum} from '/home/claude/eval/work/lib_engine.mjs'
import {createReader} from '/home/claude/ctx/reader.js'
import readline from 'node:readline'
const B=loadBichum(),d=JSON.parse(fs.readFileSync('/home/claude/ctx/data.json','utf8'))
const lookup=w=>{const h=B.analyze(w,false,{levels:[],article:true,lesson:true,school:true}).find(h=>h.start===0&&h.word===w);return h&&h.origin?{origin:h.origin,gloss:h.gloss}:null}
const R=createReader(d,{part:B.part,senses:w=>B.choicesFor(w),lookup})
const N=+process.argv[2]||12,skip=+process.argv[3]||997,file=process.argv[4]||'docs_misc.jsonl'
let i=0,n=0
const show=(t,h)=>{let o='',l=0;for(const x of h){if(x.start<l)continue;o+=t.slice(l,x.start)+'['+x.word+(x.origin||'')+(x.p&&x.p<.8?'?':'')+']';l=x.end}return o+t.slice(l)}
for await(const l of readline.createInterface({input:fs.createReadStream('/home/claude/eval/work/'+file)})){
  if((i++)%skip)continue
  const x=JSON.parse(l).x.slice(0,420);if(!/[가-힣]{3}/.test(x))continue
  const v=R.view([[x,1]],false),pf=B.profile(x),ls=x.split('\n').filter(Boolean)
  const olds=ls.map(t=>B.analyze(t,false,{levels:[B.profile(t),pf],article:true}))
  v.agree=R.agree(ls.map((t,k)=>R.read(t,olds[k],v)))
  ls.forEach((t,k)=>{const h=R.read(t,olds[k],v);const key=q=>q.word+q.origin+q.start,os=new Set(olds[k].filter(q=>q.origin).map(key)),ns=new Set(h.map(key));const more=h.filter(q=>!os.has(key(q))),less=olds[k].filter(q=>q.origin&&!ns.has(key(q)));if(more.length||less.length)console.log('· '+show(t,h.filter(q=>!os.has(key(q)))),less.length?'\n     뺀 것: '+less.map(q=>q.word+q.origin).join(' '):'')})
  if(++n>=N)break
}
