import fs from 'node:fs'
import {W,tok,V,Rows,F,DIM,lesk} from './rt.mjs'
import {TAILS,PREV,LAST,NEXT} from '/home/claude/ctx/context.js'
const R=new Rows('pos')
for(const l of fs.readFileSync(W+'posnat_lab.tsv','utf8').split('\n')){if(!l)continue
  const [w,h,t,a,...r]=l.split('\t'),s=r.join(' '),T=tok(s)
  V.features(s,T,+a,+a+w.length,t,V.docVector([[T,1]]),R.f);R.add([w,h,'p',-1,t,lesk(w,s,T,+a,+a+w.length)])}
R.end()
fs.writeFileSync(W+'layout.json',JSON.stringify({F,DIM,T:DIM*3,C:DIM*3+TAILS.length+5}));console.log(R.n,{F,C:DIM*3+TAILS.length+5})
