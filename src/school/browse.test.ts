import {startFeed} from '../malbitFeed'
import {beforeAll} from 'vitest'
beforeAll(()=>startFeed(false))
import {it,expect} from 'vitest'
import {isRootQuery,readingIndex,names,matchesFor,links,filteredChoices,searchWords,identity,senseIndex,savedItem,notebook} from './browse'
import {recommend,choicesFor} from './recommend'

it('finds the appropriate character with or without spaces in its Korean name',()=>{
  expect(matchesFor('수').length).toBeGreaterThan(10)
  expect(matchesFor('물 수')).toEqual(matchesFor('물수'))
  expect(matchesFor('물 수')).toEqual(matchesFor('水'))
  for(const [label,origin] of [['물 수','水上'],['받을 수','受賞']]){
    const root=matchesFor(label)[0]
    expect(searchWords(label,root)).toContain('수상')
    const rows=filteredChoices('수상',label,root)
    expect(rows.some(r=>r.origin===origin)).toBe(true)
    expect(rows.every(r=>r.origin.startsWith(origin[0]))).toBe(true)
  }
  expect(searchWords('有利')[0]).toBe('유리')
  expect(filteredChoices('유리','有利').every(v=>v.origin==='有利')).toBe(true)
})
it('uses the contextual reading for related words',()=>{
  const cards=links('유리','有利',1)
  expect(cards.map(c=>c.word)).toContain('금리')
  expect(cards.map(c=>c.word)).not.toContain('예리')
  expect(searchWords('이로울 리',matchesFor('이로울 리')[0])).not.toContain('예리')
})
it('preserves the exact selected sense on the same device, without retaining sentences',()=>{
  let value=''
  const get=():Storage=>({length:0,key:()=>null,clear:()=>{value=''},getItem:()=>value,setItem:(_:string,v:string)=>{value=v},removeItem:()=>{value=''}})
  const book=notebook(get)
  for(const [sentence,word,keyword] of [
    ['무릎 반사는 신경과 관계있다.','반사','자극'],
    ['거울에서 빛의 반사를 관찰한다.','반사','파동'],
    ['정부 기관에서 발행한 문서','기관','조직'],
    ['분모와 분자를 비교했다.','분자','분수'],
    ['물 분자는 원자로 이루어져 있다.','분자','물질']
  ]){
    const hit=recommend(sentence,false).find(h=>h.word===word)!
    const rows=choicesFor(word)
    const key=identity(word,rows[senseIndex(rows,hit.origin,hit.gloss)])
    book.toggle(key)
    expect(savedItem(key)?.choice.gloss).toContain(keyword)
    expect(value).not.toContain(sentence)
  }
  const restored=notebook(get)
  expect(restored.items.size).toBe(5)
  for(const k of restored.items)restored.toggle(k)
  expect(value).toBe('')
  expect(notebook(get).items.size).toBe(0)
  const session=notebook(()=>{throw new Error('restricted')})
  expect(session.permanent).toBe(false)
  session.toggle('corrupt')
  expect(session.items.size).toBe(0)
  session.toggle([...book.items][0])
  expect(session.items.size).toBe(1)
})
it('keeps nature and combustion distinct when searching by the Korean name',()=>{
  const naturally=matchesFor('그럴 연').find(x=>x.root==='然')
  const burn=matchesFor('불사를 연').find(x=>x.root==='燃')
  expect(naturally).toBeDefined()
  expect(burn).toBeDefined()
  expect(searchWords('그럴 연',naturally)).toContain('자연환경')
  expect(searchWords('불사를 연',burn)).toContain('연소')
  expect(matchesFor('불사를 연').some(x=>x.root==='然')).toBe(false)
})

it('keeps exact words distinct from spaced Hanja labels in dictionary search',()=>{
  const keys=matchesFor('일사')
  expect(keys.some(k=>k.root==='事')).toBe(true)
  expect(isRootQuery('일 사',keys)).toBe(true)
  expect(isRootQuery(' 일사 ',keys)).toBe(false)
  expect(isRootQuery('물 수',matchesFor('물 수'))).toBe(true)
  expect(searchWords('일사')[0]).toBe('일사')
  expect(filteredChoices('일사','일사').map(c=>c.origin)).toContain('日射')
  const words=new Set(names)
  for(const k of readingIndex()){
    const query=k.hun.replace(/\s/g,'')+k.sound
    if(words.has(query))expect(isRootQuery(query,[k])).toBe(false)
  }
})

it('finds both spellings without merging distinct roots',()=>{
  expect(matchesFor('칠 박').map(k=>k.root)).toEqual(expect.arrayContaining(['拍','搏']))
  expect(matchesFor('손뼉 칠 박').map(k=>k.root)).toEqual(['拍'])
  for(const text of ['구실 세','세금 세','구실(세금) 세']) {
    expect(matchesFor(text).some(k=>k.root==='稅')).toBe(true)
  }
})
