// Execute only against trusted original game assets from the app's own project.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const assert=require('node:assert/strict')
const root=process.argv[2]
if(!root)throw Error('node tools/bridge.cjs path/to/assets/game')
const run=f=>vm.runInThisContext(fs.readFileSync(f,'utf8'),{filename:path.basename(f),displayErrors:false})
for(const f of ['seed.js','reader.js','grades.js'])run(path.join(root,f))
const keysOf=reader=>{
 const ids=new Set(D.list.map(v=>v.w+':'+v.h))
 for(const {w,h} of reader.extraWords) if([...w].every((c,i)=>D.symbols[c+h[i]]?.[1]))ids.add(w+':'+h)
 return ids
}
const old={...BichumReader},base=keysOf(old)
const file=path.join(root,'lens-filter-252.js')
run(file)
const reader=BichumReader, keys=keysOf(reader)
const allow=id=>keys.has(id),before=id=>base.has(id)
const frame=(line,heading)=>({width:1800,height:800,radius:300,lines:heading?[[[heading,400,68,1300,126]],line]:[line]})
const line=(word,c=word.length/2)=>[[word,900-c*44,370,900+(word.length-c)*44,430]]
const total=[0,0,0],result=(f,id,group)=>{
 const got=reader.scan(f,allow)?.id,was=old.scan(f,before)?.id
 total[0]++; total[1]+=+(was===id);total[2]+=+(got===id)
 if(got!==id)console.log(group,id,'<',was,'>',got,'registered',keys.has(id))
 return got
}
const pairs=require('./lesson-pairs.json')
for(const [word,sent,h1,o1,h2,o2] of pairs)for(const [title,origin] of [[h1,o1],[h2,o2]]){
 const i=sent.indexOf(word)
 assert.ok(i>=0)
 result(frame(line(sent,i+word.length/2),title),word+':'+origin,'context')
}
console.log('paired context [cases, baseline, patched]',total.join(' '))
assert.equal(total[0],total[2])
total.fill(0)
for(const [s,id] of [
 ['유의점','유의점:留意點'],['중고등학교','중고등학교:中高等學校'],['탄소중립','탄소중립:炭素中立'],['인구수로','인구수:人口數'],['인구밀도','인구밀도:人口密度'],['면적(1 km²)','면적:面積'],['평야','평야:平野'],
 ['자연환경','자연환경:自然環境'],['증시','증시:證市'],['기준금리','기준금리:基準金利'],['증권','증권:證券'],
 ['편리한','편리:便利'],['일정한','일정:一定'],['수상 스키','수상:水上'],['수상했어요','수상:受賞'],
 ['유리한','유리:有利'],['유리할수록','유리:有利'],['유리하게','유리:有利'],['유리된','유리:遊離'],
 ['유리 한 장','유리:琉璃'],['유리로 만든','유리:琉璃'],['유리(遊離)한','유리:遊離']
])result(frame(line(s,id.split(':')[0].length/2)),id,'word')
console.log('word [cases, baseline, patched]',total.join(' '))
assert.equal(total[0],total[2])
const scene=frame([['자연환경이',568,370,798,430],['유리한',850,370,1000,430],['지역에',1025,370,1175,430],['모여',1200,370,1300,430],['살았다.',1325,370,1500,430]])
const shot=reader.scan(scene,()=>false,true),live=reader.scan(scene,allow)
const gloss=reader.explain(shot.text).find(v=>v.word==='유리')
console.log('test scene',old.scan(scene,before)?.id,'=>',live?.id,live?.rect,shot.text,gloss)
assert.equal(shot.text,'자연환경이 유리한 지역에 모여 살았다.')
assert.equal(live?.id,'유리:有利')
assert.equal(gloss.parts[1].meaning,'이로울')
assert.match(gloss.meaning,/이롭/)
assert.deepEqual(shot.marks.filter(m=>m.i>=6&&m.i<9).map(m=>m.i),[6,7])
assert.equal(live.rect.x0,850)
assert.equal(live.rect.x1,950)
for(const h of ['창문과 조각으로 유리 공예를 해요','현실과의 유리와 분리','인구와 지역'])assert.equal(reader.scan(frame(scene.lines[0],h),allow)?.id,'유리:有利')
assert.equal(reader.scan(scene,()=>false),null)
assert.equal(reader.scan(scene,k=>k==='유리:琉璃'),null)
for (const text of ['유리 한 지역','유리한지역','유리하고 기후가 좋다','유리했을까','유리한가요']){
  const f=frame([['자연환경이',568,370,798,430],...line(text,1)])
  assert.equal(reader.scan(f,allow)?.id,'유리:有利',text)
}
for (const text of ['유리 한 조각','유리 한 장','유리로 만든 잔']){
  const f=frame(line(text,1))
  assert.equal(reader.scan(f,allow)?.id,'유리:琉璃',text)
}
assert.equal(reader.scan(frame(line('나의')),allow),null)
assert.equal(reader.scan(frame(line('할 수 있어요',3)),allow),null)
assert.equal(reader.scan(frame([['평야',170,100,270,150]]),allow),null)
assert.equal(reader.scan(frame([['평야',NaN,356,900,440]]),allow),null)
assert.equal(reader.scan({...frame([]),retryLines:[line('평야')]},allow)?.id,'평야:平野')
assert.equal(reader.scan({...scene,retryLines:[line('평야')]},allow)?.id,'유리:有利')
const token=['면적(1㎢)',850,370,1130,430,[850,896,948,973,1003,1104,1130]]
assert.equal(reader.scan(frame([token]),allow)?.rect.x1,948)
assert.equal(reader.scan(frame([['평',856,370,899,430],['야',901,370,944,430]]),allow)?.id,'평야:平野')
assert.equal(reader.scan(frame([['유',850,370,899,430],['리한',901,370,1000,430],['지역',1025,370,1125,430]]),allow)?.id,'유리:有利')
run(file)
assert.equal(keysOf(reader).size,keys.size)
console.log('PASS photo, live, geometry, permissions, split OCR, retries, duplicate load')
