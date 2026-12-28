import fs from 'node:fs';import readline from 'node:readline'
import {W,tok,V,Rows,lesk} from '/home/claude/eval/w10/rt.mjs'
const R=new Rows('nat');let g=0
for(const f of ['nat_ja','nat_zh','nat1_ja','nat1_zh','nat2_ja','nat2_zh'])for await(const l of readline.createInterface({input:fs.createReadStream('/home/claude/eval/par/'+f+'.jsonl')})){if(!l)continue
  const [w,h,p,t,s]=JSON.parse(l),T=tok(s);V.features(s,T,p,p+w.length,t,V.docVector([[T,1]]),R.f);R.add([w,'',f[3]==='2'?'m':'n',g++,t,lesk(w,s,T,p,p+w.length)])}
R.end();console.log(R.n)
