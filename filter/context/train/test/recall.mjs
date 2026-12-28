// 기초사전 표제어마다 제 예문에서 칠해지는지 센다 (놓치는 낱말 찾기)
import fs from 'node:fs'
import {loadBichum} from '/home/claude/eval/work/lib_engine.mjs'
import {connect} from '/home/claude/ctx/glue.js'
const B=loadBichum();connect(B,JSON.parse(fs.readFileSync('/home/claude/ctx/data.json','utf8')))
const E=fs.readFileSync('/home/claude/eval/work/kr.jsonl','utf8').trim().split('\n').map(l=>JSON.parse(l))
const H=/[\u3400-\u9fff\uf900-\ufaff]/,ctx={levels:[],article:true,lesson:true,school:true}
const out=[],byLv={}
let seen=0
for(const e of E){
  if(e.u!=='단어')continue
  let w=e.w.replace(/[-^ ]/g,''),h=(e.h||'').split('/')[0].trim()
  if(!H.test(h)||!/^[가-힣]{2,8}$/.test(w))continue
  const m=/^(.+?)(하다|되다|시키다|스럽다|롭다|히)$/.exec(w)
  let base=w
  if(m&&m[1].length>=1){base=m[1];h=h.replace(/[가-힣]/g,'').slice(0,base.length)}
  if(h.length!==base.length&&!h.includes('·'))continue
  // 한자가 적힌 자리만 본다: 記憶나다 → 記憶
  if([...h].length===base.length&&/[가-힣]/.test(h)){
    const r=/[\u3400-\u9fff\uf900-\ufaff]+/.exec(h);if(!r)continue
    var from=r.index,len=r[0].length;h=r[0]
  }else{var from=0,len=base.length}
  const lv=e.lv||e.g||''
  const ex=e.s.flatMap(s=>s.ex.filter(x=>x[0]!=='대화').flatMap(x=>x[1].split(' / '))).filter(t=>t.includes(base)).slice(0,6)
  if(!ex.length)continue
  let ok=0,right=0
  for(const t of ex){
    const at=t.indexOf(base),hits=B.page([{text:t,group:0,context:ctx}],{lesson:true})[0]
    const p=at+from,cs=[...Array(len)].map((_,i)=>{const v=hits.find(v=>v.origin&&v.start<=p+i&&v.end>p+i);return v?v.origin[p+i-v.start]:''})
    if(cs.every(c=>c&&c!=='·')){ok++;if(cs.join('')===h)right++}
  }
  out.push([w,h,e.p,lv,ex.length,ok,right,ex[0],base]);seen++
  const b=byLv[lv]??=[0,0,0];b[0]+=ex.length;b[1]+=ok;b[2]+=right
}
const D=JSON.parse(fs.readFileSync('/home/claude/ctx/data.json','utf8')),weak=new Set(D.weak.split(' '))
for(const r of out)if(r[5]<r[4]*.6){const w=r[8];r.push([D.lex[w]?'L':'',D.sense[w]?'S'+D.sense[w][0].map(v=>v||'0').join('/'):'',D.right[w]?'R'+D.right[w][1]:'',D.blockT[w]?'B':'',weak.has(w)?'약':'',B.word(w)?'아는말':'모름'].filter(Boolean).join(' '))}
fs.writeFileSync('recall.tsv',out.map(r=>r.join('\t')).join('\n'))
console.log(seen,JSON.stringify(Object.fromEntries(Object.entries(byLv).map(([k,[n,a,b]])=>[k,[n,(a/n).toFixed(3),(b/n).toFixed(3)]]))))
