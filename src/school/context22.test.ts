import {edition} from './edition24'
import {expect,it,vi} from 'vitest'
import {extraSenses,profile} from './context22'
import {recommend,rankingTerms as terms} from './recommend'
import {terms as original} from './index'
import {approved,startFeed} from '../malbitFeed'
import raw from './data/context22.json?raw'
it('uses only registered senses and approved syllables, isolated from lessons',async()=>{
  await startFeed(false)
  const d=JSON.parse(raw)
  for(const [w,rows] of Object.entries(extraSenses))for(const [h] of rows){
    expect(terms[w][1].some(x=>x[0]===h)).toBe(true)
    expect(original[w]?.[1].some(x=>x[0]===h)??false).toBe(false)
    for(const [i,c] of [...w].entries())expect(approved(c,h[i])).toBeTruthy()
  }
  for(const map of [d.expert,d.assoc])for(const [w,entries] of Object.entries(map)){
    for(const h of Object.keys(entries as object)){
      if(!terms[w]?.[1].some(v=>v[0]===h))throw Error('Missing candidate '+w+' '+h)
    }
  }
  expect(Object.keys(terms)).toHaveLength(32366+Object.keys(edition.add).length)
})
it('uses a page topic only as a local, provisional hint',()=>{
  vi.stubGlobal('fetch',vi.fn())
  try{
    const root=(w:string,s:string,context:string)=>recommend(s,false,{levels:[profile(context)]}).find(t=>t.word===w)
    for(const [word,hints,h] of [
      ['검사','법원 기소 사건','檢事'],['검사','건강 병원 진료','檢査'],
      ['보수','임금 급여 연봉','報酬'],['보수','선거 정치 정당','保守'],['보수','건설 도로 시설','補修'],
      ['주식','세계 음식과 식사 곡물','主食'],['주식','금융 증권 거래','株式'],
      ['전기','위인의 생애와 업적','傳記'],['전기','회로와 전류 전압','電氣']
    ]){
      expect(root(word,word,hints),word+hints).toMatchObject({origin:h,provisional:true})
    }
    expect(root('검사','혈액 검사를 받았다.','검찰 기소 사건')?.origin).toBe('檢査')
    expect(root('사고','창의적인 사고로 교통 사고를 줄이자.','교통과 안전')?.origin).toBe('思考')
    expect(root('검사','검사(檢事)는 말했다.','병원 진료')?.origin).toBe('檢事')
    expect(root('나의','나의 테슬라 뽐내기','제주 민속 행사')).toBeUndefined()
    expect(fetch).not.toHaveBeenCalled()
  }finally{vi.unstubAllGlobals()}
})
it('keeps recent terms and separate meanings in one sentence',()=>{
  expect(recommend('검사가 혈액 검사를 의뢰했다.').filter(v=>v.word==='검사').map(v=>v.origin)).toEqual(['檢事','檢査'])
  const sentence='오늘은 기상 후에 기상 예보를 확인했어요.'
  expect(recommend(sentence,false,{levels:[profile(sentence)],article:true}).filter(t=>t.word==='기상').map(t=>t.origin)).toEqual(['起床','氣象'])
  expect(recommend('영업이익과 연체율').map(v=>v.origin)).toEqual(['營業利益','延滯率'])
  expect(recommend('축구 경기 이후 경기 침체를 논했다.').filter(v=>v.word==='경기').map(v=>v.origin)).toEqual(['競技','景氣'])
})
