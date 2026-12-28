import fs from 'node:fs'
import {engine,lite,bundle,wrap} from '../pack.mjs'
const out=process.argv[2]
const json=fs.readFileSync(new URL('../data.json',import.meta.url),'utf8'),d=JSON.parse(json),pairs=d.pairs;delete d.pairs
const src=fs.readFileSync(process.argv[3]||'/home/claude/eval/engine_171.js','utf8')
const e=engine(src,pairs)
fs.writeFileSync(out+'engine.js',e)
fs.writeFileSync(out+'engine-lite.js',lite(e))
fs.writeFileSync(out+'context.js',bundle(new URL('../',import.meta.url)))
fs.writeFileSync(out+'context-data.js',wrap(JSON.stringify(d)))
for(const f of ['engine.js','engine-lite.js','context.js','context-data.js'])console.log(f,(fs.statSync(out+f).size/1e6).toFixed(2)+'MB')
