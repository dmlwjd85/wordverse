import { expect, it, vi } from 'vitest'
import { analyze, choicesFor, clues, terms, schoolLine, sources } from './index'
import { approved, startFeed } from '../malbitFeed'

it('keeps context evidence local to each occurrence',()=>{
  const roots=(text:string,word:string)=>analyze(text).filter(h=>h.word===word).map(h=>h.origin)
  expect(roots('수상 스키 대회에서 수상했어요.', '수상')).toEqual(['水上','受賞'])
  expect(roots('수상한 사람이 나타났다.', '수상')).toEqual([])
  expect(roots('물이 증발했다. 화폐를 증발했다.', '증발')).toEqual(['蒸發','增發'])
  expect(roots('충분한 수면이 필요해요. 수면 위에 달이 비쳐요.', '수면')).toEqual(['睡眠','水面'])
  expect(roots('우리나라의 수도는 서울이다. 수도에서 물이 나온다.', '수도')).toEqual(['首都','水道'])
  expect(roots('아침에 기상했어요. 기상 예보를 확인했어요.', '기상')).toEqual(['起床','氣象'])
  expect(roots('친구에게 사과를 건넸어요. 잘못을 사과했어요.', '사과')).toEqual(['沙果','謝過'])
  expect(roots('분모와 분자를 이용해 분수를 나타내요. 공원 분수에서 물이 솟아요.', '분수')).toEqual(['分數','噴水'])
  expect(roots('소수는 약수가 두 개인 자연수예요. 0.25는 소수로 쓴 수예요. 소수 의견도 존중해요.', '소수')).toEqual(['素數','小數','少數'])
  expect(roots('할 수도 있어요.', '수도')).toEqual([])
  expect(roots('분수. 공원 분수에서 물이 솟아요.', '분수')).toEqual([undefined,'噴水'])
  expect(roots('소수', '소수')).toEqual([undefined])
  expect(analyze('분모와 분자. 물 분자가 운동한다.').filter(h=>h.word==='분자').map(h=>h.gloss?.split(' ')[0])).toEqual(['분수에서','물질의'])
  expect(roots('등차수열의 공차와 등비수열의 공비를 구한다.', '공비')).toEqual(['公比'])
  expect(roots('공비', '공비')).toEqual([undefined])
  expect(choicesFor('분자')).toHaveLength(2)
})

it('validates every public school entry and colours only approved syllables',async()=>{
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null,{status:204})))
  try { await startFeed() } finally { vi.unstubAllGlobals() }
  expect(Object.keys(terms)).toHaveLength(9196)
  let count=0
  for (const [word,[refs,items]] of Object.entries(terms)) {
    if(!items.length || !refs.every(n=>sources[n])) throw Error(word)
    for (const [origin,,gloss] of items) {
      if(origin.length!==word.length || /[㐀-鿿]/.test(gloss)) throw Error(word)
      for (const [i,h] of [...origin].entries()) if(h!=='·'&&!approved(word[i],h)) throw Error(word)
      count++
    }
    if (clues[word]?.some(([h])=>!items.some(v=>v[0]===h))) throw Error(word)
  }
  expect(count).toBe(11059)
  expect(schoolLine('분수')).toEqual([])
  expect(schoolLine('수영을 할 수 있어요.').map(t=>t.word)).toEqual(['수영'])
  expect(schoolLine('🌏 전자기 유도 현상을 관찰한다.')[0].parts.map(x=>x?.ch).join('')).toBe('전자기유도')
  expect(schoolLine('로그함수의 그래프를 그린다.')[0].parts.map(x=>x?.ch)).toEqual([undefined,undefined,'함','수'])
  expect(schoolLine('삼각함수의 그래프를 그린다.')[0].parts.map(x=>x?.key)).toEqual(['삼三','각角','함函','수數'])
})
