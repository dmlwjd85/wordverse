// Context evidence is bundled. No text is logged, persisted, or sent to a service.
import raw from './data/senses25.json?raw'
import lexicon from './data/expressions25.json?raw'
import topicText from './data/topics25.json?raw'
import source from './data/context22.json?raw'
import type {Hit} from './index'
import type {PageContext} from './context22'
import {printed} from './byline'
type Sense=[string,string,Record<string,number>]
type Rule=[string,string,string[],string]
type Item={origin:string,gloss:string,topics:string[]}
const rules:Record<string,Rule[]>=JSON.parse(lexicon)
const topics:Record<string,string[]>=JSON.parse(topicText)
const prior:Record<string,string>=JSON.parse(source).typical
const compiled=new Map(Object.entries(rules).map(([w,rows])=>[w,rows.map(([h,rx,labels,g])=>({h,re:new RegExp(rx,'gu'),labels,g}))]))
let data: Record<string,Sense[]>|undefined
const examples=(word:string)=>(data??=JSON.parse(raw) as Record<string,Sense[]>)[word]
const localTerms=new Map<string,string[]>()
for(const [label,keys] of Object.entries(topics))for(const key of keys){
 const head=key.slice(0,2)
 if(!localTerms.has(head))localTerms.set(head,[])
 if(!localTerms.get(head)!.includes(label))localTerms.get(head)!.push(label)
}
// Append only. The index of any saved variant must remain stable.
export function detailedOptions(w:string,options:Item[]){
 const known=new Set(options.map(o=>o.origin))
 const added=new Set(options.map(o=>o.origin+'|'+o.gloss))
 function add(h:string,g:string,t:string[]){
   if(!known.has(h)||added.has(h+'|'+g))return
   added.add(h+'|'+g);options.push({origin:h,gloss:g,topics:t})
 }
 for(const [h,,labels,g]of rules[w]??[])add(h,g,labels.length?labels:['문맥'])
 for(const [h,g]of examples(w)??[])add(h,g,['용례'])
 return options
}
const weak=new Set(['용례와 사용 빈도','주변 표현과 예문','일반 사전 후보','사전 후보','보충 어휘','사전 대조','본문의 용례','제목의 용례'])
const location=/경기|행정|지역|지방|시청|관광|시민|도시|공항|여행|서울|시내|시장|마을|국내|서귀포|한라산|인구|역사|자연|섬/
const usual:Record<string,string>={방향:'方向',여자:'女子',결론:'結論',반면:'反面',내용:'內容',정치권:'政治圈',확대:'擴大',전환:'轉換',최고:'最高',정부:'政府',시기:'時期',문장:'文章',진행:'進行',분류:'分類',기술:'技術',정책:'政策',대상:'對象',의견:'意見',기간:'期間',기본:'基本',대표:'代表',기회:'機會',기록:'記錄',교수:'教授',위치:'位置',사실:'事實',결과:'結果',현상:'現象',사례:'事例',기준:'基準',조건:'條件',학교:'學校',자신:'自身',결정:'決定',지속:'持續',평가:'評價',발표:'發表',설명:'說明',정리:'整理',이용:'利用',사용:'使用',역할:'役割',문제:'問題',조사:'調査',정보:'情報',공부:'工夫',공통:'共通',현재:'現在',자연:'自然',의미:'意味',사회:'社會',관찰:'觀察',관계:'關係',공식:'公式',조정:'調整',개인:'個人',감정:'感情',비교:'比較',일반:'一般',제시:'提示',방법:'方法',생활:'生活',지원:'支援',유지:'維持',활동:'活動',주의:'注意'}
const strong=new Set(['한자 병기','같은 글의 한자 병기','낱말의 쓰임','가까운 표현','주어와 목적어'])
const tokens=(s:string)=>s.match(/[가-힣]{2,}/gu)??[]
function domain(s:string,context?:PageContext){
 const totals=new Map<string,number>()
 const add=(token:string,value:number)=>{
  for(const label of localTerms.get(token.slice(0,2))??[])
   totals.set(label,(totals.get(label)??0)+value)
 }
 for(const key of new Set(tokens(s)))add(key,1)
 for(const layer of context?.levels.slice(0,3)??[]){
  let n=0
  for(const key of layer.keys()){if(++n>70)break;add(key,.14)}
 }
 const [a,b]=[...totals].sort((i,j)=>j[1]-i[1])
 return a&&a[1]>=1.95&&a[1]-(b?.[1]??0)>=.7?a[0]:''
}
function observations(l:string,r:string){
 const set=new Set<string>()
 for(const [side,parts]of [['L',tokens(l).reverse()],['R',tokens(r)]]as const){
  for(const [i,k]of parts.slice(0,8).entries()){
   set.add('*'+k.slice(0,2));if(!i)set.add(side+k.slice(0,2))
  }
 }
 return set
}
function refine(text:string,hit:Hit,context?:PageContext){
 const {word:w,start,end}=hit
 if(!hit.origin||strong.has(hit.basis??'')||printed(text.slice(end,end+44),hit.choices))return
 const patterns=compiled.get(w),rows=examples(w)
 if(!patterns&&!rows&&!usual[w]&&!prior[w])return
 const before=text.slice(Math.max(0,start-145,hit.prev??0),start).split(/[.?!。;\n]/u).pop()!
 const after=text.slice(end,Math.min(hit.next??text.length,end+145)).split(/[.?!。;\n]/u)[0]
 if(!before.trim()&&!after.trim())return
 const sentence=before+' '+after
 const label=patterns||usual[w]?domain(sentence,context):''
 const l=before.slice(-36),r=after.slice(0,36),window=l+w+r
 const canChange=((hit.prev===undefined&&hit.next===undefined)||['방향','정리','전신','시간','영향','당시'].includes(w))&&!!hit.provisional&&weak.has(hit.basis??'')
 const valid=(h:string)=>hit.choices.find(row=>row[0]===h)
 function choose(h:string,g:string,basis:string){
  const entry=valid(h)
  if(!entry||!g||hit.gloss===g&&hit.origin===h)return
  hit.origin=h;hit.gloss=g;hit.provisional=true;hit.basis=basis
  delete hit.learned;delete hit.clue
 }
 let best:{h:string,g:string,value:number,direct:boolean}|undefined
 for(const {h,g,re,labels}of patterns??[]){
  if(!valid(h))continue
  if(w==='공기'&&h==='空器'&&/(?:한|두|세|네)\s*공기(?:를\s*(?:마시|들이|마셔)|의\s*압력)/.test(window))continue
  if(w==='공기'&&h==='空氣'&&/밥(?:을)?\s*(?:한|두|세|네|반)\s*공기/.test(window))continue
  if(w==='보급'&&h==='普及'&&/군수|물자|식량|병참|탄약/.test(window))continue
  if(w==='부여'&&/부여(?:하|해|했|할|되|된|한|받|군|읍)|충남|충청남|백제|권리|권한|기회|부여\s*여행/.test(window))continue
  if(w==='세계'&&h==='世界'&&/족보|시조|왕실의\s*세계/.test(window))continue
  let direct=0
  for(const m of window.matchAll(re)){
   const d=Math.max(0,l.length-m.index-m[0].length,m.index-l.length-w.length)
   direct=Math.max(direct,8+Math.min(5,m[0].length)*.74-Math.min(6,d*.32))
  }
  const related=label&&labels.includes(label)
  if(!direct&&!related)continue
  if(!direct&&patterns&&patterns.filter(v=>v.h===h&&v.labels.includes(label)).length!==1)continue
  if(w==='정상'&&h==='頂上'&&/야구|축구|챔피언|우승|시리즈|결승|리그|선수권/.test(window)&&!labels.includes('스포츠'))continue
  if(w==='정상'&&labels.includes('스포츠')&&/정상(?:으로|적|화|\s*(회담|회의|통화))/.test(window))continue
  if(w==='정리'&&/다항식|동류항|항을|내림차순|오름차순/.test(window)&&labels.includes('교육'))continue
  if(w==='중심'&&/권을\s*중심|지역을\s*중심|지방을\s*중심/.test(window)&&!labels.includes('지리'))continue
  if(w==='대상'&&/수상|시상|대상을\s*(받|차지)|경연|대상을\s*타|공모전|금상/.test(window))continue
  if(w==='지구'&&/계획|지역|택지|지정|지구대/.test(window)&&h==='地球'&&!direct)continue
  if(w==='전기'&&/위인|일대기|전기와 후기|역사|작가|의 전기|독서|인생의 전기/.test(window)&&h==='電氣')continue
  if(w==='시도'&&h==='市道'&&/시도(?:를|하|했|한|할|해)/.test(window))continue
  if(w==='출연'&&/기금|기부|출자|재단에|출연금|억원/.test(window))continue
  if(w==='조선'&&/단군|요임금|왕검/.test(window)&&!re.source.includes('단군'))continue
  if(w==='시기'&&/시기[를가]\s*(놓|노리|가려|기다)|선망|질시|부러|시샘|모함/.test(window))continue
  if(w==='구조'&&h==='構造'&&/구조[를가]\s*(요청|기다|받|되)|난민|익사|구조대|소방|사고|조난|표류/.test(window))continue
  if(w==='국가'&&h==='國家'&&/불렀|취주|합창|국악대/.test(window))continue
  if(w==='역사'&&/정차|KTX|열차|기차|승강장|철도|전철|지하철/.test(window))continue
  if(w==='수원'&&/냇물|샘물|식수|수량|수도관|지하수|식수원|저수지|강물/.test(window))continue
  if(w==='기간'&&/기간\s*(시설|산업|망|통신|도로)/.test(window))continue
  if(w==='정도'&&h!==hit.origin&&hit.origin==='正道'&&!/어느|얼마|열|크기|수치|정도로|[0-9]/.test(window))continue
  if(w==='정도'&&/정도를 (?:걸|지키|따르)|정도에서 벗|도읍|수도|정도에 어긋|바른 길|도리|한양/.test(window))continue
  if(w==='대구'&&/생선|명태|탕을|물고기|대구법|비유|시어/.test(window))continue
  if(w==='천안'&&/천안통|불교|부처|육신통/.test(window))continue
  if(w==='회장'&&/개회|행사장|회장에 (?:들어|모인|모여)|회장 안/.test(window))continue
  if(w==='대상'&&/낙타|대상 무역|상인|비단길/.test(window))continue
  if(w==='시기'&&/시기와 질투|질투|시기(?:하|한|했|해)|기회|적절한 때|때를 (?:놓|기다)/.test(window))continue
  if(w==='기관'&&h==='機關'&&/내연|보일러|피스톤|엔진|세포|생물|감각|동력|호흡/.test(window))continue
  if(w==='국가'&&h==='國家'&&/제창|국가를 부르|국가가 울려|국가 연주/.test(window))continue
  if(w==='과정'&&h==='過程'&&/교육\s*과정|이수|수료|학위|석사|박사/.test(window))continue
  if(w==='반면'&&/바둑|장기판|그림판|절반|반쪽|검은색/.test(window))continue
  if(w==='방향'&&/향기|냄새|향수|악기|당악|타악|코끝/.test(window))continue
  if(w==='기술'&&h==='技術'&&/사료|역사책|기술을 (?:한|하)|서술/.test(window))continue
  if(w==='수원'&&h==='水原'&&/수원지|근원|동행|데리고|강의 수원|하천|사절/.test(window))continue
  if(!direct&&h!==hit.origin&&(!canChange||w==='경기'||w==='제주'||w==='수원'||w==='지방'||w==='이전'||w==='금강'||w==='시장'))continue
  if(h!==hit.origin&&!canChange)continue
  if(w==='명동'&&!location.test(window)&&!direct)continue
  const value=direct+(related?1.55:0)+(h===hit.origin ? .42 : 0)
  if(!best||value>best.value)best={h,g,value,direct:!!direct}
 }
 if(best&&best.direct)return choose(best.h,best.g,'연관 표현')
 const obs=observations(l,r)
 let first=0,second=0,selected:Sense|undefined
 for(const row of rows??[]){
  if(!valid(row[0]))continue
  let v=0
  for(const k of obs){
   const n=row[2][k]
   if(n)v+=(k[0]==='*'?1.1:1.75)*Math.min(3,Math.log2(1+n))
  }
  if(v>first){second=first;first=v;selected=row}else if(v>second)second=v
 }
 if(selected&&first-second>=2.6&&first>=3.6&&(selected[0]===hit.origin||canChange&&first>=7&&first-second>=5&&!!label)){
   if(!hit.clue&&!hit.learned)return choose(selected[0],selected[1],'뜻별 예문')
 }
 if(best&&(!hit.clue&&!hit.learned))
   return choose(best.h,best.g,'문장 분야')
 if(!canChange||hit.clue||hit.learned||sentence.trim().length<6||context?.encyclopedia)return
 if(!label)return
 const root=usual[w]??prior[w]
 const target=root&&valid(root)
 if(!target||root===hit.origin||w==='자연'||w==='정도'||w==='시기'||w==='기간'||w==='역사'||w==='국가'||w==='구조'||w==='관계')return
 // Don't let one distant word replace a strong local decision or an explicit spelling.
 if(!usual[w]&&(!['용례와 사용 빈도','일반 사전 후보'].includes(hit.basis??'')||first>0||!rows?.some(a=>a[0]===root)||rows.some(a=>a[0]===hit.origin)))return
 if(first<1.6&&!rows?.some(a=>a[0]===hit.origin))choose(root,target[2],'문장 기본 용례')
}
export function refine25(text:string,hits:Hit[],context?:PageContext){
 for(const hit of hits)refine(text,hit,context)
 return hits
}
