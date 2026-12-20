import {startFeed} from '../malbitFeed'
import {beforeAll} from 'vitest'
beforeAll(()=>startFeed(false))
import {it,expect} from 'vitest'
import {approved} from '../malbitFeed'
import {terms as legacy,sources} from './index'
import {edition} from './edition24'
import {choicesFor,recommend,terms} from './recommend'

it('verifies every addition against its source spelling, colour eligibility and recognition mode',()=>{
  expect(Object.keys(terms)).toHaveLength(40128)
  let active=0
  const issues:string[]=[]
  for(const [w,[h,g,,,refs,only]] of Object.entries(edition.add)){
    const obj=(w.charCodeAt(w.length-1)-44032)%28?'을':'를'
    const match=recommend(w+obj+' 살펴봅시다.').find(e=>e.word===w)
    const lookup=recommend(w,true)[0]
    if(!only)active++
    if(legacy[w]||h.length!==w.length||[...w].some((c,i)=>!approved(c,h[i]))||
        !g||/[㐀-鿿豈-﫿<>]/u.test(g)||refs.some(i=>!sources[i])||
        lookup?.origin!==h||lookup.gloss!==g||(only?!!match:match?.origin!==h||match.end!==w.length))issues.push(w)
  }
  expect(issues).toEqual([])
  expect(active).toBe(4375)
},20000)
it('repairs the recommendation overlay without changing the underlying source dictionary',()=>{
  for(const [w,[before,after,g]] of Object.entries(edition.repair)){
    expect(legacy[w][1][0][0]).toBe(before)
    expect(recommend(w,true)[0]).toMatchObject({origin:after,gloss:g})
    for(const [i,c] of [...w].entries())expect(approved(c,after[i])).toBeTruthy()
  }
  for(const [w,changes] of Object.entries(edition.fill))for(const [h,[g]] of Object.entries(changes)){
    expect(choicesFor(w).some(v=>v.origin===h&&v.gloss===g),w).toBe(true)
  }
})
it('keeps original character locations through fragment joins and virtual spaces',()=>{
  for(const [text,w] of [['🌏 인 구 밀 도를 살펴보자.','인구밀도'],['세계여러나라의인구밀도','인구밀도'],['인구밀도가높은지역','지역'],['인\u200b구 밀\u200b도와 면 적','면적'],['인구\u00a0밀도가 높다','인구밀도'],['자연\u200b환경이 유리한지역','유리'],['인구분포에 미치는 영향','인구분포']]){
    const hits=recommend(text)
    expect(hits.some(x=>x.word===w),text).toBe(true)
    let end=0
    for(const h of hits){
      expect(h.start).toBeGreaterThanOrEqual(end)
      expect(h.at.map(i=>text[i]).join('')).toBe(h.word)
      expect(h.start).toEqual(h.at[0])
      expect(h.end).toEqual(h.at.at(-1)!+1)
      end=h.end
    }
  }
  expect(recommend('면\n적').some(x=>x.word==='면적')).toBe(false)
  expect(recommend('부개인정보철').some(x=>x.word==='개인정보')).toBe(false)
  expect(recommend('유리 한 장')[0].origin).toBe('琉璃')
})
