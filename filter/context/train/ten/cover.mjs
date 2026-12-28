// 뜻이 하나인 낱말이 문장 속에서 정말 칠해지는지 모두 넣어 본다
import fs from 'node:fs'
import {openWords} from '/home/claude/win/app/brain.js'
const [,,dir,out]=process.argv
const B=openWords(f=>fs.readFileSync(dir+'/'+f,'utf8')),I=JSON.parse(fs.readFileSync('/home/claude/eval/w10/inv.json','utf8'))
const jo=(w,a,b)=>(w.charCodeAt(w.length-1)-0xac00)%28?a:b
const T=[w=>w+jo(w,'을','를')+' 알아봅시다.',w=>'그것은 '+w+jo(w,'이','')+'다.',w=>w+jo(w,'이','가')+' 나타났다.',w=>'이 '+w+'의 특징을 살펴보자.']
const miss=[],part=[];let n=0
for(const [w,d] of Object.entries(I)){
  const hs=Object.keys(d);if(w.length<2||hs.length!==1||!hs[0]||!/^[가-힣]+$/.test(w))continue
  n++;let ok=0,seen=''
  for(const f of T){const s=f(w),a=s.indexOf(w);let h=[];try{const lv=B.profile(s);h=B.page([{text:s,group:0,context:{levels:[lv,lv],article:true,lesson:false,school:false}}],{lesson:false})[0]}catch{}
    const o=[...w].map(()=>'·');for(const v of h)v.at.forEach((k,i)=>{if(k>=a&&k<a+w.length&&v.origin?.[i])o[k-a]=v.origin[i]})
    if(o.join('')===hs[0])ok++;else seen||=o.join('')}
  if(ok<2)(seen&&/[^·]/.test(seen)?part:miss).push([w,hs[0],ok,seen,d[hs[0]][3]||''])
}
console.log(dir,'낱말',n,'안 칠해짐',miss.length,'다르게 칠해짐',part.length)
fs.writeFileSync(out,[...miss,...part].map(r=>r.join('\t')).join('\n'))
