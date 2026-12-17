import { beforeAll, expect, it, vi } from 'vitest'
import { startFeed, approved } from '../malbitFeed'
import { analyze, schoolLine, terms } from './index'
import { enableV2 } from './v2'
import raw from './data/context-v2.json?raw'
import type { Model } from './model'

beforeAll(async()=>{
  vi.stubGlobal('fetch',vi.fn())
  try {
    await startFeed(false)
    expect(fetch).not.toHaveBeenCalled()
  } finally { vi.unstubAllGlobals() }
  enableV2()
  enableV2()
})
const roots=(s:string,w:string)=>analyze(s).filter(t=>t.word===w).map(t=>t.origin)

it('keeps all model roots in the approved dictionary and validates the new entries',()=>{
  const model:Model=JSON.parse(raw)
  expect(model.background).toBe(350000)
  expect(model.examples).toBe(12603)
  let n=0
  for (const [word,map] of Object.entries(model.features)){
    const roots=new Set(terms[word][1].map(row=>row[0]))
    for(const [key,[root,weight]] of Object.entries(map)){
      if(!roots.has(root)||!/^[가-힣]{2}$/.test(key)||!(weight>0))throw Error(word)
      n++
    }
  }
  expect(n).toBe(97201)
  for (const [word,extra] of Object.entries(model.extra)){
    for(const [h,gloss] of Object.entries(extra)){
      expect(terms[word][1].filter(row=>row[0]===h)).toHaveLength(1)
      if(/[㐀-鿿]/.test(gloss)||![...h].every((r,i)=>approved(word[i],r)))throw Error(word)
    }
  }
})

it('uses independent contextual clues at each occurrence, including in reading lines',()=>{
  const text='선수들이 강도 높은 훈련을 했다. 강철보다 합금의 강도가 높다. 은행 강도를 잡았다.'
  expect(roots(text,'강도')).toEqual(['強度','剛度','強盜'])
  expect(schoolLine(text).filter(t=>t.word==='강도').map(t=>t.parts[0]?.key)).toEqual(['강強','강剛','강強'])
  expect(roots('수상 스키 대회에서 수상했어요.','수상')).toEqual(['水上','受賞'])
  expect(roots('산 정상에 올랐다. 정상 수업을 했다.','정상')).toEqual(['頂上','正常'])
  expect(roots('발목 부상을 입었어요. 부상으로 상금을 받았어요.','부상')).toEqual(['負傷','副賞'])
})
it('keeps insufficient, repeated, contradictory or cross-sentence evidence neutral',()=>{
  for (const s of ['강도','강철 강철 강도','강철. 합금의 강도','선수 훈련 강철 합금 강도','강도 높은 훈련','강철 강도. 합금']) {
    expect(roots(s,'강도')).toEqual([undefined])
  }
  expect(roots('할 수도 있어요.','수도')).toEqual([])
  expect(roots('수상한 사람이 나타났다.','수상')).toEqual([])
  expect(roots('상품으로','상품')).toEqual([undefined])
})
