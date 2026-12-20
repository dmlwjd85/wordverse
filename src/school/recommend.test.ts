import {effectiveOrigins} from './edition24'
import { extraSenses } from './context22'
import {it,expect,vi} from 'vitest'
import {recommend,terms,choicesFor,rankingTerms} from './recommend'
import {general} from './general'
import {news} from './news'
import {approved, startFeed} from '../malbitFeed'
import {analyze,terms as base} from './index'
import raw from './data/recommend21.json?raw'
import type {RankData} from './ranker'

it('always returns a registered suggestion, keeping the host and records separate',()=>{
  vi.stubGlobal('fetch',vi.fn())
  try {
    expect(base).not.toBe(terms)
    expect(recommend('강도')[0]).toMatchObject({origin:'強度',provisional:true})
    expect(analyze('강도')[0].origin).toBeUndefined()
    const misses:string[]=[]
    for (const w of Object.keys(terms)){
      const [hit]=recommend(w,true)
      if (!hit || hit.word!==w || !hit.origin || !choicesFor(w).some(c=>c.origin===hit.origin))misses.push(w)
    }
    expect(misses).toEqual([])
    expect(fetch).not.toHaveBeenCalled()
  } finally {vi.unstubAllGlobals()}
})
it('uses full sentence context, local boundaries and Korean grammar',()=>{
  const roots=(s:string,w:string)=>recommend(s).filter(h=>h.word===w).map(h=>h.origin)
  expect(roots('강도가 집에 침입했다. 훈련의 강도를 낮췄다.','강도')).toEqual(['強盜','強度'])
  expect(roots('수상 스키 대회에서 수상했어요.','수상')).toEqual(['水上','受賞'])
  expect(roots('서울 시장은 전통 시장을 방문했다.','시장')).toEqual(['市長','市場'])
  expect(roots('사과를 깎았다. 동생에게 사과를 했다.','사과')).toEqual(['沙果','謝過'])
  expect(roots('은행에 돈을 입금했다. 길에서 은행을 주웠다.','은행')).toEqual(['銀行','銀杏'])
  expect(roots('수상한 사람이 나타났다.','수상')).toEqual([])
  expect(roots('할 수도 있어요.','수도')).toEqual([])
  expect(roots('이틀 동안 놀았다.','동안')).toEqual([])
  expect(roots('수영을 할 수 있어요.','수')).toEqual([])
  expect(recommend('   ')).toEqual([])
  expect(recommend('🦉 강도')[0]).toMatchObject({at:[3,4]})
})
it('covers the complete multiple-origin inventory, with no raw sentence table',()=>{
  const model=JSON.parse(raw) as RankData
  expect(Object.keys(model.profiles)).toHaveLength(1735)
  expect(atob(model.vectors).length).toBe(model.vocab.length*96)
  for (const [w,[,variants]] of Object.entries(rankingTerms)) {
    if(variants.length>1 && !news[w] && !general[w])expect(effectiveOrigins(w,Object.keys(model.profiles[w]))).toEqual(variants.filter(v=>!extraSenses[w]?.some(([h])=>v[0]===h)).map(v=>v[0]))
  }
  expect(model.trees.length).toBeGreaterThan(0)
  expect(model.stats.trainingQueries).toBe(13042)
})
it('recognizes financial headings and uses only approved syllables in the supplement',async()=>{
  await startFeed(false)
  for (const [w,rows] of Object.entries(news)) {
    for(const [root] of rows) {
      expect(root.length).toBe(w.length)
      for(const [i,c] of [...root].entries())if(c!=='·')expect(approved(w[i],c),w+c).toBeTruthy()
    }
  }
  expect(recommend('증시')[0]).toMatchObject({origin:'證市',provisional:true})
  expect(recommend('증권')[0].gloss).toContain('주식')
  expect(recommend('증시가 상승했다.')[0].origin).toBe('證市')
  expect(recommend('시인이 쓴 증시').find(h=>h.word==='증시')?.origin).toBe('贈詩')
  expect(recommend('해외증시와 증권거래소를 확인했다.').slice(0,2).map(h=>h.origin)).toEqual(['海外證市','證券去來所'])
  expect(recommend('초미세먼지')[0].origin).toBe('超微細··')
  expect(recommend('증시뉴스속보')).toEqual([])
})

it('distinguishes possessives and verb forms from rare dictionary entries',()=>{
  for(const t of ['나의 테슬라 뽐내기','나의 집','저의 집','너의 집','제가 할게요','고양이','고양이를','고양이가','내가 고양이를 보았다.','하지만','배우다','나의','그의 집','가위로 잘라요','감자를 먹어요','새 구두를 신었다.']){
    expect(recommend(t).map(h=>h.word),t).toEqual([])
  }
  expect(recommend('나의 우주').map(h=>[h.word,h.start])).toEqual([['우주',3]])
  expect(recommend('나의',true)[0].origin).toBe('儺儀')
  expect(recommend('나의(儺儀)를 거행했다.')[0].origin).toBe('儺儀')
  expect(recommend('제주에서 나의를 지냈다.').find(v=>v.word==='나의')?.origin).toBe('儺儀')
  expect(recommend('유상 감자를 결정했다.').find(v=>v.word==='감자')?.origin).toBe('減資')
  expect(recommend('저의를 모르겠다.')[0].origin).toBe('底意')
  expect(recommend('나의 테슬라 뽐내기',true)).toEqual([])
})
it('contains only approved colours in the additional lexicon and leaves lessons alone',()=>{
  expect(Object.keys(general).length).toBeGreaterThan(22000)
  for(const [w,rows] of Object.entries(general)){
    if(base[w])throw Error(w+' changed lessons')
    for(const [h,g] of rows)if(!g||/[㐀-鿿豈-﫿]/u.test(g)||w.length!==h.length||![...w].every((c,i)=>!!approved(c,h[i])))throw Error(w+' '+h)
  }
  expect(recommend('학부모가 중간고사 일정을 확인했다.').map(h=>h.origin)).toEqual(expect.arrayContaining(['學父母','中間考査']))
  expect(recommend('기준금리와 구독자').map(h=>h.origin)).toEqual(['基準金利','購讀者'])
  expect(recommend('학부모').at(0)?.at).toEqual([0,1,2])
  expect(recommend('주식을 매도했다.').find(h=>h.word==='매도')?.origin).toBe('賣渡')
  expect(recommend('배신자라고 매도했다.').find(h=>h.word==='매도')?.origin).toBe('罵倒')
  expect(recommend('학교에서만큼은')[0].word).toBe('학교')
  expect(recommend('지구의 온도')[0].word).toBe('지구')
  expect(recommend('육아일기')[0].origin).toBe('育兒日記')
})
