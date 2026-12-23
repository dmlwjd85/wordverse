// General vocabulary is an offline lookup layer, not a change to approved grades.
import raw from './data/general.json?raw'
type Choice=[root:string,gloss:string,neighbours?:string[]]
const data=JSON.parse(raw) as {
  entries:Record<string,Choice[]>; whole:string[]; only:string[]; bare:string[]; pronouns:string[]
}
export const general=data.entries
const whole=new Set(data.whole)
const lookupOnly=new Set(data.only)
const bare=new Set([...data.bare,...data.pronouns])
// These everyday words have unrelated dictionary homographs. A missing native
// alternative must not turn a lone, rare Hanja entry into a positive match.
const needsEvidence:Record<string,RegExp>={
  가위:/가위라|가위라야|가위[ ](?:명작|최고)/,
  감자:/자본금|유상|무상|주식|주주|증자|결손|자본[ ]?감소/,
  가시:/거리|광선|범위|가시화|가시적|시야/,
  구두:/발표|계약|통보|진술|시험|경고|구두로|합의|설명/,
  사랑:/한옥|사랑방|안채|바깥채|사랑채/,
  제주:/해녀|감귤|제주(?:에|로|시|도|공항|항공|항구)|서귀포|한라산|제사|제례|차례상|제물|제주를[ ]?빚|제주를[ ]?따르/,
  여우:/배우|영화상|주연상|조연상/,
  사내:/사내[ ]?(?:규정|복지|게시판|행사|메일|교육|소식|방송|동호회|식당|이사)|회사[ ]?내/,
}
export function canRead(word:string,suffix:string,text:string,start:number,end:number){
  const evidence=needsEvidence[word]
  if(evidence){
    const local=text.slice(Math.max(0,start-20),start).split(/[.?!。\n]/).pop()!+
      text.slice(start,end+22).split(/[.?!。\n]/)[0]
    if(!evidence.test(local))return false
  }
  if(suffix){
    // A native noun may itself carry a particle (고양이 + 를).
    const surface=word+suffix
    if(whole.has(surface))return false
    if(suffix.length>1){
      const stem=surface.replace(/(?:으로부터|에서부터|에게서|에서는|에서도|에게|으로|에서|처럼|부터|까지|마저|조차|은|는|이|가|을|를|에|의|와|과|도|만|로)$/,'')
      if(stem.length>word.length && whole.has(stem))return false
    }
  }
  if(word==='삼성'&&/전자|회사|프로농구|그룹|농구|스포츠|선수|반도체|야구|구단|서울 삼성|라이온즈/.test(text.slice(Math.max(0,start-32),end+48)))return true
  if(word==='정교'&&/^(한|하|할|해|히|했|함)/.test(suffix))return true
  if(lookupOnly.has(word))return false
  return !!suffix || !bare.has(word)
}

// Prefer a neighbouring collocation over the frequency ordering. Neither is a verdict.
export function neighbour(word:string,left:string,right:string){
  const options=general[word]
  if(!options || options.length<2)return
  const context=[...left.matchAll(/[가-힣]+/g)].slice(-2).map(m=>m[0])
    .concat(right.match(/[가-힣]+/g)?.slice(0,3)??[])
  const matches=options.filter(([, ,signals])=>signals?.some(s=>
    context.some(w=>w===s || (w.startsWith(s) && /^(이|가|은|는|을|를|에|에서|의|도|와|과|로|으로)$/.test(w.slice(s.length))))))
  return matches.length===1?matches[0][0]:undefined
}
