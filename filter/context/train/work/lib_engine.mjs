import fs from 'node:fs'
export function loadBichum(files=['/home/claude/bichum-filter/engine.js']){
  for(const f of files)(0,eval)(fs.readFileSync(f,'utf8')+(f.endsWith('engine.js')?';globalThis.Bichum=Bichum':''))
  return globalThis.Bichum
}
export const kr=()=>fs.readFileSync('/home/claude/eval/work/kr.jsonl','utf8').trim().split('\n').map(l=>JSON.parse(l))
