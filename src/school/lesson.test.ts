import {expect,it} from 'vitest'
import {recommend} from './recommend'
import {profile} from './context22'
const lesson=(text:string,title:string)=>recommend(text,false,{lesson:true,levels:[profile(title)],article:true})[0]
it('uses current lesson scope without forcing the same spelling across slides',()=>{
  expect(lesson('수도','서울과 여러 나라의 도시').origin).toBe('首都')
  expect(lesson('수도','누수와 급수 배관').origin).toBe('水道')
  expect(lesson('전기','위인들의 생애와 업적').origin).toBe('傳記')
  expect(lesson('전기','직렬 전구와 전지').origin).toBe('電氣')
  expect(lesson('기관','영양 흡수와 소화').origin).toBe('器官')
  expect(lesson('주식','곡물과 쌀밥').origin).toBe('主食')
  expect(lesson('지도','학급 교사와 학생 교육').origin).toBe('指導')
  expect(lesson('수상','보트 스키 레저').origin).toBe('水上')
})
it('distinguishes glosses with identical origins and keeps close clues stronger',()=>{
  expect(lesson('분자','원자와 화학 결합').gloss).toContain('물질')
  expect(lesson('분자','분모 약분과 분수').gloss).toContain('분수')
  expect(lesson('반사','빛의 굴절과 거울').gloss).toContain('파동')
  expect(lesson('반사','신경 자극에 대한 반응').gloss).toContain('자극')
  expect(lesson('전기를 읽었어요.','전류와 전압').origin).toBe('傳記')
  expect(lesson('시장(市長)과 주민','거래와 가격, 소비자').origin).toBe('市長')
  expect(lesson('한류','문화 문화 문화').basis).not.toBe('수업 문맥')
  expect(lesson('한류','난류 수온 문화 드라마').basis).not.toBe('수업 문맥')
})

it('separates a classroom instruction from geographic evidence',()=>{
  const guidance='담임 교사와 학급 생활 교육'
  const prompt='지도가 필요한 사례를 찾아봅시다.'
  expect(lesson(prompt,guidance).origin).toBe('指導')
  expect(lesson(prompt,'우리 고장의 위치와 방위').origin).toBe('地圖')
  expect(lesson('지도를 보고 위치를 찾아보세요.',guidance).origin).toBe('地圖')
  expect(lesson('지도(地圖)에서 예시를 찾아보세요.',guidance).origin).toBe('地圖')
})
