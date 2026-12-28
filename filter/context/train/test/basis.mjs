// 시험지에서 옛 엔진의 근거별 정확도
import {load,sameHanja} from './sheet.mjs'
import {loadBichum} from '/home/claude/eval/work/lib_engine.mjs'
const B=loadBichum(['/home/claude/eval/engine_171.js']),st={},bad={}
for(const f of ['lessons.txt','lessons2.txt'])for(const p of load('/home/claude/eval/test/'+f)){const all=p.lines.map(l=>l.text).join('\n'),lv=B.profile(all)
 for(const l of p.lines)for(const h of B.analyze(l.text,false,{levels:[B.profile(l.text),lv],article:true,lesson:true,school:true})){if(!h.origin)continue
  const b=(h.basis||'(단서)')+(h.choices?.length>1?' 여러뜻':''),v=st[b]??=[0,0];v[0]++
  const ok=l.gold.some(g=>g.a<=h.start&&g.a+g.w.length>=h.start+h.word.length&&[...h.origin].every((c,i)=>c==='·'||sameHanja(c,[...g.h][h.start-g.a+i]||'')))||l.gold.some(g=>g.a>=h.start&&g.a<h.end&&[...g.h].every((c,i)=>c==='·'||sameHanja(c,h.origin[g.a-h.start+i]||'')))
  if(ok)v[1]++;else (bad[b]??=[]).push(h.word+h.origin)}}
for(const [k,v] of Object.entries(st).sort((a,b)=>b[1][0]-a[1][0]))console.log(k,v[0],'맞음',(v[1]/v[0]).toFixed(2),(bad[k]||[]).slice(0,12).join(' '))
