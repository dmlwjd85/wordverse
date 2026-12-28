import fs from 'node:fs'
import {W,tok,V,Rows} from './rt.mjs'
const R=new Rows('st1');let last='',T,D
for(const l of fs.readFileSync(W+'stage1_lab.tsv','utf8').split('\n')){
  if(!l)continue
  const [w,t,at,n,lab,...rest]=l.split('\t'),s=rest.join('\t'),a=+at
  if(s!==last){T=tok(s);D=V.docVector([[T,1]]);last=s}
  V.features(s,T,a,a+w.length,t,D,R.f);R.add([w,lab,t,n])
}
R.end();console.log(R.n)
