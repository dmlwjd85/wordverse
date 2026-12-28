// 비춤 문맥 엔진 · 읽기
// 원래 사전 엔진이 찾은 낱말을 글 전체의 문맥으로 다시 저울질하고,
// 빠뜨린 말(한 글자 한자어, 섞인 말, 활용한 말, 붙여 쓴 말)을 더 찾는다.
// 모든 계산은 기기 안에서 한다. 글을 저장하거나 보내지 않는다.
import {tokenizer,vectors,DIM,F} from './context.js'

const JONG=c=>(c.charCodeAt(0)-0xac00)%28
// 꼬리가 하다·되다·시키다 가운데 무엇인지
const FORMS=[[2,/^[하해했한할함합]/],[4,/^[되돼됐된될됨됩]/],[8,/^시[키켜켰킨킬킴킵]/]]
const VERB=/^(?:하|해|했|한|할|합|함|되|된|될|됐|돼|됨|됩|시키|시켜|시켰|시킨|시킬|시킵)/
const ENDS=/^(?:하|해|했|한|할|함|합|되|돼|됐|된|될|됨|됩|시키|시켜|시켰|시킨|시킬|시킴|시킵)[고기는다며면서도록지요까네구군야여이니습었였던데을은을로써세자라려만큼때문않못했하해할한되된될수있없겠답죠을게든거나봅시]*$/
// 이름씨에 바로 붙여 쓰는 움직씨: 인정받다, 무시당하다, 관계없다, 평화롭다, 사고난
const LINK=/^(?:받|당[하해했한할합함]|없|있|드[리린릴렸려립림]|롭|로[운울워웠움우]|스럽|스러[운울워웠움우]|짓|지[은을었어으]|난|났|납니다|나[는고서면]|낸|냈|냅니다|내[는고서면])/
const TAIL=/^[고기는다며면서도록지요까네구군야여이니습었였던데을은으로써세자라려만큼때문않못했하해할한되된될수있없겠답죠게든거나봅시았아어음읍신실셨셔걸]*$/
// 뒤가 이러면 토씨일 수 없다: 상하다(傷), 권한다(勸)
const CLEAR=/^(?:하(?:다|였|여|지|게|면|며|기|니|려|자|도록|거나|더)|했|해|한다|합니|할수록|함으로)/
// 자리만 보아도 분명한 한 글자 말: [글자, 앞, 뒤, 한자]
const FIRM=[['제',/$/,/^\d/,'第'],['전',/[가-힣]기 $/,/^(?:에|에는|까지|부터|과|의|이|보다)?(?![가-힣])/,'前'],['전',/(?:년|달|일|시간|분|초|주|개월|며칠|얼마|오래|조금) ?$/,/^(?:에|에는|까지|부터|과|의|이|보다|만|쯤)?(?![가-힣])/,'前'],
  ['전',/(?:^|[\s"'“‘(])$/,/^ (?:세계|국민|과목|지역|학년|교직원|재산|과정|기간|구간|분야|생애|인류|국토|세대|구성원|직원|품목|공정|부문|회원|종목|영역|단원|지구|국가|교과)/,'全']]
const UNIT={명:'名',개:'個',년:'年',분:'分',일:'日',회:'回',건:'件',종:'種',점:'點',권:'卷',대:'臺',편:'篇',장:'張',척:'隻',기:'基',리:'里',호:'戶',가:'·',곳:'·',마:'·',차:'·',군:'·'}
/** 사고 싶다, 주기 위해: 이름씨처럼 보이지만 활용한 말 */
function verbal(x,a,e,w){
  const next=x.slice(e,e+5)
  if(w.endsWith('고'))return /^ ?싶/.test(next)||/^(?:신고|보고|사고|재고|참고|지고)$/.test(w)&&/[을를] ?$/.test(x.slice(Math.max(0,a-2),a))
  if(!w.endsWith('기'))return false
  const before=x.slice(Math.max(0,a-2),a)
  return /^ ?(?:위해|위한|위하|때문)/.test(next)&&/[을를에게께] ?$/.test(before)||/^ ?(?:쉽|쉬운|어렵|어려|마련|바랍|바란|싫|좋)/.test(next)&&/[을를] ?$/.test(before)
}
// 글자나 기호에 바로 붙은 말은 토씨다: 5 cm인, 30 %로
const GLUED=/[A-Za-z\u3380-\u33dd%℃°)\]”’」』>]/
// 꼬리로도 쓰이지만 이름씨 뒤에 붙으면 거의 낱말인 것: 보물지도, 새벽기도, 화면하단
const WORDY=new Set(['지도','기도','대기','하단','이사','여가','당일','의의'])
const COUNT=/^(?:장|개|명|번|분|곳|대|권|마리|그루|조각|사람|봉지|묶음|상자|그릇|접시|바퀴|송이|자루|켤레|다발|줄기|토막|방울|모금|가지|군데|시간|달|해|살|척|채|벌|쌍|줄|칸|잔|병|컵|통|판|모|알|톨|끼|입|걸음|글자|문장|단어|낱말|쪽|면|편|차례|학기|학년|반|팀|나라|집|주일|평|순간|눈|손|발|귀|마디|부분|덩어리|뼘|뭉치|무리|무더기|단|층|변|점|각|종류)/
const NUM='영일이삼사오육칠팔구십백천만억조'
const BIG=/[십백천만억조]/
const HANJA=/[\u3400-\u9fff\uf900-\ufaff]/

function bytes(s){
  const raw=atob(s),out=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i)
  return out
}

/** 압축해 둔 자료를 푼다 */
export function unpack(d){
  const surf=new Map(),verb=new Set()
  // 겉모습은 줄기 번호 순서로 묶여 있다: "번호칸|겉모습 겉모습 …"
  d.surf.split('\n').forEach((row,i)=>{
    if(!row)return
    const v=row[0]==='~'
    for(const s of (v?row.slice(1):row).split(' '))if(s)surf.set(s,v?-i:i)
    if(v&&i)verb.add(i)
  })
  for(const s of d.bare.split(' '))if(s)surf.set(s,0)
  const q=new Int8Array(bytes(d.E).buffer),sq=bytes(d.sif),n=sq.length
  const E=new Float32Array((n+1)*DIM),sif=new Float32Array(n+1)
  for(let i=0;i<n;i++){
    let s=0
    for(let k=0;k<DIM;k++)s+=q[i*DIM+k]**2
    s=s?1/Math.sqrt(s):0
    for(let k=0;k<DIM;k++)E[(i+1)*DIM+k]=q[i*DIM+k]*s
    sif[i+1]=(sq[i]/255)**2
  }
  return {surf,verb,E,sif,tails:new Set(d.tails.split(' ').concat('')),w:new Int8Array(bytes(d.w).buffer)}
}

export function createReader(d,base){
  const {surf,verb,E,sif,tails,w:W}=unpack(d)
  const tokens=tokenizer({surf,verb,tails}),V=vectors({E,sif})
  const {sense:SENSE,right:RIGHT,one:ONE,verb:V1,lex:LEX,native:NAT,blockT:BLOCK}=d
  const natives=new Set(NAT.split(' ')),weak=new Set(d.weak.split(' ')),strongs=new Set(d.strong.split(' '))
  const MU=d.mu,SCHOOL=new Set(d.school.split(' '))
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)
  const isTail=t=>tails.has(t)&&!WORDY.has(t)
  // 기억나다, 화내다, 책임지다: 굳은 말의 앞쪽 한자어와 뒤따르는 움직씨의 꼴
  const nouns=new Map(),longs=new Set(d.long.split(' '))
  for(const [forms,ones,list] of d.nv){
    const re=new RegExp('^(?:'+forms+')(.*)$')
    const put=(w,h)=>{const v=nouns.get(w);if(v)v.push([re,h]);else nouns.set(w,[[re,h]])}
    for(const s of ones.split(' '))if(s)put(s[0],s[1])
    for(const w of list.split(' '))if(w)put(w)
  }
  // 앞이 한자어와 같은 소리인 우리말: 천천히, 요리조리, 시원하다, 자아내다
  const plainWords=new Set(d.nw.split(' ')),plainVerbs=new Map()
  for(const [forms,list] of d.neg){
    const re=new RegExp('^(?:'+forms+')(.*)$')
    for(const w of list.split(' ')){const v=plainVerbs.get(w);if(v)v.push(re);else plainVerbs.set(w,[re])}
  }
  const vetoed=(w,t)=>!!t&&!!plainVerbs.get(w)?.some(re=>{const m=re.exec(t);return m&&TAIL.test(m[1])})
  /** 이름씨 뒤에 붙은 움직씨인지. 한 글자 말이면 그 한자를 돌려준다 */
  function joined(w,t){
    if(!t||t.startsWith('나라')||tails.has(t)&&(w.length>1||t.length<2||t[0]==='들'))return
    if(w.length>1){const m=LINK.exec(t);if(m&&TAIL.test(t.slice(m[0].length)))return true}
    const v=nouns.get(w)
    if(v)for(const [re,h] of v){const m=re.exec(t);if(m&&TAIL.test(m[1]))return h||true}
  }
  const f=new Float32Array(F)

  /** 선형 모델 하나: [자리, 갈래 수, 특징 수, 배율, 치우침 …] */
  function scores(m,x){
    const [at,k,n,scale,...b]=m,rows=k===2?1:k,out=new Array(k).fill(0)
    for(let r=0;r<rows;r++){
      let s=0
      const o=at+r*n
      for(let i=0;i<n;i++){const v=x[i];if(v)s+=v*W[o+i]}
      out[r]=s*scale+b[r]
    }
    if(k===2){const s=out[0];out[0]=-s/2;out[1]=s/2}
    return out
  }
  const soft=L=>{const m=Math.max(...L),p=L.map(v=>Math.exp(v-m)),s=p.reduce((a,b)=>a+b,0);return p.map(v=>v/s)}

  /** 뜻풀이나 훈에 나오는 낱말이 둘레에 있으면 그 뜻에 힘을 싣는다 */
  function hints(keys,x,T,a,b,near){
    if(!keys)return
    if(!near.map){
      const [l,r]=V.sentence(x,a,b),word=x.slice(a,b),m=near.map=new Map()
      for(let i=0;i<T.id.length;i++){
        const t=T.id[i]
        if(!t||(T.a[i]<b&&T.b[i]>a)||x.slice(T.a[i],T.b[i])===word)continue
        const w=T.a[i]>=l&&T.b[i]<=r?1:.3
        if((m.get(t)||0)<w)m.set(t,w)
      }
      if(near.page)for(const t of near.page)if(!m.has(t))m.set(t,.3)
    }
    let s=0
    for(let i=0;i<keys.length;i+=2){const w=near.map.get(keys[i]);if(w)s+=w*keys[i+1]/10*sif[keys[i]]}
    return Math.min(2,s)
  }

  /** 뒤따르는 꼴이 하다·되다·시키다 가운데 무엇이고, 얼마나 분명한지 */
  function formOf(x,b,tail){
    if(tail){
      const bit=FORMS.find(v=>v[1].test(tail))?.[0]
      // 유리한지역: 활용한 말 뒤에 다른 낱말이 붙어 있으면 둘레의 낱말을 믿기 어렵다
      return bit?[bit,tails.has(tail)||ENDS.test(tail)?2.6:8]:[0,0]
    }
    // 유리 한 지역(유리한 지역): '한' 뒤가 세는 말이 아니면 떨어져 읽힌 꼴이다
    const m=/^ 한 ([가-힣]+)/.exec(x.slice(b,b+16))
    return m&&!COUNT.test(m[1])?[2,5]:[0,0]
  }
  const VOTE=d.vote
  let doubt=false
  /** 이 자리의 뜻 후보와 확률. old는 원래 엔진의 답 */
  function weigh(key,x,T,a,b,near,old,only,tail=''){
    const m=SENSE[key]
    if(!m)return
    const [names,model,prior,keys,can]=m
    let L=model?scores(model,f):names.map(()=>0)
    L=L.map((v,i)=>v+prior[i]/10+(keys&&keys[i]?d.beta*(hints(keys[i],x,T,a,b,near)||0):0))
    // 유리(琉璃)하다 라는 말은 없다: 그 꼴로 쓰지 않는 뜻은 뒤로 미룬다
    if(can){
      const [bit,pull]=formOf(x,b,tail)
      if(bit&&can.some(c=>c&bit))L=L.map((v,i)=>can[i]&bit?v:v-pull)
    }
    if(old?.origin){
      const v=VOTE[old.basis||'']??(near.lesson?d.lessonVote[old.basis]:0),i=names.indexOf(old.origin)
      if(v&&i>=0)L[i]+=v
    }
    if(near.agree&&!only){
      const s=near.agree.words?.get(key)
      if(s){const i=names.indexOf(s[0]);if(i>=0)L[i]+=s[1]}
    }
    if(near.agree?.chars&&!only)for(let i=0;i<names.length;i++){
      const h=names[i],w=key.replace('~','')
      if(!h)continue
      let t=0
      for(let k=0;k<w.length;k++){
        const c=h[k]
        if(!c||c==='·')continue
        const s=near.agree.chars.get(w[k]+c),m=(own(MU,w[k]+c)?MU[w[k]+c]:7)/10
        let v=0
        if(s)for(const q of s)if(q!==w&&!q.includes(w)&&!w.includes(q))v++
        t+=Math.max(0,Math.log((1+v)/(1+m)))
      }
      L[i]+=(w.length>1?d.share:d.share*.3)*Math.min(4,t)
    }
    if(near.lesson&&!only)for(let i=0;i<names.length;i++)if(SCHOOL.has(key+':'+names[i]))L[i]+=d.school1
    if(only)L=L.map((v,i)=>only.includes(names[i])?v:-99)
    const p=soft(L)
    base.debug?.(key+' '+names.map((h,i)=>(h||'0')+p[i].toFixed(2)+'(배움'+(model?scores(model,f)[i].toFixed(1):'-')+' 흔함'+(prior[i]/10).toFixed(1)+' 풀이'+(keys&&keys[i]?(d.beta*(hints(keys[i],x,T,a,b,near)||0)).toFixed(1):'0')+')').join(' '))
    let best=0
    for(let i=1;i<p.length;i++)if(p[i]>p[best])best=i
    if(p[best]<.97)doubt=true
    return {names,p,best}
  }
  /** 이 말마디가 정말 그 낱말인지 (변+의 를 변의로 읽지 않는다) */
  function fits(word,tail){
    const t=own(BLOCK,word)?BLOCK[word]:undefined
    if(t!==undefined&&(t===1||t.includes('|'+tail+'|')))return 0
    const r=own(RIGHT,word)?RIGHT[word]:undefined
    if(!r)return 1
    const s=scores(r[0],f),e=own(r[2],tail)?r[2][tail]:r[1]
    return 1/(1+Math.exp(s[1]-s[0]-e/10))
  }

  const memo=new Map()
  /** 원래 사전이 아는 낱말의 뜻 (뜻이 하나인 말) */
  function known(w){
    let v=memo.get(w)
    if(v===undefined){
      v=own(LEX,w)?{origin:LEX[w][0][0],gloss:LEX[w][0][1]}:base.lookup?.(w)||null
      if(memo.size>4000)memo.clear()
      memo.set(w,v)
    }
    return v
  }
  const lexGloss=(w,h)=>own(LEX,w)?LEX[w].find(v=>v[0]===h)?.[1]:undefined
  const extraOf=w=>own(LEX,w)?LEX[w]:undefined
  const colour=(w,h)=>[...w].some((c,i)=>h[i]&&h[i]!=='·'&&base.part(c,h[i],h))
  function glossOf(word,origin,choices){
    return lexGloss(word,origin)||choices?.find(v=>v[0]===origin)?.[2]||''
  }

  function make(word,start,origin,p,choices,basis){
    const extra=(extraOf(word)||[]).filter(([h])=>h&&!choices?.some(v=>v[0]===h)).map(([h,g])=>[h,['비춤 문맥'],g])
    const all=[...(choices||[]),...extra]
    return {word,start,end:start+word.length,at:[...word].map((_,i)=>start+i),choices:all.length?all:[[origin,[],'']],
      origin,gloss:glossOf(word,origin,choices),provisional:p<d.sure,basis,p}
  }

  function isNumberBefore(x,a){
    let i=a-1
    while(i>=0&&x[i]===' ')i--
    return i>=0&&/[0-9]/.test(x[i])
  }

  /** 한 글자 한자어 */
  function single(x,T,a,run,D,near){
    for(const [s,before,after,h] of FIRM)if(run[0]===s&&after.test(x.slice(a+1,a+8))&&before.test(x.slice(Math.max(0,a-6),a))&&base.part(s,h,h))return make(s,a,h,.95,[[h,[],d.oneGloss[s+h]||'']],'글 전체 문맥')
    const c=run[0],tail=run.slice(1),o=own(ONE,c)?ONE[c]:undefined
    if(!o||GLUED.test(x[a-1]||'')&&tails.has(run))return
    const [allow,right,tags,shift]=o
    if(tail&&!allow.includes('|'+tail+'|'))return
    V.features(x,T,a,a+1,tail,D,f)
    // 갈래: 이름씨 N, 매인 이름씨 B, 수 R, 매김씨 M, 다른 말의 일부 X
    const kinds=right[0],mv=shift&&own(shift,tail)?shift[tail]:null,kp=right[1]?soft(scores(right[1],f).map((v,i)=>mv?v+mv[i]/10:v)):[1]
    const s=weigh(c,x,T,a,a+1,near)
    const total=new Map()
    kinds.split('').forEach((k,i)=>{
      const p=kp[i]
      if(k==='X'){total.set('✗',(total.get('✗')||0)+p);return}
      let hs=tags[k]||(k==='R'?tags.M:k==='M'?tags.R:undefined)
      if(!hs){total.set('✗',(total.get('✗')||0)+p);return}
      let sum=0
      const q=hs.map(h=>{const j=s?s.names.indexOf(h):-1,v=j>=0?Math.max(s.p[j],1e-4):hs.length>1?1e-3:1;sum+=v;return v})
      hs.forEach((h,j)=>total.set(h,(total.get(h)||0)+p*q[j]/sum))
    })
    let best='✗',bp=-1
    for(const [h,p] of total)if(p>bp){best=h;bp=p}
    base.debug?.(run+' 갈래 '+kinds.split('').map((k,i)=>k+kp[i].toFixed(2)).join(' ')+' 뜻 '+[...total].map(([h,p])=>(h||'0')+p.toFixed(2)).join(' '))
    if(best==='✗'||best===''||bp<d.oneMin||!base.part(c,best,best))return
    return make(c,a,best,bp,[...total.keys()].filter(h=>h&&h!=='✗').map(h=>[h,[],d.oneGloss[c+h]||'']),'글 전체 문맥')
  }
  /** 구하다·변하다처럼 한 글자 + 하다 */
  function verbOf(x,T,a,run,D,near,first){
    const c=run[0],o=own(V1,c)?V1[c]:undefined,t=run.slice(1)
    const link=joined(c,t)
    // 화나다, 해치다, 수많은
    if(link&&base.part(c,link,link))return make(c,a,link,.95,[[link,[],d.oneGloss[c+link]||'']],'글 전체 문맥')
    if(!o||run.length<2||!VERB.test(t))return
    // 말뭉치에 드문 움직씨(권하다, 체하다)는 끝이 분명할 때만: 권한(權限)은 이름씨다
    if(first!==c+'하'&&!(ENDS.test(t)&&(CLEAR.test(t)||/^하[는고]/.test(t)&&!known(run.slice(0,2)))))return
    let h=o[0][0],p=1
    if(o.length>1){
      V.features(x,T,a,a+1,run.slice(1),D,f)
      const s=weigh(c+'~',x,T,a,a+1,near)
      if(s){h=s.names[s.best];p=s.p[s.best]}
    }
    if(!base.part(c,h,h)||p<.5)return
    return make(c,a,h,p,o.map(([k,g])=>[k,[],g]),'글 전체 문맥')
  }
  /** 이십, 삼백, 삼분의 */
  function numeral(run,a){
    let k=0
    while(k<run.length&&NUM.includes(run[k]))k++
    const tail=run.slice(k)
    if(k>=1&&tail.startsWith('분의')&&(tail==='분의'||(NUM.includes(tail[2])&&[...tail.slice(2)].every(c=>NUM.includes(c)||tails.has(c)))))k++
    else if(k<2||!BIG.test(run.slice(1,k))&&!/^[십백천만]/.test(run)||!(tails.has(tail)||own(ONE,tail[0])&&tails.has(tail.slice(1))))return
    if(/^(?:만일|천만에|이만|일일이|이천만|사만|만일에)$/.test(run)||k<2||/^(.)\1/.test(run)||tail==='히'||/^[이조사]만(?:한|치|큼|하|해|저)/.test(run))return
    const word=run.slice(0,k),map={영:'零',일:'一',이:'二',삼:'三',사:'四',오:'五',육:'六',칠:'七',팔:'八',구:'九',십:'十',백:'百',천:'千',만:'萬',억:'億',조:'兆',분:'分'}
    const origin=[...word].map(c=>map[c]).join('')
    return make(word,a,origin,.95,[[origin,['수'],'수를 한글로 적은 말.']],'수')
  }
  /** 붙여 쓴 말: 아는 조각으로만 나뉠 때 */
  function compound(run){
    const n=run.length
    if(n<3||n>12)return
    const best=[{c:0,p:[],same:1}]
    const offer=(j,v)=>{const o=best[j];if(!o||v.c<o.c-1e-6)best[j]=v;else if(Math.abs(v.c-o.c)<1e-6)o.same+=v.same}
    for(let i=0;i<n;i++){
      const s=best[i]
      if(!s)continue
      for(let j=Math.min(n,i+7);j>=i+2;j--){
        if(i===0&&j===n)continue
        const w=run.slice(i,j)
        if(natives.has(w))offer(j,{c:s.c+1,p:[...s.p,[i,j,0]],same:s.same})
        else if(strong(w))offer(j,{c:s.c+1.01,p:[...s.p,[i,j,1]],same:s.same})
      }
      if(s.p.length&&i<n&&isTail(run.slice(i)))offer(n,{c:s.c+.5,p:s.p,same:s.same})
      // 끝에 붙는 한 글자 (청소기의 기, 학생용의 용)
      const last=s.p.at(-1)
      if(last&&last[2]===1&&(i+1===n||tails.has(run.slice(i+1)))){
        const h=own(d.suf,run[i])?d.suf[run[i]]:''
        if(h||d.after.includes(run[i]))offer(i+1,{c:s.c+1.3,p:h?[...s.p,[i,i+1,2,h]]:s.p,same:s.same})
      }
    }
    const r=best[n]
    base.debug?.('조각: '+run+' '+JSON.stringify(best.map(v=>v&&[v.c,v.p.length,v.same])))
    if(!r||r.same!==1||r.p.length<2||!r.p.some(v=>v[2]))return
    return r.p.filter(v=>v[2])
  }
  /** 이어 붙인 말의 조각으로 써도 되는 낱말 */
  const strong=w=>strongs.has(w)&&!weak.has(w)
  /** 청소용의 용, 학교별의 별 */
  const suffix=(c,at,h)=>base.part(c,h,h)?make(c,at,h,.95,[[h,[],d.oneGloss[c+h]||'']],'뒤에 붙는 말'):null

  const run=/[가-힣]+/gu
  /**
   * 한 덩어리의 글을 읽는다.
   * hits: 원래 엔진이 찾은 낱말. page: view()로 만든 글 전체의 문맥 (없으면 이 글만 본다)
   */
  function read(x,hits,page){
    doubt=false
    const T=tokens(x),D=page?page.vector:V.docVector([[T,1]]),out=[],at=new Map(),taken=[]
    for(const h of hits){
      // 한자를 괄호에 적어 준 말, 띄어 쓴 말은 그대로 둔다
      if(h.basis==='한자 병기'||h.origin&&HANJA.test(x.slice(h.end,h.end+3))||x.slice(h.start,h.end)!==h.word){out.push(h);taken.push([h.start,h.end])}
      else at.set(h.start,h)
    }
    const heads=new Map()
    for(let i=0;i<T.a.length;i++)if(!heads.has(T.a[i]))heads.set(T.a[i],T.id[i])
    run.lastIndex=0
    const spans=[]
    let m
    while((m=run.exec(x)))spans.push([m[0],m.index])
    /** 낱말 하나를 저울질한다. 못 쓰면 null, 순우리말이면 'native' */
    function judge(w,a,tail,old,near,mid){
      V.features(x,T,a,a+w.length,tail,D,f)
      if(!mid&&!tail&&verbal(x,a,a+w.length,w))return null
      const pr=mid||joined(w,tail)?1:fits(w,tail)
      if(pr<.5)return null
      const s2=own(SENSE,w)?weigh(w,x,T,a,a+w.length,near,old,undefined,tail):undefined
      let origin,p=1,basis='글 전체 문맥'
      if(s2){origin=s2.names[s2.best];p=s2.p[s2.best]}
      else if(old?.origin){origin=old.origin;p=old.provisional?.9:1;basis=old.basis}
      else origin=known(w)?.origin
      if(origin===undefined)return null
      if(origin===''||d.mute.includes('|'+w+':'+origin+'|'))return 'native'
      if(!colour(w,origin))return null
      const same=old&&old.origin===origin,choices=old?old.choices:base.senses?.(w)
      const r=make(w,a,origin,p*Math.min(1,pr+.15),choices,same&&!old.provisional?old.basis:basis)
      if(same&&old.gloss)r.gloss=old.gloss
      if(!r.gloss)r.gloss=known(w)?.gloss||''
      if(r.choices.length===1&&!r.choices[0][2]&&r.choices[0][0]===origin)r.choices=[[origin,r.choices[0][1],r.gloss]]
      if(same&&old.clue&&!r.provisional)r.clue=old.clue
      return r
    }
    for(const [s,a] of spans){
      const n=s.length
      if(taken.some(([l,r])=>l<a+n&&r>a)){for(const [k,h] of at)if(k>=a&&k<a+n&&!taken.some(([l,r])=>l<h.end&&r>h.start))out.push(h);continue}
      const near={agree:page?.agree,page:page?.ids,lesson:page?.lesson},old=at.get(a)
      // 앞에서부터 가장 긴 낱말
      let found=null
      // 120여 명을 붙여 쓴 '120여명'
      if(n>1&&s[0]==='여'&&own(UNIT,s[1])&&/[0-9십백천만억] ?$/.test(x.slice(Math.max(0,a-2),a))){
        for(const [i,h] of [[0,'餘'],[1,UNIT[s[1]]]])if(h!=='·'&&base.part(s[i],h,h))out.push(make(s[i],a+i,h,.95,[[h,[],d.oneGloss[s[i]+h]||'']],'글 전체 문맥'))
        continue
      }
      for(let k=Math.min(n,9);k>1&&!found;k--){
        const w=s.slice(0,k),tail=s.slice(k),is=old&&old.word===w
        if(plainWords.has(w)&&(!tail||tails.has(tail)||ENDS.test(tail))){found='native';break}
        if(vetoed(w,tail)){found='native';break}
        if(!is&&(k===n&&GLUED.test(x[a-1]||'')&&tails.has(w)||weak.has(w)||!own(LEX,w)&&!own(SENSE,w)&&!longs.has(w)||tail&&!tails.has(tail)&&!ENDS.test(tail)&&!joined(w,tail)))continue
        found=judge(w,a,tail,is?old:undefined,near)
      }
      if(!found&&!old&&n>2)for(let k=Math.min(n-1,8);k>1&&!found;k--){
        const w=s.slice(0,k),tail=s.slice(k)
        if(!ENDS.test(tail)&&!tails.has(tail)&&!joined(w,tail)||weak.has(w)||own(LEX,w)||own(SENSE,w)||!known(w))continue
        found=judge(w,a,tail,undefined,near)
      }
      let end=a
      if(found&&found!=='native'){
        out.push(found);end=found.end
        // 보물+지도: 앞말 뒤에 토씨가 아닌 낱말이 이어 붙은 자리
        const rest=x.slice(end,a+n)
        if(rest.length>1&&!isTail(rest)&&!ENDS.test(rest)&&!joined(found.word,rest)){
          const parts=compound(s)
          if(parts&&parts[0][0]===0&&a+parts[0][1]===found.end)for(const [i,j,kind,h] of parts.slice(1)){
            const r=kind===2?suffix(s[i],a+i,h):judge(s.slice(i,j),a+i,s.slice(j),at.get(a+i)?.word===s.slice(i,j)?at.get(a+i):undefined,near,true)
            if(r&&r!=='native'){if(kind!==2)r.basis='붙여 쓴 말';out.push(r);end=r.end}
          }
        }
      }
      else if(found)end=a+n
      // 붙여 쓴 말의 뒤쪽
      if(end===a){
        const e=numeral(s,a)||verbOf(x,T,a,s,D,near,verb.has(heads.get(a))?s[0]+'하':'')||single(x,T,a,s,D,near)
        if(e){out.push(e);end=e.end}
      }
      let more=false
      if(old&&!old.origin&&end===a)out.push(old)
      for(const [k,h] of at)if(k>=Math.max(end,a+1)&&k<a+n){
        const r=judge(h.word,k,x.slice(h.end,a+n),h,near,true)
        if(r&&r!=='native'){out.push(r);more=true}
        else if(!h.origin)out.push(h)
      }
      if(end===a&&!more){
        const parts=compound(s)
        if(parts)for(const [i,j,kind,h] of parts){
          if(kind===2){const r=suffix(s[i],a+i,h);if(r)out.push(r);continue}
          const r=judge(s.slice(i,j),a+i,s.slice(j),undefined,near,true)
          if(r&&r!=='native'){r.basis='붙여 쓴 말';out.push(r)}
        }
      }
    }
    return out.sort((p,q)=>p.start-q.start)
  }

  /** 화면 전체의 문맥. parts: [[글, 무게], …] */
  function view(parts,lesson=false){
    const list=parts.filter(([t])=>t).map(([t,w])=>[typeof t==='string'?tokens(t):t,w]),ids=new Set()
    for(const [T] of list)for(const i of T.id)if(i)ids.add(i)
    return {vector:V.docVector(list),ids,agree:null,lesson}
  }
  /** 같은 화면에서 확실해진 낱말의 뜻과, 그 낱말들이 쓰는 한자를 모은다 */
  function agree(hitsList){
    const sum=new Map(),chars=new Map(),words=new Map()
    for(const hits of hitsList)for(const h of hits){
      if(!h.origin||h.word.length!==h.origin.length)continue
      if((h.p??(h.provisional?.6:1))<.88)continue
      let s=sum.get(h.word);if(!s)sum.set(h.word,s=new Map())
      s.set(h.origin,(s.get(h.origin)||0)+1)
      for(let k=0;k<h.word.length;k++){
        const c=h.origin[k]
        if(c==='·')continue
        const key=h.word[k]+c;let q=chars.get(key);if(!q)chars.set(key,q=new Set());q.add(h.word)
      }
    }
    for(const [k,s] of sum){
      const r=[...s].sort((a,b)=>b[1]-a[1])
      if(r.length===1||r[0][1]>=3*r[1][1])words.set(k,[r[0][0],Math.min(3,1.8+.4*r[0][1])])
    }
    return {words,chars}
  }
  /** 문맥이 전혀 없을 때 가장 흔한 뜻 */
  function usual(w){
    const m=own(SENSE,w)?SENSE[w]:undefined
    if(!m)return
    let best=-1
    m[0].forEach((h,i)=>{if(h&&(best<0||m[2][i]>m[2][best]))best=i})
    return best<0?undefined:m[0][best]
  }
  return {read,view,agree,usual,tokens,V,lex:LEX,extraOf,known,get doubt(){return doubt}}
}
