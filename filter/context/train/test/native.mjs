// 순우리말 표제어가 제 예문에서 잘못 칠해지는지 센다
import fs from 'node:fs'
import {loadBichum} from '/home/claude/eval/work/lib_engine.mjs'
import {connect} from '/home/claude/ctx/glue.js'
const B=loadBichum();connect(B,JSON.parse(fs.readFileSync('/home/claude/ctx/data.json','utf8')))
const E=fs.readFileSync('/home/claude/eval/work/kr.jsonl','utf8').trim().split('\n').map(l=>JSON.parse(l)),H=/[\u3400-\u9fff\uf900-\ufaff]/
const han=new Set();for(const e of E)if(H.test(e.h||''))han.add(e.w.replace(/[-^ ]/g,''))
const ctx={levels:[],article:true,lesson:true,school:true},out=[],by={}
let n=0,bad=0
for(const e of E){
  if(e.u!=='단어'||e.h)continue
  const w=e.w.replace(/[-^ ]/g,'');if(!/^[가-힣]{2,8}$/.test(w)||han.has(w))continue
  const verb=e.p==='동사'||e.p==='형용사',base=verb?w.slice(0,-1):w
  if(base.length<1||verb&&!w.endsWith('다'))continue
  // 활용하면 끝 음절이 바뀌므로 움직씨는 앞쪽만 본다
  const key=verb&&base.length>2?base.slice(0,-1):base
  if(key.length<2)continue
  const ex=e.s.flatMap(s=>s.ex.filter(x=>x[0]!=='대화').flatMap(x=>x[1].split(' / '))).slice(0,14)
  let c=0,m=0,shown=''
  for(const t of ex){
    const r=new RegExp('(^|[^가-힣])'+key).exec(t);if(!r)continue
    const at=r.index+r[1].length;c++;n++
    const hit=B.page([{text:t,group:0,context:ctx}],{lesson:true})[0].find(v=>v.origin&&v.start<at+key.length&&v.end>at&&v.origin.replace(/·/g,'').length)
    if(hit){m++;bad++;shown||=t.slice(0,30)+' →'+hit.word+hit.origin}
  }
  if(c){const b=by[e.lv]??=[0,0];b[0]+=c;b[1]+=m}
  if(m)out.push([w,e.p,e.lv,m,c,shown])
}
console.log('순우리말 자리',n,'잘못 칠함',bad,(100*bad/n).toFixed(2)+'%',JSON.stringify(by))
out.sort((a,b)=>b[3]-a[3]);fs.writeFileSync('native.tsv',out.map(r=>r.join('\t')).join('\n'))
