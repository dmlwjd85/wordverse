// 한일·한중 나란한 문장에서 뜻을 알아낸다. 한국어 문장의 '수도' 옆에 首都 가 있는 일본어 문장이 놓여 있으면 首都 로 본다.
//   node par.mjs ja|zh 파일묶음…   → lab_<언어>.jsonl (배울 것), hold_<언어>.jsonl (시험할 것)
import fs from 'node:fs';import readline from 'node:readline'
import {inv,one,tails} from '/home/claude/eval/work/rt.mjs'
const P='/home/claude/eval/par/',lang=process.argv[2],CAP=+process.env.CAP||2500
const lines=f=>fs.readFileSync(P+f,'utf8').split('\n').filter(Boolean).map(l=>l.split('\t'))
const base=new Map()                       // 한국에서 쓰는 모양 → 옛 모양
for(const p of '敎教 絕絶 眞真 牀床 隷隸 箇個 强強 淸清 靑青 旣既 黃黄 衞衛 産產 硏研 尙尚 卽即 峯峰 裏裡 眾衆 爲為 說説 內内 戶户 姬姫 高髙 顏顔 鄕鄉 歲歳 錄録 綠緑 脫脱 稅税 悅悦 銳鋭 閱閲 晚晩 溫温 縕緼 擊撃 橫横 每毎 海海 狀状 將将 奬獎 奘奘 靜静 淨浄 爭争 瀨瀬 賴頼 藏蔵 臟臓 莊荘 裝装 壯壮 德徳 聽聴 廳庁 步歩 涉渉 頻頻 冊册 稟禀 麵麪 線綫 喫吃 群羣 裙裠 污汚 游遊 贊讚 札劄 銲焊 灾災 嘗甞 牆墻 岳嶽 凉涼 减減 决決 况況 冲沖 凈淨 准準'.split(' '))if(p.length===2)base.set(p[0],p[1])
const map=new Map()
if(lang==='zh'){for(const [t,s] of lines('TSCharacters.txt'))map.set(t,s.split(' ')[0])}
else for(const [t,j] of lines('JPVariants.txt'))map.set(t,j.split(' ')[0])
const one1=c=>{const b=base.get(c)||c;return map.get(b)||map.get(c)||b}
const canon=s=>{let o='';for(const c of s.normalize('NFKC'))o+=one1(c);return o}
const HJ=/[\u3400-\u9fff\uf900-\ufaff]/
// 낱말마다 뜻의 견줄 모양. 모양이 겹치는 뜻은 가릴 수 없으므로 뺀다.
const forms=new Map()
for(const [set,single] of [[inv,0],[one,1]])for(const w in set){
  const hs=Object.keys(set[w]);if(hs.length<2)continue
  const f=hs.filter(h=>h&&[...h].every(c=>HJ.test(c))).map(h=>[h,canon(h)])
  const n={};for(const [,c] of f)n[c]=(n[c]||0)+1
  const ok=f.filter(([,c])=>n[c]===1);if(ok.length)forms.set(w,ok)
}
console.log('살필 낱말',forms.size)
const store=new Map(),seen=new Map();let rnd=7;const R=()=>(rnd=(rnd*1103515245+12345)&0x7fffffff)/0x7fffffff
const hash=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),0x01000193);return h>>>0}
const runs=/[가-힣]+/gu,alone=c=>new RegExp('(?<![\\u3400-\\u9fff々])'+c+'(?![\\u3400-\\u9fff々])'),AL=new Map()
const hold=fs.createWriteStream(P+'hold_'+lang+'.jsonl');let nh=0,n=0,hit=0,both=0,lab=0
const dup=new Set()
async function pair(name){
  const a=readline.createInterface({input:fs.createReadStream(name+'.ko',{highWaterMark:1<<22}),crlfDelay:Infinity})[Symbol.asyncIterator](),b=readline.createInterface({input:fs.createReadStream(name+'.'+lang,{highWaterMark:1<<22}),crlfDelay:Infinity})[Symbol.asyncIterator]()
  for(;;){
    const [x,y]=await Promise.all([a.next(),b.next()]);if(x.done||y.done)break
    const ko=x.value,other=y.value;n++
    if(n%1000000===0)console.log(n,'짝',lab,'자리',both,'겹침')
    if(ko.length<8||ko.length>260||!HJ.test(other))continue
    let c,m;runs.lastIndex=0;const used=new Set()
    while((m=runs.exec(ko))){
      const s=m[0]
      for(let k=Math.min(s.length,8);k>0;k--){
        const w=s.slice(0,k),t=s.slice(k)
        if(k>1&&!inv[w]||k===1&&!one[w])continue
        if(t&&!tails.has(t))continue
        const f=forms.get(w);if(!f||used.has(w))break
        used.add(w);c??=canon(other)
        const got=f.filter(([,h])=>{if(k>1)return c.includes(h);let r=AL.get(h);if(!r)AL.set(h,r=alone(h));return r.test(c)})
        if(got.length>1)both++
        if(got.length!==1)break
        const h=got[0][0],key=w+'|'+h
        // 되풀이되는 문구는 한 번만
        const d=hash(key+ko.slice(Math.max(0,m.index-7),m.index+k+8));if(dup.has(d))break
        dup.add(d);lab++
        const row=JSON.stringify([w,h,m.index,t,ko])
        if(d%50===3){if(nh++<60000)hold.write(row+'\n');break}
        const q=(seen.get(key)||0)+1;seen.set(key,q)
        let slot=store.get(key);if(!slot)store.set(key,slot=[])
        if(slot.length<CAP)slot.push(row);else{const j=Math.floor(R()*q);if(j<CAP)slot[j]=row}
        break
      }
    }
  }
}
for(const f of process.argv.slice(3))await pair(f)
hold.end();const o=fs.createWriteStream(P+'lab_'+lang+'.jsonl');let k=0
for(const s of store.values())for(const r of s){o.write(r+'\n');k++}
o.end();fs.writeFileSync(P+'count_'+lang+'.json',JSON.stringify(Object.fromEntries(seen)))
console.log('짝',n,'뜻을 안 자리',lab,'남긴 것',k,'시험용',nh,'뜻',store.size,'겹친 자리',both)
