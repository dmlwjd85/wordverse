// Keep suggestions separate from confirmed colours and evidence-only evaluation.
import { general,canRead,neighbour } from './general'
import { news } from './news'
import { createIndex, terms as base, clues, toReadingTerms, type Hit } from './index'
import { model } from './v2'
import { prepareRanker } from './ranker'
import raw from './data/recommend21.json?raw'

const copy:typeof base=Object.create(null)
for(const [word,[refs,choices,flags]] of Object.entries(base))copy[word]=[refs,choices.slice(),flags]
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
const joined={...general,...Object.fromEntries(
  ['주식매매','신문기사','경제신문','개인투자자','기관투자자','증권계좌','현재기온','기준금리'].map(w=>[w,true]))}
const dict=createIndex(copy,localClues,{entries:joined,canRead})
dict.installModel(model)
export const {choicesFor,terms}=dict
let ranker:ReturnType<typeof prepareRanker> | undefined
function suggest(hit:Hit,left:string,right:string) {
  const options=choicesFor(hit.word)
  if (!options.length) return
  let best=options[0]
  let basis='사전 후보'
  if(general[hit.word]){
    const match=neighbour(hit.word,left,right)
    best=options.find(v=>v.origin===match)??best
    basis=match?'주변 표현':'일반 사전 후보'
  } else if(hit.choices.length>1 && !news[hit.word]) {
    ranker ??= prepareRanker(JSON.parse(raw))
    const ranked=ranker.rank(hit.word,left,right)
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
export function recommend(text:string, lookup=false) {
  const hits=dict.analyze(text,suggest)
  // Standalone dictionary queries may be suppressed as native grammatical forms in prose.
  const word=text.trim()
  if(lookup && /^[가-힣]+$/.test(word) && terms[word] && hits[0]?.word!==word){
    const start=text.indexOf(word)
    const hit:Hit={word,start,end:start+word.length,at:[...word].map((_,i)=>start+i),choices:terms[word][1]}
    suggest(hit,'','')
    return [hit]
  }
  return hits
}

export function recommendedLine(text:string) {
  return toReadingTerms(text,recommend(text))
}
