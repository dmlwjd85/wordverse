import { build } from 'vite'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
const out = new URL('../../../dist/engine/',import.meta.url)
const source = file => readFile(new URL(file,import.meta.url))
const bundle = await build({configFile:false,publicDir:false,logLevel:'error',build:{
  lib:{entry:'src/school/engine.ts',formats:['iife'],name:'Bichum'},write:false,minify:true
}})
const code = [bundle].flat().flatMap(b=>b.output).filter(f=>f.type==='chunk')
if (code.length!==1 || code[0].imports.length) throw Error('Expected a self-contained dictionary')
const template=(await source('template.html')).toString().replace('/*bundle*/',()=>code[0].code.replace(/<\/script/gi,'<\\/script'))
const page=template.replace('<!--links-->','<link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./192.png">')
const hash=createHash('sha256').update(page)
await mkdir(out,{recursive:true})
for (const file of ['manifest.webmanifest','192.png','512.png']) {
  const body=await source(file)
  hash.update(body)
  await writeFile(new URL(file,out),body)
}
await writeFile(new URL('index.html',out),page)
const worker=(await source('sw.js')).toString()
await writeFile(new URL('sw.js',out),worker.replace('__HASH__',hash.update(worker).digest('hex').slice(0,20)))
if (process.argv[2]) await writeFile(process.argv[2],template.replace('<html lang=', '<html data-portable lang='))
