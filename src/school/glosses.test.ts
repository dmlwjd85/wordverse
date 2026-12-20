import {beforeAll,it,expect} from 'vitest'
import {approved,startFeed} from '../malbitFeed'
import {meanings} from './edition24'
import {choicesFor,recommend,terms,recommendedLine} from './recommend'
beforeAll(()=>startFeed(false))
it('resolves every previously missing meaning and checks the entire displayed dictionary',()=>{
  let checked=0,filled=0,replaced=0,combined=0
  const issues:string[]=[]
  for(const [word,changes] of Object.entries(meanings)){
    const rows=choicesFor(word)
    for(const [previous,[code,g]] of Object.entries(changes)){
      const target=code==='-'?g:code
      if(code==='-')combined++
      else if(code!==previous)replaced++
      else filled++
      if(!rows.some(v=>v.origin===target&&v.gloss.trim()&&(code==='-'||v.gloss===g))||
         (target!==previous&&rows.some(v=>v.origin===previous))||
         [...target].some((h,i)=>h!=='·'&&!approved(word[i],h)))issues.push(word+'/'+previous)
    }
  }
  for(const w of Object.keys(terms)){
    for(const v of choicesFor(w)){
      checked++
      if(!v.gloss?.trim())issues.push(w+' '+v.origin)
    }
  }
  expect(issues).toEqual([])
  expect(checked).toBeGreaterThan(40128)
  expect([filled,replaced,combined]).toEqual([463,43,63])
})
it('retains native words and makes the word-level context available to the reader',()=>{
  const byWord=(s:string,w:string)=>recommend(s).find(h=>h.word===w)
  expect(byWord('사랑을 느꼈다.','사랑')).toBeUndefined()
  expect(byWord('알루미늄 포일을 사용했다.','포일')).toBeUndefined()
  expect(byWord('배추 한 포기를 샀다.','포기')).toBeUndefined()
  expect(byWord('야구에서 포일을 기록했다.','포일')?.origin).toBe('捕逸')
  expect(byWord('지구본에서 경도와 위도를 찾았다.','경도')?.origin).toBe('經度')
  expect(byWord('광물의 경도를 쟀다.','경도')?.origin).toBe('硬度')
  expect(byWord('물질의 전기적 성질','전기적')?.origin).toBe('電氣的')
  expect(byWord('쌍성계를 살펴보자.','쌍성계')?.origin).toBe('雙星系')
  expect(byWord('영세율이 적용되었다.','영세율')?.origin).toBe('零稅率')
  expect(recommendedLine('자연환경이 유리한 지역에 모여 살았다.').find(x=>x.word==='유리')?.parts[1]?.meaning).toBe('이로울')
})
