// 처음 보는 글에서 한자가 함께 적힌 낱말을 얼마나 바르게 칠하는지 잰다. 한자는 지우고 보여 준다.
//   node evalbig.mjs 엔진폴더 나올파일 [글 수]
import fs from 'node:fs';import readline from 'node:readline'
import {openWords} from '/home/claude/win/app/brain.js'
import {strip} from '/home/claude/eval/work/strip.mjs'
const [,,dir,out,limit='6000',parlimit='40000']=process.argv
const B=openWords(f=>fs.readFileSync(dir+'/'+f,'utf8')),plain={levels:[],article:true,lesson:true,school:true}
const VAR=Object.fromEntries('敎教 絕絶 眞真 牀床 隷隸 箇個 强強 淸清 靑青 旣既 黃黄 衞衛 産產 硏研 尙尚 卽即 峯峰 裏裡 眾衆 爲為 說説 內内 戶户 姬姫 顏顔 鄕鄉 歲歳 錄録 綠緑 脫脱 稅税 悅悦 銳鋭 閱閲 晚晩 溫温 擊撃 橫横 每毎 狀状 將将 奬獎 靜静 淨浄 爭争 瀨瀬 賴頼 臟臓 莊荘 裝装 壯壮 聽聴 廳庁 步歩 冊册 線綫 群羣 污汚 游遊 贊讚 凉涼 决決 况況 冲沖 曆暦 歷歴 緖緒 敍敘 薰薫 勳勲 祕秘 鑛礦 煙烟 鐵鉄 蟲虫 鷄雞 鬪鬬 裵裴 羣群 晉晋 册冊'.split(' ').map(p=>[p[0],p[1]]))
const norm=h=>[...(h||'').normalize('NFKC')].map(c=>VAR[c]||c).map(c=>VAR[c]||c).join('')
const run=(text)=>B.page([{text,group:0,context:{...plain,levels:[B.profile(text.slice(0,3000)),B.profile(text.slice(0,3000))]}}],{lesson:true})[0]
const R=[];let t0=Date.now(),nd=0
const same=(o,h)=>{const a=norm(o),b=norm(h);return a===b||a.length===b.length&&[...a].every((c,i)=>c===b[i]||c==='·')}
async function docs(file,tag){
  const rl=readline.createInterface({input:fs.createReadStream(file)})
  for await(const l of rl){
    if(!l||nd>=+limit)break
    const d=JSON.parse(l);if(!d.a.length)continue
    const first=Math.max(0,d.a[0][0]-900),x=d.x.slice(first,first+2600);const {text,at}=strip(x)
    const want=d.a.filter(([p])=>p>=first&&p<first+2500).slice(0,12);if(!want.length)continue
    nd++
    const hits=run(text),by=new Map();for(const h of hits)h.at.forEach((k,i)=>by.set(k,[h,i]))
    const seen=new Set()
    for(const [p,w,h] of want){
      if(seen.has(w))continue;seen.add(w)
      const a=at(p-first);if(text.slice(a,a+w.length)!==w)continue
      const g=by.get(a);let state
      if(!g)state='-'
      else{const o=[...w].map((_,i)=>{const v=by.get(a+i);return v?v[0].origin?.[v[1]]||'?':'?'}).join('');state=same(o,h)?'o':(o.includes('?')?'~':'x')+o}
      R.push([tag,w,h,state,text.slice(Math.max(0,a-18),a+w.length+18).replace(/\s/g,' ')])
    }
  }
}
await docs('/home/claude/eval/big/ann_fw2.jsonl','누리집')
const n1=R.length,t1=Date.now()
// 나란한 문장: 한 문장만 보고
for(const f of ['hold_ja','hold_zh']){
  let n=0
  for(const l of fs.readFileSync('/home/claude/eval/par/'+f+'.jsonl','utf8').split('\n')){
    if(!l||n>=+parlimit/2)break
    const [w,h,p,t,s]=JSON.parse(l);if(w.length<2)continue
    n++
    const hits=run(s),g=hits.find(v=>v.at.includes(p));let state
    if(!g)state='-';else{const by=new Map();for(const v of hits)v.at.forEach((k,i)=>by.set(k,v.origin?.[i]));const o=[...w].map((_,i)=>by.get(p+i)||'?').join('');state=same(o,h)?'o':(o.includes('?')?'~':'x')+o}
    R.push([f,w,h,state,s.slice(Math.max(0,p-18),p+w.length+18)])
  }
}
fs.writeFileSync(out,R.map(r=>r.join('\t')).join('\n'))
for(const tag of ['누리집','hold_ja','hold_zh']){const r=R.filter(v=>v[0]===tag),o=r.filter(v=>v[3]==='o').length,m=r.filter(v=>v[3]==='-').length;console.log(tag,r.length,'곳 · 바르게',(100*o/r.length).toFixed(2)+'%','· 칠하지 않음',(100*m/r.length).toFixed(2)+'%','· 다른 뜻',(100*(r.length-o-m)/r.length).toFixed(2)+'%')}
console.log('글',nd,'편',((t1-t0)/1000).toFixed(0)+'초, 문장',((Date.now()-t1)/1000).toFixed(0)+'초')
