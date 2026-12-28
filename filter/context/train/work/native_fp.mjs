// 순우리말 예문에서 지금 엔진이 한자어로 칠하는 말
import {loadBichum,kr} from './lib_engine.mjs'
const B=loadBichum(),H=/[\u3400-\u9fff]/
const ctx=t=>({levels:[B.profile(t)],article:true,lesson:true,school:true})
const by={}
let n=0,bad=0
for(const e of kr()){
  if(!e.w||e.u!=='단어'||H.test(e.h)||e.w.length<2)continue
  for(const s of e.s)for(const [t,x] of s.ex)for(const y of x.split(' / ')){
    if(!y.includes(e.w))continue
    n++
    const at=y.indexOf(e.w)
    for(const h of B.analyze(y,false,ctx(y))){
      if(h.origin&&h.start===at&&h.word===e.w){bad++;const k=e.w+' '+h.origin+(h.provisional?'~':'');(by[k]??=[0,y])[0]++}
    }
  }
}
console.log(n,bad,Object.keys(by).length)
for(const [k,v] of Object.entries(by).sort((a,b)=>b[1][0]-a[1][0]))console.log(k,v[0],v[1])
