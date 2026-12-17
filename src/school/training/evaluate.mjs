// From the repository root: node src/school/training/evaluate.mjs <private-corpus-dir> [check]
import {createServer} from 'vite'
import fs from 'node:fs'
import path from 'node:path'
if (!process.argv[2]) throw Error('Provide a separate directory for source files')
const dir=path.resolve(process.argv[2])
const server=await createServer({server:{middlewareMode:true,hmr:false},configFile:false,appType:'custom',optimizeDeps:{noDiscovery:true}})
try {
  const {analyze,terms}=await server.ssrLoadModule('/src/school/index.ts')
  const {startFeed}=await server.ssrLoadModule('/src/malbitFeed.ts')
  await startFeed(false)
  const origins=Object.fromEntries(Object.entries(terms).map(([word,[,items]])=>[word,items.map(([h])=>h)]))
  const write=(name,data)=>fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(data))
  if (process.argv[3]!=='check') {
    write('origins',origins)
    const data=fs.existsSync('src/malbitInitial.json')?'src/malbitInitial.json':'src/data/malbitApproved.json'
    write('approved',JSON.parse(fs.readFileSync(data)))
  } else {
    const checks=JSON.parse(fs.readFileSync(path.join(dir,'check.json')))
    function score() {
      return checks.map(([s,w,h])=>{
        const hit=analyze(s).find(t=>t.start===s.indexOf(w)&&t.word===w)
        return !hit?'miss':!hit.origin?'hold':hit.origin===h?'ok':'bad'
      })
    }
    const base=score()
    const {enableV2}=await server.ssrLoadModule('/src/school/v2.ts')
    enableV2()
    const updated=score()
    const result={}
    for (const [tag,group] of [['all',()=>true],['multiple',w=>terms[w][1].length>1]]) {
      result[tag]={}
      for(const [label,rows] of [['base',base],['beta',updated]]){
        const counts={ok:0,bad:0,hold:0,miss:0}
        rows.forEach((r,i)=>{ if(group(checks[i][1])) counts[r]++ })
        result[tag][label]=counts
      }
    }
    console.log(JSON.stringify(result))
    write('metrics',result)
  }
} finally { await server.close() }
