const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const game=path.resolve(__dirname,'../app/src/main/assets/game');
const read=f=>fs.readFileSync(path.join(game,f),'utf8');
for (const f of ['seed.js','grades.js','reader.js','lens-filter-252.js','speech/index.js']) vm.runInThisContext(read(f),{filename:f});
assert.equal(D.list.length,12245);
assert.equal(Object.keys(D.symbols).length,3574);
const audio=new Set();
for (const [n,at,len] of Object.values(speechIndex)) {
  assert(Number.isInteger(n) && at>=0 && len>0);
  assert(fs.statSync(path.join(game,'speech',n+'.mp3')).size>0);
  audio.add(n);
}
const frame=word=>({width:900,height:600,radius:220,lines:[[[word,400,260,500,340]]]});
assert.equal(BichumReader.scan(frame('인구'),()=>true).id,'인구:人口');
assert.equal(BichumReader.scan(frame('평야'),()=>true).id,'평야:平野');
assert.equal(BichumReader.scan(frame('나의'),()=>true),null);
assert(!BichumReader.scan(frame('인구'),()=>false));
for(const file of ['prism.html','rhythm.html','shell.js','device.js','lens.css']) {
  assert(!/CatchHunterUpdates|updateBadge|updateSettings|updatePane|catchInstallRequested|\.apk\b|출처 허용/i.test(read(file)),file);
}
for(const f of ['prism.html','rhythm.html']){
  for(const m of read(f).matchAll(/(?:href|src)="([^"#?]+)(?:[?#][^"]*)?"/g)){
    assert(fs.existsSync(path.join(game,m[1])),m[1]);
  }
}
console.log({words:D.list.length,stars:Object.keys(D.symbols).length,voiceKeys:Object.keys(speechIndex).length,audioPacks:audio.size});
