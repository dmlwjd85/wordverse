import {meaningOrder} from './rarity'
import { dictionaryEntries } from '../malbitFeed'
import {malbitKey} from '../malbitKeys'
import {part} from './index'
import {choicesFor,terms} from './recommend'

export const names=Object.keys(terms).sort((a,b)=>a.localeCompare(b,'ko'))
export type ReadKey={key:string,hun:string,sound:string,root:string,grade:number}
type Pick=ReturnType<typeof choicesFor>[number]
export type Saved={word:string,choice:Pick}

const forms=(v:string)=>v.normalize('NFC').replace(/[牀為敎强眞]/gu,c=>malbitKey('',c))
const hanja=/^[㐀-鿿豈-﫿]+$/u
function candidates(w:string){
  return terms[w]?.[1]||[]
}
export function includesSound(w:string,h:string,match:ReadKey) {
  return [...w].some((c,i)=>c===match.sound && malbitKey(c,h[i])===match.key && part(c,h[i],h)?.meaning===match.hun)
}
// A sound may have several roots with the same grade. Keep each identity.
let keys:ReadKey[]|undefined
export function clearIndex(){keys=undefined}
export function readingIndex(){
  if(keys)return keys
  const result=new Map<string,ReadKey>()
  for(const [k,v] of dictionaryEntries()){
    const sound=k[0],root=k[1],key=malbitKey(sound,root),hun=part(sound,root)?.meaning??v.hun
    result.set(key+':'+hun,{key,hun,sound,root,grade:v.grade})
  }
  // Only the roots with contextual hun overrides can create extra rows.
  for(const w of names)for(const [h] of candidates(w)){
    if(!/[利球候射科搏拍故炎切公電章薄肉金]/u.test(h))continue
    for(let i=0;i<w.length;i++){
      if(!/[利球候射科搏拍故炎切公電章薄肉金]/u.test(h[i]))continue
      const key=malbitKey(w[i],h[i]),hun=part(w[i],h[i],h)?.meaning
      const base=part(w[i],h[i])?.meaning
      const entry=result.get(key+':'+base)
      if(entry&&hun&&base!==hun)result.set(key+':'+hun,{...entry,hun})
    }
  }
  keys=[...result.values()].sort((a,b)=>a.grade-b.grade||(meaningOrder(a.key)??Infinity)-(meaningOrder(b.key)??Infinity)||a.hun.localeCompare(b.hun,'ko'))
  return keys
}
function labelMatch(x:ReadKey,text:string){
  const label=x.hun.replace(/\s/g,'')
  if(label+x.sound===text)return true
  if(x.key==='연燃'&&text==='불사를연')return true
  if((x.key==='박拍'||x.key==='박搏')&&text==='칠박')return true
  const parts=/^([^()]+)\(([^()]+)\)$/.exec(label)
  return !!parts&&(text===parts[1]+x.sound||(parts[2]!=='다른글자꼴'&&text===parts[2]+x.sound))
}
export function matchesFor(q:string) {
  const text=forms(q.replace(/\s/gu,''))
  if(!text)return []
  return readingIndex().filter(x=>text===x.sound||text===x.root||labelMatch(x,text))
}
// An unspaced headword can also spell a Hanja label, e.g. 일사 / 일 사.
// Keep all senses of the exact word unless the reader requests the label.
export function isRootQuery(raw:string,keys:ReadKey[]){
  const value=raw.normalize().trim()
  if(terms[value])return false
  const q=value.replace(/\s/g,'')
  return keys.length>0&&keys.every(k=>labelMatch(k,q))
}
export function searchWords(raw:string,match?:ReadKey) {
  const q=forms(raw.replace(/\s/gu,''))
  const chinese=hanja.test(q)
  const rows=match?names.filter(w=>w.includes(match.sound)&&candidates(w).some(([h])=>includesSound(w,h,match)))
    :chinese?names.filter(w=>candidates(w).some(([h])=>forms(h).includes(q)))
    :names.filter(w=>w.includes(q))
  if(!q)return rows
  const score=(w:string)=>w===q || chinese&&candidates(w).some(([h])=>forms(h)===q)?0:
    w.length*4+(candidates(w).length===1?0:2)+(terms[w][0].length?0:1)
  const ranked=rows.map(w=>[w,score(w)] as const).sort((a,b)=>a[1]-b[1])
  return ranked.map(r=>r[0])
}
export function filteredChoices(word:string,raw:string,active?:ReadKey){
  const q=forms(raw.replace(/\s/g,''))
  return choicesFor(word).filter(v=>active?includesSound(word,v.origin,active):!hanja.test(q)||forms(v.origin).includes(q))
}
export function links(w:string,h:string,index:number,limit=5){
  const c=w[index],root=h[index],hun=part(c,root,h)?.meaning
  if(!hun)return []
  const target={key:malbitKey(c,root),hun,sound:c,root,grade:0}
  const list:Saved[]=[]
  for(const word of searchWords(c,target)){
    if(word===w||word.length<2)continue
    const choice=choicesFor(word).find(v=>v.gloss&&includesSound(word,v.origin,target))
    if(choice)list.push({word,choice})
    if(list.length>=limit)break
  }
  return list
}
// The sentence reader may use a fuller explanation than the headword.
export function senseIndex(rows:Pick[],origin?:string,gloss=''){
  const exact=rows.findIndex(v=>v.origin===origin&&v.gloss===gloss)
  if(exact>=0)return exact
  const clue=origin==='反射'?/자극|파동/:origin==='分子'?/분수|물질/:origin==='機關'?/조직/:null
  const topic=clue?.exec(gloss)?.[0]
  const close=rows.findIndex(v=>v.origin===origin&&v.gloss&&
    (gloss.startsWith(v.gloss.replace(/[.]$/,''))||!!topic&&v.gloss.includes(topic)))
  return close>=0?close:Math.max(0,rows.findIndex(v=>v.origin===origin))
}
// Store only a registered spelling, origin and variant within that origin.
// Multiple concepts (e.g. 分子) must not overwrite one another.
export function identity(word:string,v:Pick){
  const same=choicesFor(word).filter(a=>a.origin===v.origin)
  const which=same.findIndex(x=>x.gloss===v.gloss)
  return JSON.stringify([word,v.origin,Math.max(0,which)])
}
export function savedItem(key:string):Saved|undefined{
  try{
    const [word,origin,variant]=JSON.parse(key)
    if(typeof word!=='string'||!Object.hasOwn(terms,word)||typeof origin!=='string'||!Number.isSafeInteger(variant))return
    const choice=choicesFor(word).filter(v=>v.origin===origin)[variant]
    if(choice&&identity(word,choice)===key)return {word,choice}
  }catch{ /* Ignore malformed storage for this device. */ }
}
export function notebook(getStorage?:()=>Storage){
  const name='bichum.senses.24'
  let store:Storage|undefined
  const items=new Set<string>()
  try{
    store=getStorage?.()
    const data=JSON.parse(store?.getItem(name)||'[]')
    if(Array.isArray(data))for(const k of data)if(typeof k==='string'&&savedItem(k))items.add(k)
  }catch{store=undefined}
  return {
    items,
    get permanent(){return !!store},
    toggle(key:string){
      if(!savedItem(key))return
      if(items.has(key))items.delete(key)
      else items.add(key)
      try{if(items.size)store?.setItem(name,JSON.stringify([...items]));else store?.removeItem(name)}
      catch{store=undefined}
    }
  }
}
