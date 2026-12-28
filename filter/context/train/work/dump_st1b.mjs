import fs from 'node:fs';import readline from 'node:readline'
import {W,tok,V,Rows} from './rt0.mjs'
const [,,inp,name]=process.argv
const R=new Rows(name);let last='',T,D
for await(const l of readline.createInterface({input:fs.createReadStream(inp,{highWaterMark:1<<22})})){
  if(!l)continue
  const [w,t,at,n,lab,...rest]=l.split('\t'),s=rest.join('\t'),a=+at
  if(s!==last){T=tok(s);D=V.docVector([[T,1]]);last=s}
  V.features(s,T,a,a+w.length,t,D,R.f);R.add([w,lab,t,n])
}
R.end();console.log(R.n)
