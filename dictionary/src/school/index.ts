import {wordHun} from './wordHun'
import { nativeUse } from './nearby'
import { additionalEnding } from './usage'
import { printed } from './byline'
import { contextMatcher, type Model } from './model'
import { collocations, matchPhrase } from './collocations'
import { additions } from './additions'
import { approved } from '../malbitFeed'
import meta from './data/index.json?raw'

type Variant = [origin:string, topics:string[], gloss:string]
type Term = [sources:number[], senses:Variant[], ambiguous:number]
export type Hit = {
  word:string; start:number; end:number; at:number[]; choices:Variant[]
  provisional?:boolean; basis?:string
  learned?:boolean; origin?:string; gloss?:string; clue?:string; prev?:number; next?:number
}
export const { sources, clues } = JSON.parse(meta) as {
  sources:[string,string,string][]; clues:Record<string,[string,string,string][]>
}
export const terms:Record<string,Term> = Object.create(null)
for (const raw of Object.values(import.meta.glob<string>('./data/terms-*.json', {
  query:'?raw', eager:true, import:'default',
}))) Object.assign(terms,JSON.parse(raw))

for(const [word,origin,topic,gloss,cue] of additions){
  const term=terms[word]
  if(!term[1].some(([h])=>h===origin)) term[1].unshift([origin,[topic],gloss])
  term[2]=1
  ;(clues[word]??=[]).push([origin,cue,gloss])
}

for (const [word, [extra]] of Object.entries(collocations)) {
  const term = terms[word]
  for (const [origin, gloss] of Object.entries(extra)) {
    if (!term[1].some(([h]) => h === origin)) term[1].push([origin, [], gloss])
  }
  term[2] = 1
}

