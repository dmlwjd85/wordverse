import raw from './data/lens-words.json?raw'
import {recommend} from './recommend'

let native:Set<string>|undefined
function known(word:string){
  native??=new Set<string>(JSON.parse(raw))
  if(native.has(word))return true
  return recommend(word).some(h=>h.word===word && h.start===0)
}
export function needsSecondRead(input:string){
  return input.length<=42 && /^[가-힣 ]+$/.test(input) && !recommend(input).length &&
    input.split(/ +/).some(w=>w.length>=3 && w.length<=12 && !known(w))
}

// Compare two actual readings of the same pixels. Keep numbers, boundaries,
// known words and all ambiguous alternatives as originally read.
export function compareReadings(first:string,second:string){
  if(first===second || first.length!==second.length || !needsSecondRead(first))return first
  const diff=[...first].flatMap((v,i)=>v===second[i]?[]:[i])
  if(diff.length!==1)return first
  const i=diff[0]
  if(!/[가-힣]/.test(first[i])||!/[가-힣]/.test(second[i]))return first
  const start=first.lastIndexOf(' ',i)+1
  const end=first.indexOf(' ',i)
  const word=first.slice(start,end<0?undefined:end)
  if(word.length<3||word.length>12||known(word))return first
  const a=first.charCodeAt(i)-0xac00,b=second.charCodeAt(i)-0xac00
  const onset=(v:number)=>Math.floor(v/588)
  const vowel=(v:number)=>Math.floor(v/28)%21
  // One whole syllable may differ. Only combine initials and finals when
  // the two readings agree on their vowel; never generate arbitrary edits.
  if(vowel(a)!==vowel(b))return first
  const matches=new Set<string>()
  for(const x of [a,b])for(const y of [a,b]){
    const ch=String.fromCharCode(0xac00+onset(x)*588+vowel(a)*28+y%28)
    if(ch===first[i])continue
    const candidate=word.slice(0,i-start)+ch+word.slice(i-start+1)
    if(known(candidate))matches.add(candidate)
  }
  return matches.size===1?first.slice(0,start)+[...matches][0]+first.slice(start+word.length):first
}
