import {prepareRanker} from '../../ranker.ts'
import fs from 'node:fs'
const read=f=>JSON.parse(fs.readFileSync(f+'.json','utf8'))
const out=fs.createWriteStream('train21.csv')
for(let fold=0;fold<7;fold++) {
 const model=prepareRanker(read('rank'+fold))
 let num=0
 const counts=new Map()
 for (const [,w,h] of read('query'+fold))counts.set(w+h,1+(counts.get(w+h)||0))
 for(const [s,w,h] of read('query'+fold)){
  const [l,r]=s.split(w)
  const rows=model.features(w,l.slice(-34),r.slice(0,34))
  for(const {origin,values} of rows)out.write([fold,num,Number(h===origin),counts.get(w+h),...values.map(x=>+x.toFixed(6))].join(',')+'\n')
  num++
 }
 console.log(fold,num)
}
out.end()
