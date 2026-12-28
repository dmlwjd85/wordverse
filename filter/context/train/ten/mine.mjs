// 나란한 문장에서 사전에 없는 한자어를 찾는다. 한국어 말마디를 소리대로 읽은 한자 줄과 맞춘다.
//   node mine.mjs ja|zh 나올파일 파일묶음…      (1번째) 후보 모으기
//   node mine.mjs count ja|zh 후보파일 나올파일 파일묶음…   (2번째) 후보가 한국어 문장에 모두 몇 번 나오는지
import fs from 'node:fs';import readline from 'node:readline'
const W='/home/claude/eval/w10/',P='/home/claude/eval/par/',J=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const args=process.argv.slice(2),COUNT=args[0]==='count'&&args.shift(),lang=args.shift(),candf=COUNT?args.shift():null,outf=args.shift()
const inv=J(W+'inv.json'),ext=J(W+'terms_ext.json'),std=J(W+'std_ok.json'),tails=new Set(J(W+'tails.json').slice(0,3010).map(t=>t[0])),pairs=J(W+'pairs.json')
const lines=f=>fs.readFileSync(P+f,'utf8').split('\n').filter(Boolean).map(l=>l.split('\t'))
const base=new Map();for(const p of '敎教 絕絶 眞真 牀床 隷隸 箇個 強强 淸清 靑青 旣既 黃黄 衞衛 産產 硏研 尙尚 卽即 峯峰 裏裡 眾衆 爲為 說説 內内 戶户 姬姫 高髙 顏顔 鄕鄉 歲歳 錄録 綠緑 脫脱 稅税 悅悦 銳鋭 閱閲 晚晩 溫温 擊撃 橫横 每毎 海海 狀状 將将 奬獎 靜静 淨浄 爭争 瀨瀬 賴頼 藏蔵 臟臓 莊荘 裝装 壯壮 德徳 聽聴 廳庁 步歩 涉渉 冊册 線綫 群羣 污汚 游遊 贊讚 岳嶽 凉涼 减減 決决 況况 冲沖'.split(' '))if(p.length===2)base.set(p[0],p[1])
const map=new Map()
if(lang==='zh'){for(const [t,s] of lines('TSCharacters.txt'))map.set(t,s.split(' ')[0])}else for(const [t,j] of lines('JPVariants.txt'))map.set(t,j.split(' ')[0])
const one1=c=>{const b=base.get(c)||c;return map.get(b)||map.get(c)||b}
// 두음법칙을 지운 소리
const N={};{const L='녀여 뇨요 뉴유 니이 냐야 랴야 려여 례예 료요 류유 리이 라나 래내 로노 뢰뇌 루누 르느 락낙 란난 람남 랍납 랑낭 랭냉 략약 량양 력역 련연 렬열 렴염 렵엽 령영 록녹 론논 롱농 룡용 륙육 륜윤 률율 륭융 륵늑 름늠 릉능 린인 림임 립입 년연 념염 녕영 뉵육 닉익'.split(' ');for(const p of L)N[p[0]]=p[1]}
const nm=s=>{let o='';for(const c of s)o+=N[c]||c;return o}
// 견줄 모양의 한자 → 소리(여럿), 그 소리에 맞는 우리 한자
const read=new Map(),back=new Map()
for(const s in pairs)for(const [h] of pairs[s]){const c=one1(h),q=nm(s);let v=read.get(c);if(!v)read.set(c,v=[]);if(!v.includes(q))v.push(q);const k=s+c;if(!back.has(k))back.set(k,h)}
const known=w=>Object.prototype.hasOwnProperty.call(inv,w)||Object.prototype.hasOwnProperty.call(ext,w)||Object.prototype.hasOwnProperty.call(std,w)
const HJ=/[\u3400-\u9fff\uf900-\ufaff]/,runs=/[가-힣]+/gu
const got=new Map(),dup=new Set(),hash=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),0x01000193);return h>>>0}
const cand=COUNT?new Map(J(candf).map(([w])=>[w,0])):null
let n=0
async function pair(name){
  const a=readline.createInterface({input:fs.createReadStream(name+'.ko',{highWaterMark:1<<22}),crlfDelay:Infinity})[Symbol.asyncIterator](),b=readline.createInterface({input:fs.createReadStream(name+'.'+lang,{highWaterMark:1<<22}),crlfDelay:Infinity})[Symbol.asyncIterator]()
  for(;;){
    const [x,y]=await Promise.all([a.next(),b.next()]);if(x.done||y.done)break
    const ko=x.value,other=y.value;if(++n%2000000===0)console.log(n,got.size)
    if(ko.length<6||ko.length>300||!HJ.test(other))continue
    if(COUNT){
      let m;runs.lastIndex=0;const used=new Set()
      while((m=runs.exec(ko))){const s=m[0];for(let k=Math.min(s.length,8);k>1;k--){const w=s.slice(0,k);if(!cand.has(w)||k<s.length&&!tails.has(s.slice(k)))continue;if(!used.has(w)){used.add(w);const d=hash(w+ko.slice(Math.max(0,m.index-7),m.index+k+8));if(!dup.has(d)){dup.add(d);cand.set(w,cand.get(w)+1)}}break}}
      continue
    }
    // 소리 줄: 소리가 여럿인 글자는 첫째 소리를 쓰고, 다른 소리는 따로 만든다
    const c=[...other.normalize('NFKC')].map(one1);let r1='',r2='',two=false
    for(const h of c){const v=read.get(h);if(!v){r1+='|';r2+='|'}else{r1+=v[0];r2+=v[1]||v[0];if(v[1])two=true}}
    if(!/[^|]{2}/.test(r1))continue
    let m;runs.lastIndex=0;const used=new Set()
    while((m=runs.exec(ko))){
      const s=m[0],q=nm(s)
      for(let k=Math.min(s.length,8);k>1;k--){
        if(k<s.length&&!tails.has(s.slice(k)))continue
        const w=s.slice(0,k),z=q.slice(0,k);let p=r1.indexOf(z);if(p<0&&two)p=r2.indexOf(z)
        if(known(w))break
        if(p<0)continue
        const h=[...w].map((x,i)=>back.get(x+c[p+i])).join('');if([...h].length!==k||h.includes('undefined'))continue
        const key=w+'|'+h;if(used.has(key))break
        used.add(key);const d=hash(key+ko.slice(Math.max(0,m.index-7),m.index+k+8));if(dup.has(d))break;dup.add(d)
        got.set(key,(got.get(key)||0)+1);break
      }
    }
  }
}
for(const f of args)await pair(P+f)
if(COUNT){fs.writeFileSync(outf,JSON.stringify([...cand]));console.log('짝',n,'셈',cand.size)}
else{const by={};for(const [k,v] of got){const [w,h]=k.split('|');(by[w]??=[]).push([h,v])}
  const o=Object.entries(by).map(([w,v])=>[w,v.sort((a,b)=>b[1]-a[1])]).filter(([,v])=>v[0][1]>=2);fs.writeFileSync(outf,JSON.stringify(o));console.log('짝',n,'찾은 말',Object.keys(by).length,'두 번 넘게',o.length)}
