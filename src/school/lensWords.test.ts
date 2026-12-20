import {expect,it} from 'vitest'
import {compareReadings,needsSecondRead} from './lensWords'
it('compares two short image readings without changing unrelated material',()=>{
  expect(compareReadings('기순금리','기준금리')).toBe('기준금리')
  expect(compareReadings('승권계좌','증권계좌')).toBe('증권계좌')
  expect(compareReadings('나의 테슬라 봄내기','나의 테슬라 뽑내기')).toBe('나의 테슬라 뽐내기')
  expect(compareReadings('나의 테슬라','나의 테스라')).toBe('나의 테슬라')
  expect(compareReadings('기준금리','기순금리')).toBe('기준금리')
  expect(compareReadings('나의 고양이','나의 고향이')).toBe('나의 고양이')
  expect(compareReadings('기순금리 2','기준금리 3')).toBe('기순금리 2')
  expect(compareReadings('기순금리','기준 금리')).toBe('기순금리')
  expect(needsSecondRead('증시')).toBe(false)
  expect(needsSecondRead('나의')).toBe(false)
})
