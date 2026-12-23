import { detailedOptions,refine25 } from './context25'
import {edition,enrich,finalizeReadings} from './edition24'
import {reflow} from './spacing'
// Keep suggestions separate from confirmed colours and evidence-only evaluation.
import { extraSenses,profile,rerank,type PageContext } from './context22'
import { general,canRead,neighbour } from './general'
import { educationIndex } from './education'
import { news } from './news'
import { createIndex, terms as base, clues, toReadingTerms, type Hit } from './index'
import { model } from './v2'
import { prepareRanker } from './ranker'
import raw from './data/recommend21.json?raw'

const copy:typeof base=Object.create(null)
for(const [word,[refs,choices,flags]] of Object.entries(base))copy[word]=[refs,choices.slice(),flags]
// Keep the suggestion and the alternate-sense list in sync without editing the base dictionary.
const senses:Record<string,string>={有利:'조건이나 상황이 이롭거나 도움이 되는 것.',遊離:'서로 이어져 있던 것이 따로 떨어지는 것.',琉璃:'창문이나 컵을 만드는 데 쓰는 투명하고 단단한 물질.'}
copy['유리'][1]=copy['유리'][1].map(([h,topics,gloss])=>[h,topics,senses[h]||gloss])
const localClues={...clues}
for(const [word,entries] of Object.entries(news)){
  const extra=entries.map(([origin,topic,definition])=>[origin,[topic],definition] as [string,string[],string])
  const known=copy[word]?.[1].filter(([h])=>!extra.some(v=>v[0]===h))??[]
  copy[word]=[copy[word]?.[0]??[],[...extra,...known],entries.length>1?1:0]
  const rules=entries.flatMap(([h,,g,cue])=>cue?[[h,cue,g] as [string,string,string]]:[])
  if(rules.length)localClues[word]=[...rules,...(clues[word]??[])]
}
for(const [word,rows] of Object.entries(general)){
  if(copy[word])throw Error('Duplicate supplemental term: '+word)
  copy[word]=[[],rows.map(([root,definition])=>[root,['일반 어휘'],definition]),rows.length>1?1:0]
}
enrich(copy)
const joined={...general,...edition.add,...Object.fromEntries(Object.keys(news).filter(w=>w.length>=3).map(w=>[w,true]))}
const dict=createIndex(copy,localClues,{entries:joined,canRead:(w,s,t,i,j)=>!edition.add[w]?.[5]&&canRead(w,s,t,i,j)})
dict.installModel(model)
for(const [w,rows] of Object.entries(extraSenses))for(const [h,t,g] of rows){
  if(!copy[w][1].some(entry=>entry[0]===h)){
    copy[w][1].push([h,[t],g])
    copy[w][2]=1
  }
}
finalizeReadings(copy)
// Keep the model inventory distinct from menu entries and their extra senses.
export const rankingTerms=dict.terms
const education=educationIndex(rankingTerms)
export const terms=education.terms
// Location lookup can show the written origin without inventing a grade for 邱.
// Keep this display-only variant out of the ranker's approved reading table.
const city:Hit['choices'][number]=['大邱',['지명'],'우리나라 영남 내륙에 있는 광역시.']
const originalCity=terms['대구']
terms['대구']=[originalCity[0],[...originalCity[1],city],1]
const ancient:Hit['choices'][number]=['夫餘',['역사'],'고대에 만주 일대에 있었던 나라.']
const originalAncient=terms['부여']
if(!originalAncient[1].some(([h])=>h===ancient[0]))terms['부여']=[originalAncient[0],[...originalAncient[1],ancient],1]
export function choicesFor(word:string){
  const options=dict.terms[word]?dict.choicesFor(word):[]
  if(terms[word]!==dict.terms[word]){
    for(const [origin,topics,gloss] of terms[word][1]){
      if(!options.some(v=>v.origin===origin))options.push({origin,topics,gloss})
    }
  }
  if(word==='기관'&&options.some(a=>a.origin==='機關')&&!options.some(a=>a.origin==='機關'&&a.gloss.includes('조직'))){
    options.push({origin:'機關',topics:['사회'],gloss:'일정한 목적을 위해 일을 맡아 하는 조직이나 단체.'})
  }
  return detailedOptions(word,options)
}
let ranker:ReturnType<typeof prepareRanker> | undefined
function suggest(hit:Hit,left:string,right:string) {
  const options=dict.terms[hit.word]?dict.choicesFor(hit.word):choicesFor(hit.word)
  if (!options.length) return
  let best=options[0]
  let basis='사전 후보'
  if(edition.add[hit.word]){
    basis=edition.add[hit.word][3]?'사전 대조':'보충 어휘'
  } else if(general[hit.word]){
    const match=neighbour(hit.word,left,right)
    best=options.find(v=>v.origin===match)??best
    basis=match?'주변 표현':'일반 사전 후보'
  } else if(hit.choices.length>1 && !news[hit.word]) {
    ranker ??= prepareRanker(JSON.parse(raw))
    const ranked=ranker.rank(hit.word,left,right).filter(r=>options.some(v=>v.origin===r.origin))
    const first=ranked[0]
    best=options.find(v=>v.origin===first?.origin)??best
    // The margin is an internal score, never a percentage. Keep single-root
    // polysemy, short queries, and conflicting cases explicitly provisional.
    if(first && ranked.length>1 && first.exampleHits>=1 &&
       ranked.slice(1).every(v=>first.raw-v.raw>=11) &&
       options.filter(v=>v.origin===first.origin).length===1) {
      Object.assign(hit,{origin:best.origin,gloss:best.gloss,learned:true,basis:'예문 비교'})
      return
    }
    basis=first?.clue?'주변 표현과 예문':'용례와 사용 빈도'
  }
  Object.assign(hit,{origin:best.origin,gloss:best.gloss,provisional:true,basis})
}
export function recommend(text:string, lookup=false, context?:PageContext):Hit[] {
  if(/[\u200B\u2060\uFEFF\u00AD\u00A0\u2009\u202f\u3000]|[가-힣][ \t]+[가-힣]|유리한|인구밀도|세계여러나라/u.test(text)){
    const {line,restore}=reflow(text)
    if(line!==text)return analyzeLine(line,lookup,context).map(restore)
  }
  return analyzeLine(text,lookup,context)
}
function analyzeLine(text:string,lookup:boolean,context?:PageContext):Hit[]{
  const hints=context??(text.length>=40 && /[.?!。\n]/.test(text)?{levels:[profile(text)]}:undefined)
  const hits=education.apply(text,dict.analyze(text,suggest,(h,l,r)=>rerank(h,l,r,hints,text)),hints)
  // Standalone dictionary queries may be suppressed as native grammatical forms in prose.
  const word=text.trim()
  if(lookup && /^[가-힣]+$/.test(word) && terms[word] && hits[0]?.word!==word){
    const start=text.indexOf(word)
    const hit:Hit={word,start,end:start+word.length,at:[...word].map((_,i)=>start+i),choices:terms[word][1]}
    suggest(hit,'','')
    return [hit]
  }
  for(const hit of hits)if(hit.word==='대구'||hit.word==='부여'){
    const variant=hit.word==='대구'?city:ancient
    hit.choices=terms[hit.word][1]
    const right=text.slice(hit.end,hit.end+15)
    if(/^\s*[（(]([^()（）]+)[)）]/.exec(right)?.[1]===variant[0]){
      Object.assign(hit,{origin:variant[0],gloss:variant[2],basis:'한자 병기',provisional:true})
    }
  }
  return refine25(text,hits,context)
}

export function recommendedLine(text:string) {
  return toReadingTerms(text,recommend(text))
}
