import {build} from 'vite'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const result=await build({
  configFile:false,publicDir:false,logLevel:'error',
  resolve:{alias:[{find:/^\.\.\/malbitFeed$/, replacement:resolve('chrome/bundled.ts')}]},
  build:{target:'chrome100',lib:{entry:'core.ts',formats:['iife'],name:'LensFilterCore'},write:false,minify:true}
})
const out=[result].flat().flatMap(r=>r.output)
if(out.length!==1||out[0].type!=='chunk'||out[0].imports.length)throw Error('Standalone module required')
const code=out[0].code
if(/\bfetch\(|chatgpt\.site|\beval\(|new Function\(|\blocalStorage\b/.test(code))throw Error('External capability in offline engine')
await mkdir('../app/src/main/assets/game',{recursive:true})
const adapter=await readFile('adapter.js','utf8')
const prefix=';/* BICHUM_LENS_FILTER_252 */\n(function(){\n"use strict";\nif(typeof BichumReader==="undefined"||BichumReader.filter252)return;\n'
const resultJS=prefix+code+'\n'+adapter+'\ninstallFilter252(BichumReader, LensFilterCore, typeof D!=="undefined"?D.symbols:null);\n})();\n'
await writeFile('../app/src/main/assets/game/lens-filter-252.js',resultJS)
console.log('offline patch',Buffer.byteLength(resultJS))
