// 새 낱말 가운데 지금 엔진이 이미 바르게 칠하는 것을 가려낸다
import fs from 'node:fs'
import {openWords} from '/home/claude/win/app/brain.js'
const [,,dir='/home/claude/bichum-filter']=process.argv
const B=openWords(f=>fs.readFileSync(dir+'/'+f,'utf8'))
const W=JSON.parse(fs.readFileSync('add_words2.json'))
const VAR=Object.fromEntries('敎教 絕絶 眞真 牀床 隷隸 箇個 强強 淸清 靑青 旣既 黃黄 衞衛 産產 硏研 尙尚 卽即 峯峰 裏裡 眾衆 爲為 說説 内內 戶户 姬姫 顏顔 鄕鄉 歲歳 錄録 綠緑 脫脱 稅税 悅悦 銳鋭 閱閲 晚晩 溫温 擊撃 橫横 每毎 狀状 將将 奬獎 靜静 淨浄 爭争 瀨瀬 賴頼 臟臓 莊荘 裝装 壯壮 聽聴 廳庁 步歩 冊册 線綫 群羣 污汚 游遊 贊讚 凉涼 决決 况況 冲沖 曆暦 歷歴 緖緒 敍敘 薰薫 勳勲 祕秘 鑛礦 煙烟 鐵鉄 蟲虫 鷄雞 鬪鬬 裵裴 晉晋'.split(' ').map(p=>[p[0],p[1]]))
const norm=h=>[...(h||'').normalize('NFKC')].map(c=>VAR[c]||c).map(c=>VAR[c]||c).join('')
const lv={levels:[],article:true,lesson:false,school:false}
const need={};let ok=0,part=0,none=0,n=0
for(const w in W){
  const h=norm(W[w][0]);let good=0,seen=0
  for(const s of [`${w}에 대한 글이다.`,`오늘은 ${w}의 이야기를 들었다.`]){
    const a=s.indexOf(w),hits=B.page([{text:s,group:0,context:lv}],{lesson:false})[0],by=[]
    for(const x of hits)x.at.forEach((k,i)=>{by[k]=x.origin?.[i]})
    let g=true,any=false
    for(let i=0;i<w.length;i++){if(!h[i]||h[i]==='·')continue;const o=by[a+i];if(o)any=true;if(norm(o)!==h[i]&&o!=='·')g=false;if(o==='·')g=false}
    good+=g;seen+=any
  }
  if(good===2)ok++;else{need[w]=[...W[w],good,seen];if(seen)part++;else none++}
  if(++n%5000===0)console.log(n)
}
console.log('이미 바르게',ok,'일부만·다르게',part,'전혀 못 칠함',none)
fs.writeFileSync('need_words2.json',JSON.stringify(need))
