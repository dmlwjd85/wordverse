// 화면이 가만히 있을 때 쓸데없이 다시 읽거나 화면을 다시 여는지, 얼마나 힘을 쓰는지 잰다.
//   BICHUM_OUT=폴더 BICHUM_SECONDS=재는 시간
import fs from 'node:fs';
import path from 'node:path';
const wait=ms=>new Promise(r=>setTimeout(r,ms)),out=process.env.BICHUM_OUT,span=+process.env.BICHUM_SECONDS||20;
export default async t=>{
  fs.mkdirSync(out,{recursive:true});
  let count={};t.ipcMain.on('say',(e,name)=>{count[name]=(count[name]||0)+1});
  t.openPanel();await wait(14000);
  t.app.getAppMetrics();count={};const cores=(await import('node:os')).cpus().length;await wait(span*1000);
  // percentCPUUsage는 앞서 부른 뒤로 쓴 양을 모든 코어에 나눈 값이다. 한 코어를 기준으로 되돌린다.
  const use=t.app.getAppMetrics().map(m=>[m.name||m.type,+(m.cpu.percentCPUUsage*(process.platform==='win32'?cores:1)).toFixed(1)]),total=+use.reduce((n,v)=>n+v[1],0).toFixed(1);
  const pick=n=>count[n]||0,result={reads:pick('eye-read'),proofs:pick('eye-proof'),stale:pick('eye-stale'),lost:pick('eye-lost'),total,use:Object.fromEntries(use.filter(v=>v[1]>.2)),cores};
  console.log('쉬는 동안 '+JSON.stringify(result));fs.writeFileSync(path.join(out,'쉬는 동안.json'),JSON.stringify(result));t.app.exit(0);
};
