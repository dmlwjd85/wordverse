// 이 프로그램이 쓰지 않는 큰 파일(WebGPU 셰이더 번역기)을 뺀다
const fs=require('node:fs'),path=require('node:path')
exports.default=async c=>{for(const f of ['dxcompiler.dll','dxil.dll'])fs.rmSync(path.join(c.appOutDir,f),{force:true})}
