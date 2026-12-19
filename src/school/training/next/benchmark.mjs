import {createServer} from 'vite'
import fs from 'node:fs'
import path from 'node:path'
const [, ,dir,base,mode]=process.argv
const server=await createServer({server:{middlewareMode:true,hmr:false},configFile:false,appType:'custom',optimizeDeps:{noDiscovery:true}})
try {
  const {terms}=await server.ssrLoadModule('/src/school/index.ts')
  const {startFeed}=await server.ssrLoadModule('/src/malbitFeed.ts')
  await startFeed(false)
  if(mode==='export') {
    ;(await server.ssrLoadModule('/src/school/v2.ts')).enableV2()
    fs.writeFileSync(path.join(dir,'terms.json'),JSON.stringify(terms))
  } else {
    const {recommend,terms}=await server.ssrLoadModule('/src/school/recommend.ts')
    const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
    function check(set) {
      const stats={words:new Set(set.map(x=>x[1])).size,total:set.length, missingCandidate:0,miss:0,unanswered:0,strong:0,strongCorrect:0,provisional:0,provisionalCorrect:0,first:0,firstCorrect:0}
      for (const [s,w,h] of set){
        if(!terms[w]?.[1].some(v=>v[0]===h))stats.missingCandidate++
        const hit=recommend(s).find(t=>t.start===s.indexOf(w)&&t.word===w)
        if(!hit){stats.miss++;continue}
        if(!hit.origin){stats.unanswered++;continue}
        const label=hit.provisional?'provisional':'strong'
        stats[label]++;stats.first++
        if(hit.origin===h){stats[label+'Correct']++;stats.firstCorrect++}
      }
      for(const label of ['first','strong','provisional']){
        stats[label+'Coverage']=stats[label]/stats.total
        stats[label+'Precision']=stats[label]?stats[label+'Correct']/stats[label]:null
      }
      stats.targetMet=stats.strongPrecision>=.99 && stats.strongCoverage>=.90
      stats.firstTargetMet=stats.firstPrecision>=.99 && stats.firstCoverage>=.90
      return stats
    }
    const result={previous:check(read(path.join(base,'check.json')).filter(([,w])=>terms[w][1].length>1))}
    if(mode!=='dev')result.fresh=check(read(path.join(dir,'fresh21.json')))
    console.log(result)
    fs.writeFileSync(path.join(dir,mode==='dev'?'previous.json':'scores.json'),JSON.stringify(result,null,2))
    if(mode==='gate' && Object.values(result).some(r=>!r.targetMet||!r.firstTargetMet)) process.exitCode=1
  }
} finally {await server.close()}
