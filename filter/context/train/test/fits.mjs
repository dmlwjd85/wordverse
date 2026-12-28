// 1단계(그 낱말이 맞는지) 점수 보기: node fits.mjs 낱말 "글" …
import fs from 'node:fs'
import {createReader,unpack} from '/home/claude/ctx/reader.js'
const d=JSON.parse(fs.readFileSync('/home/claude/ctx/data.json','utf8'))
const R=createReader(d,{part:()=>1})
const {w:W}=unpack(d)
const [,,word,...texts]=process.argv
for(const x of texts){
  const a=x.indexOf(word),tail=x.slice(a+word.length).match(/^[가-힣]*/)[0],T=R.tokens(x),D=R.V.docVector([[T,1]]),f=R.V.features(x,T,a,a+word.length,tail,D)
  const r=d.right[word];if(!r){console.log('없음');continue}
  const [at,k,n,scale,...b]=r[0];let s=0;for(let i=0;i<n;i++)s+=f[i]*W[at+i];s=s*scale+b[0]
  const e=(r[2][tail]??r[1])/10
  console.log(word+'+'+tail,'문맥',s.toFixed(2),'꼬리',e,'→',(1/(1+Math.exp(-s-e))).toFixed(3),x)
}
