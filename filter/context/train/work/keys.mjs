// 뜻마다 풀이와 훈에 나오는 낱말 (글 속에 그 말이 있으면 그 뜻일 가능성이 크다)
import fs from 'node:fs'
import {W,J,tok,V,inv,one,verb1,stems} from './rt.mjs'
const pairs=J('pairs.json'),hun={}
for(const s in pairs)for(const [h,m] of pairs[s])hun[s+h]=m
const STOP=new Set('~하 ~되 ~있 ~없 ~같 ~이르 말 것 일 때 뜻 수 등 곳 데 ~대하 ~위하 ~따르 ~쓰 ~보 ~가 ~나 ~만들 ~나타내 ~가지 또는 어떤 다른 여러 사람 사물 물건 ~지 ~주 ~들 ~오 정도 경우 이름 가운데 모양 상태 행위 부분 ~놓 ~두 예전 조선 시대 우리나라 있 없 이 그 저 속 안 위 앞 뒤 일정 관련 따위 ~크 ~작 ~많'.split(' '))
const out={}
function keyOf(word,h,g){
  const w=new Map()
  const add=(t,v)=>{const T=tok(t);for(const i of T.id){const n=stems[i];if(!i||STOP.has(n)||n===word||n.length<2&&!'물손발눈돌불산강말땅꽃풀개말소양새별달해비눈'.includes(n))continue;w.set(i,Math.max(w.get(i)||0,v))}}
  add(g||'',.8)
  ;[...word].forEach((s,k)=>{const m=h[k]&&hun[s+h[k]];if(m){add(m,1);add(m+'다',1)}})
  return [...w].map(([i,v])=>[i,v])
}
for(const w in inv){if(Object.keys(inv[w]).length<2)continue;out[w]={};for(const h in inv[w])out[w][h]=keyOf(w,h,inv[w][h][0])}
for(const w in one){out[w]={};for(const h in one[w])out[w][h]=keyOf(w,h,one[w][h][0])}
for(const w in verb1){if(Object.keys(verb1[w]).length<2)continue;out[w+'~']={};for(const h in verb1[w])out[w+'~'][h]=keyOf(w,h,verb1[w][h][0])}
fs.writeFileSync(W+'keys.json',JSON.stringify(out));console.log(Object.keys(out).length)
for(const w of ['수상','수면','수중','거리','원','소수'])console.log(w,Object.entries(out[w]).map(([h,k])=>h+':'+k.map(([i])=>stems[i]).join(',')).join(' | '))