// A separate index prevents opening the recommendation panel from changing
// scoring, the lesson dictionary or approved book colours in the host app.
export function createIndex(terms:Record<string,Term>, contextClues=clues,
  supplement?:{entries:Record<string,unknown>,canRead:(word:string,suffix:string,text:string,start:number,end:number)=>boolean}) {
  const clues=contextClues
  let infer: ReturnType<typeof contextMatcher> | undefined
  function installModel(model: Model) {
    if (infer) return
    for (const [word,extra] of Object.entries(model.extra)) {
      const term = terms[word]
      for (const [origin,gloss] of Object.entries(extra)) {
        if (!term[1].some(([h])=>h===origin)) term[1].push([origin,[],gloss])
      }
      term[2] = 1
    }
    for (const word of model.unresolved) terms[word][2] = 1
    infer = contextMatcher(model)
  }

  function schoolIndex() {
    const prefix = new Map<string,string[]>()
    const patterns = new Map<string,{h:string;gloss:string;re:RegExp}[]>()
    for (const name of Object.keys(terms)) {
      const key=name.slice(0,2)
      if (!prefix.has(key)) prefix.set(key, [])
      prefix.get(key)!.push(name)
      if (clues[name]) patterns.set(name, clues[name].map(([h, cue, gloss]) =>
        ({h, gloss, re: new RegExp(cue.replaceAll('_','\\s*'), 'gu')})))
    }
    for (const list of prefix.values()) list.sort((a,b) => b.length - a.length);
    // Test entire 어절 endings, so a known substring in a longer word is not enough.
    const particle = /^(?:들)?(?:은|는|이|가|을|를|의|에|와|과|도|만|로|씩|든|께|엔|란|랑|나|며|으로|에서|에게|부터|까지|보다|처럼|마다|하고|한테|뿐|으로서|으로써|에서부터|로부터|이나|이라도|으로부터|이자|이랑|로서|로써|조차|마저|밖에|대로|중|간)?(?:도|는|은|을|를|의|만|으로|까지)?$/u;
    const ending = /^(?:이라|이었|이며|이면|이다|이라고|라는|이란|라고|인데|입니다|입니다만|이었다|였다|예요|이에요|이야|인|인가|임|이었다고|이라는|이라면|이지만|이므로|이라고도|일까요|일까|일|이라고는|이죠|입니다만|이냐|이니|인지|이다가|이랍니다|이어서|이고|이어서|이기|이라서|한다|합니다|합니까|한다면|했|했어|했어요|했을|했다|했으며|했지만|했고|했나요|했습니다|된|될|됩니까|됩니다|된다|되어|됐어요|한|할|해|해요|해서|해도|해라|해줘|했더니|했는데|시킨|시켜|시켰다|시킨다|(?:하|되)(?:자|다|여|며|면|고|거나|면서|므로|는지|는|는가|는지|지|여서|기|기를|기도|는데|려고|겠습니다|시오|세요|여야|였어요|였으며|였습니다|였다|었다|었어요|었을|었습니다|었고|었으며|도록|지만|여도|여야|려면))$/u;
    const extraEnding = /^(?:들)?(?:이나마|이며|만으로는|만으로|만이|에다|에게는|에게도|에서만|에서는|에서도|에서부터|끼리|끼리의|끼리는|께서|만큼|만큼은|처럼|같이|라도|이라도|이라서|이니까|이요|이오|이지|이시다|이었습니다|이었던|였습니다|였던|니까|라서|여서|임을|으로나|에라도|인즉|야|다|라)$/u
    // Productive nominal forms in connected prose. Only use the extended
    // recognizer for recommendations, never for the original 2.0 evidence path.
    const inflected=/^(?:들)?(?:됐다|됐지만|됐는데|됐으나|됐으며|돼서|됐다고|됐고|됐던|했던|했을|하였고|하였던|하였으나|했다가|되었다가|했거나|하였으며|하였지만|했으나|되었고|했으므로|했으며|하시고|하셨다|했습니다만|는커녕|은커녕|이래요|래요|이시라며|이시라면|이시라고|이시니|(?:이|였|이었|이시|이셨)(?:었다|다|지만|었다고|고|고도|겠지|지|지요|냐|네|었지|는지|는지도|으며|거나|던|더라|던지|던지라|었다는|다는|어도|라면|었던|구나|군요|소|을까|음|음이|음에도)|(?:으로|에|에서|에게|한테|로|께|까지|부터|만으로|뿐|쯤)(?:도|나|라도|만큼은|만큼도|도요|부터는|부터가|다가|다|서도|서|서는|까지|조차|마저|만|야|인|으로|는|라면|론|이다|이더라)|(?:이?라(?:든지|든가|면|고도|고는)|이?든지|임에도|인지도|인지는|이기도|이란다|이다시피|들이야|만으론|님(?:은|이|도|을|의)?))$/u
    function findAt(text:string, start:number, extended=false): Hit | undefined {
      // Match two initial syllables to avoid a linear scan over hundreds of nouns.
      let second=start+1
      while (text[second]===' ') second++
      if (!text[second]) return
      for (const word of prefix.get(text[start]+text[second]) || []) {
        const added=!!supplement?.entries[word]
        // Do not consume neighbouring words to manufacture a new dictionary term.
        if (added && !text.startsWith(word,start)) continue
        let p = start; const at:number[] = [];
        for (const ch of word) {
          if (!added && word.length >= 3 && at.length) while (text[p] === ' ') p++;
          if (text[p] !== ch) break;
          at.push(p++);
        }
        if (at.length !== word.length) continue;
        if(extended && printed(text.slice(p,p+44),terms[word][1]))
          return {word,start,end:p,at,choices:terms[word][1]}
        const suffix = /^[가-힣]+/u.exec(text.slice(p))?.[0];
        if (suffix && !particle.test(suffix) && !ending.test(suffix) && !(infer && extraEnding.test(suffix)) && !(extended && (inflected.test(suffix)||additionalEnding(word,suffix)))) continue;
        if(extended && nativeUse(word,suffix??'',text.slice(Math.max(0,start-16),start),text.slice(p,p+22)))continue
        // When a noun also looks like a shorter noun plus a case marker, keep
        // the grammatical ending uncoloured in prose. Exact searches still work.
        if(added && !suffix && word.length>2 && /[이가도과의로인]$/.test(word)
          && terms[word.slice(0,-1)] && (start>0 || p<text.length))continue
        // A possessor plus 의 is a grammatical reading, not weak evidence for 儺儀.
        // Deliberate single-term lookup is handled by recommend(...,true) below.
        if(word==='나의'){
          const explicit=/^\s*[（(]儺儀[）)]/.test(text.slice(p,p+10))
          const ritual=suffix && (
            (/^(를|가|는|란|인|라고|라)$/.test(suffix) &&
             /(?:제주|풍속|역신|액막이|민속)[^.!?。\n]{0,12}$/.test(text.slice(Math.max(0,start-15),start))) ||
            /^(?:를|가|는|의|란|인|라고|라)[^.!?。\n]{0,9}(?:거행|행하|지내|지냈|제주|풍속|의식|역신|액막이|민속)/.test(text.slice(p,p+18)))
          if(!explicit&&!ritual)continue
        }else if (supplement && !supplement.canRead(word,suffix??'',text,start,p)) continue
        if (word==='매도' && !suffix && /^(?:\s+)(?:먼저\s+)?(?:맞|때리|들어)/.test(text.slice(p,p+12))) continue
        if (word==='수도' && /(?:일|했을|않을|얻을|없을|넘을|받을|할|볼|될|갈|올|질|줄|쓸|알|살|둘|낼|될|놓을|없을|있을|먹을|읽을) +$/.test(text.slice(0,start))) continue;
        if (word==='개인' && /(?:[0-9]|(?:^|[^가-힣])(?:한|두|세|네|다섯|여섯)) *$/.test(text.slice(0,start))) continue;
        // Time expressions and common endings are not the homophones in the lexicon.
        if (word==='동안' && !/얼굴|젊어|나이보다/.test(text.slice(Math.max(0,start-12),p+12))) continue;
        if (word==='수의' && !/수의사|수의학|동물|장례|수의계약|죄수/.test(text.slice(Math.max(0,start-12),p+12))) continue;
        if (word==='인지' && !/인지하|인지한|인지적|인지 ?능력|인지 과정|인지 발달|인지 기능|인지를/.test(text.slice(start,p+6))) continue;
        if (word==='보고' && !/보고를|보고하|보고했|보고서|보고해|보고한|보고한다|보고로|보고받|보고 드|결과 보고|보고도 받|보고가 올라/.test(text.slice(Math.max(0,start-4),p+6))) continue;
        // Do not colour the adjective 수상하다 as an award.
        if (word === '수상' && suffix && /^(한|하다|해|해서|했|하)/.test(suffix)
            && !/대회|공모전|상금|대상|우승|메달|영예|노벨|상[을이]|스키|시상식|수상자/.test(text.slice(Math.max(0,start-32),start))
            && !/^(?:했어요|했다|했습니다|하였다|하였습니다)$/.test(suffix)) continue;
        return {word, start, end:p, at, choices:terms[word][1]};
      }
    }
    const domainWords:Record<string,RegExp>={
      '수학':/함수|정수|방정식|도형|삼각형|분수|그래프|좌표|계산|수학|기울기|확률|미분|적분|다항식|각도/,
      '물리':/힘의|운동량|중력|물리|가속도|전압|전류|자석|에너지|파동|진동/,
      '화학':/화학|화합물|원소|원자|염기|촉매|산화|분자|수소|산소/,
      '식물':/나무|뿌리|꽃잎|줄기|식물|광합성/,
      '생명':/생명|세포|염색체|유전자|생물/,
      '천문':/천체|우주|태양|행성|은하|달의/,
      '언어':/문법|문장|낱말|음운|언어|단어|품사/,
      '문학':/소설|문학|작가|시인|작품|화자/,
      '역사':/고려 시대|조선 시대|왕조|왕권|삼국 시대|역사/,
      '경제':/경제|가격|수요|공급|시장|재화|환율|거래/,
      '정치':/국회|정부|선거|정치|대통령|정당/,
      '법률':/헌법|재판|법률|법원|법조문/,
      '음악':/연주|음악|악기|악보|박자|노래|선율/,
      '미술':/그림|미술|회화|작품|조각|화가/,
      '체육':/경기|체육|선수|스포츠|올림픽/,
      '정보·통신':/컴퓨터|프로그래밍|정보 통신|네트워크|소프트웨어|알고리즘/,
    };
    function choose(text:string, hit:Hit, left:number, right:number) {
      const {start,end,word,choices} = hit;
      const local = text.slice(left,right);
      const ranked: {score:number,origin:string,gloss:string,clue?:string}[] = [];
      for (const {h, gloss, re} of patterns.get(word)||[]) {
        let best = 0, clue;
        for (const m of local.matchAll(re)) {
          const a = left + m.index, b = a + m[0].length;
          // The last syllable of an adjective is not a standalone counter.
          if(word==='공기' && h==='空器' && /^(?:한|두|세|네)\s*공기/.test(m[0]) && a>0 && /[가-힣]/.test(text[a-1]))continue
          if (a >= start && b <= end) continue;
          // A case marker alone says nothing about which noun is meant.
          if (infer && choices.length>1 && a===start && b>end && particle.test(text.slice(end,b))) continue;
          const dist = Math.max(start-b, a-end, 0);
          if (dist > 12) continue;
          if (hit.next && b<=hit.next && a>=end && a-end>=hit.next-b) continue;
          if (hit.prev && a>=hit.prev && b<=start && start-b>a-hit.prev) continue;
          const score = (a === start ? 45 : 28) - 2*dist + Math.min(4,m[0].length);
          if (score>best) {best=score;clue=m[0]}
        }
        if (best) ranked.push({score:best,origin:h,gloss,clue});
      }
      ranked.sort((a,b)=>b.score-a.score);
      if (ranked.length && (!ranked[1] || ranked[0].score-ranked[1].score >= 2)) return ranked[0];
      // Explicit rules take precedence. Do not break a tie by inferring a topic.
      if (ranked.length) return {}
      const phrase = matchPhrase(word, text.slice(left,start), text.slice(end,right))
      if (phrase === null) return {}
      if (phrase) {
        const sense = choices.find(([root]) => root === phrase.origin)
        if (!sense) return {}
        return {...phrase, gloss: phrase.gloss || sense[2]}
      }
      if (infer && choices.length>1) {
        const evidence = infer(word,text.slice(left,start),text.slice(end,right))
        if (evidence === null) return {}
        if (evidence) {
          const sense = choices.find(([root])=>root===evidence.origin)
          // Do not infer a fine definition from Hanja alone.
          const rules = clues[word]?.filter(c=>c[0]===evidence.origin) ?? []
          if (!sense || rules.length>1 || ![...sense[0]].every((h,i)=>approved(word[i],h))) return {}
          return {...evidence,gloss:rules[0]?.[2] || sense[2]}
        }
      }
      // Compare independent domain cues only if they indicate exactly one sense.
      if (!infer && choices.length>1 && !patterns.has(word)) {
        const domain=choices.filter(c=>c[1].some(cat=>domainWords[cat]?.test(local)));
        if (domain.length===1) {
          const [origin,topics,gloss]=domain[0];
          const clue=topics.map(t=>domainWords[t]?.exec(local)?.[0]).find(Boolean);
          if(clue && !word.includes(clue)) return {origin,gloss,clue};
        }
      }
      if (choices.length===1 && !terms[word][2] &&
          (patterns.get(word)?.length || 0) < 2)
        return {origin:choices[0][0],gloss:choices[0][2]};
      return {};
    }
    function analyze(text:string, suggest?:(hit:Hit,before:string,after:string)=>void, refine?:(hit:Hit,l:string,r:string)=>void) {
      const hits:Hit[]=[];
      for (const m of text.matchAll(/[가-힣]+/gu)) {
        if (m.index < (hits.at(-1)?.end || 0)) continue;
        const hit=findAt(text,m.index,!!suggest);
        if (hit) hits.push(hit);
      }
      // Limit evidence to one sentence and the space between repeated occurrences.
      const last=new Map<string, Hit>();
      for (const hit of hits) {
        const prev=last.get(hit.word);
        if(prev){prev.next=hit.start;hit.prev=prev.end}
        last.set(hit.word,hit);
      }
      for (const hit of hits) {
        let l=hit.start,r=hit.end;
        const stop=(p:number)=>/[!?。;\n]/.test(text[p]) ||
          (text[p]==='.' && !(/[0-9]/.test(text[p-1]) && /[0-9]/.test(text[p+1])));
        while (l>Math.max(hit.prev||0,hit.start-34) && !stop(l-1)) l--;
        while (r<Math.min(hit.next||text.length,hit.end+34) && !stop(r)) r++;
        Object.assign(hit,choose(text,hit,l,r));
        const before=text.slice(l,hit.start), after=text.slice(hit.end,r)
        if (!hit.origin && suggest) suggest(hit,before,after)
        if (refine) refine(hit,before,after)
      }
      return hits;
    }

    return analyze
  }
  const analyze = schoolIndex()

  // A single origin can encode different concepts, e.g. a numerator or a molecule.
  function choicesFor(word:string) {
    return terms[word][1].flatMap(([origin, topics, gloss]) => {
      const rules = clues[word]?.filter(([h])=>h===origin) ?? []
      return rules.length ? rules.map(([, , explanation]) => ({origin, topics, gloss:explanation}))
        : [{origin, topics, gloss}]
    })
  }
  return {installModel,analyze,choicesFor,terms}
}

export const {installModel,analyze,choicesFor}=createIndex(terms)

export function part(ch:string, root:string, origin?:string) {
  if (!root || root==='·') return null
  const entry=approved(ch,root)
  if (!entry) return null
  const { hun, color } = entry
  const key=ch+root
  const meaning=wordHun(key,hun,origin)
  return {ch,key,meaning,color}
}

// Offsets refer to the original UTF-16 text, including spaces in compound terms.
export function schoolLine(text:string) {
  return toReadingTerms(text,analyze(text))
}
export function toReadingTerms(text:string,hits:Hit[]){
  return hits.flatMap(hit=>{
    if (!hit.origin) return []
    const word=text.slice(hit.start,hit.end)
    const parts=Array.from({length:word.length},(_,i)=>{
      const index=hit.at.indexOf(hit.start+i)
      const p=index<0 ? null : part(word[i],hit.origin![index],hit.origin)
      return p && {...p,links:[] as string[]}
    })
    if (!parts.some(Boolean)) return []
    return [{at:hit.start,word,parts,provisional:hit.provisional,definition:hit.gloss || '글자별 뜻을 살펴보세요.',suggested:true as const}]
  })
}
