import {startFeed} from '../malbitFeed'
import {beforeAll} from 'vitest'
beforeAll(()=>startFeed(false))
import {it,expect} from 'vitest'
import {recommend} from './recommend'
import {profile} from './context22'
import {part} from './index'
const hits=(w:string,text:string,topic='')=>recommend(text,false,{lesson:true,school:true,article:true,levels:[profile(topic)]}).filter(h=>h.word===w)
it('resolves the local adjective before the page topic and keeps the suffix unpainted',()=>{
  const text='자연환경이 유리한 지역에 모여 살았다.'
  for(const topic of ['','투명한 창문과 컵 유리 공예','분리와 유리 이온 화학','세계의 인구 분포']){
    const [hit]=hits('유리',text,topic)
    expect(hit.origin).toBe('有利')
    expect(hit.gloss).toContain('이롭')
    expect(hit.at).toEqual([6,7])
    expect(part('리','利',hit.origin)?.meaning).toBe('이로울')
  }
})
it('supports inflections without consuming native particles or counter words',()=>{
  for(const suffix of ['한','할','하게','할수록','해진다','해서','하면','함','합니다','해요','하지만','했다','했던','하게도','하다는','하였다','해졌습니다','하며','한데','하므로']){
    expect(hits('유리','이쪽이 유리'+suffix+' 상황')[0]?.origin,suffix).toBe('有利')
  }
  for(const text of ['유리 한 장','유리 조각','유리로 만든 잔','창문의 유리가 깨졌다.','투명한 유리를 닦았다.','유리하고 나무']){
    expect(hits('유리',text)[0]?.origin,text).toBe('琉璃')
  }
  for(const text of ['현실과 유리된 정책','실생활과 유리되어 있다.','현실과 유리됐다.','물질에서 수소를 유리하다','유리(遊離)한 경우']){
    expect(hits('유리',text)[0]?.origin,text).toBe('遊離')
  }
  expect(hits('유리','유리창을 보자.')).toHaveLength(0)
  expect(hits('유리','유리한 조건에서 유리를 닦고 현실과 유리된 계획을 고쳤다.').map(h=>h.origin)).toEqual(['有利','琉璃','遊離'])
})
it('checks other overlapping nouns and adjective stems',()=>{
  for(const [w,origin,text] of [
    ['일정','一定','일정한 면적에 사는 인구수'],['편리','便利','교통이 편리하며'],
    ['공평','公平','공평하게 나눈다'],['충분','充分','충분한 수면'],['안전','安全','안전한 길'],
    ['유용','有用','유용한 도구'],['유용','流用','공금을 유용했다.'],['분명','分明','분명한 차이'],
    ['이상','異常','이상한 소리'],['일정','日程','여행 일정을 정했다.']
  ])expect(hits(w,text)[0]?.origin,text).toBe(origin)
})
it('preserves offsets when an OCR token loses a space or splits an ending',()=>{
  for(const text of ['자연환경이유리한지역에 모여 살았다.','자연환경이 유리한지역에 모여 살았다.','기후가 유리 한 지역','자연환경이 유리하고 인구가 많다','어느 쪽이 유리한가요?','누가 더 유리했을까?','이 방법이 유리한지 알려 줘.','유리하다면 선택하세요.','유리한위치에서 유리한조건을 골랐다.']){
    const found=recommend(text,false,{levels:[profile('유리 조각과 창문과 분리')]})
    expect(found.filter(h=>h.word==='유리').map(h=>h.origin),text).toEqual(Array(text.split('유리').length-1).fill('有利'))
    for(const h of found){
      expect(h.at.map(i=>text[i]).join(''),text).toBe(h.word)
      expect(text.slice(h.start,h.end).replaceAll(' ',''),text).toBe(h.word)
    }
  }
  for(const text of ['유리 한 조각','유리 한 장','유리하고 철을 모았다.','유리하고 플라스틱을 분류한다.']){
    expect(hits('유리',text)[0]?.origin,text).toBe('琉璃')
  }
})
