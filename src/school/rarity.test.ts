import { expect,it } from 'vitest'
import {dictionaryEntries,startFeed} from '../malbitFeed'
import {palette} from '../malbitFeed'
import {displayMark,markFor,meaningOrder} from './rarity'
import order from './meaning-order.json'

it('retains ten colours, every published grade and the original within-sound order',()=>{
  startFeed(false)
  expect(palette.length).toBe(10)
  expect(Object.keys(order).sort()).toEqual(dictionaryEntries().map(([k])=>k).sort())
  const counts=[0,0,0,0]
  const seen=new Set<string>()
  for(const [key, {grade}] of dictionaryEntries()){
    const rank=meaningOrder(key)!
    expect(grade).toBe(Math.min(rank,10))
    const pair=key[0]+rank
    expect(seen.has(pair)).toBe(false)
    seen.add(pair)
    const mark=markFor(key,Number(grade))!
    expect(mark.rank).toBe(rank)
    expect(mark.stars).toBe(rank<9?0:rank<=10?1:rank===11?2:3)
    if(rank>=9)counts[Math.min(rank,12)-9]++
  }
  expect(counts).toEqual([142,118,105,867])
})
it('keeps 9 and 10 distinct, caps the stars without truncating the real rank',()=>{
  expect(['수首','수守','수搜','수需','수殊'].map((k,i)=>markFor(k,i===0?9:10)?.symbol)).toEqual(['✦','★','★★','★★★','★★★'])
  expect(markFor('수殊',10)?.rank).toBe(13)
  expect(markFor('상牀',10)).toEqual(markFor('상床',10))
  expect(displayMark(10,48)?.rank).toBe(48)
  expect(displayMark(11,11)).toBeNull()
  expect(displayMark(12,12)).toBeNull()
  expect(markFor('수水',10)?.stars).toBe(1)
  expect(markFor('나?',10)?.rank).toBeUndefined()
  expect(displayMark(10,11.5)?.stars).toBe(1)
  expect(displayMark(8,11)?.stars).toBe(0)
})
