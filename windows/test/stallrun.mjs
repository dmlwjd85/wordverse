import {spawnSync} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const exe=createRequire(import.meta.url)('electron'),out=path.resolve('out'),data=path.resolve('data');fs.mkdirSync(out,{recursive:true});fs.mkdirSync(data,{recursive:true});fs.writeFileSync(path.join(data,'settings.json'),'{"met":true,"boot":false}');
console.log(exe,fs.existsSync(exe));
const r=spawnSync(exe,[...(process.env.BICHUM_WAY==='gc'?['--js-flags=--expose-gc']:[]),'--force-device-scale-factor=1.5','.'],{encoding:'utf8',timeout:900000,maxBuffer:2**28,env:{...process.env,BICHUM_DATA:data,BICHUM_OUT:out,BICHUM_TEST:pathToFileURL(path.resolve('test/fresh.mjs')).href}});
fs.writeFileSync(path.join(out,'log.txt'),r.stdout+'\n'+r.stderr);console.log('끝',r.status,r.signal,String(r.error||''));
for(const l of (r.stdout+'\n'+r.stderr).split('\n'))if(/^PASS|^FAIL|^멈춤|garbage/.test(l)||/garbage/.test(l))console.log(l.slice(0,300));
const all=r.stdout.split('\n'),at=all.findIndex(l=>l.startsWith('PASS 끄면 하나도'));if(at>0)for(const l of all.slice(at-70,at+140))if(/받음|eye-on|eye-read|why|read|^PASS/.test(l))console.log('   '+l.slice(0,210));
console.log(r.stderr.slice(-600));
