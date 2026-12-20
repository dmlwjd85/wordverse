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

it('selects school meanings while preserving everyday and explicitly printed senses',()=>{
  const find=(s:string,w:string)=>recommend(s).find(h=>h.word===w)
  expect(find('10의 보수 개념을 익혀요.','보수')?.origin).toBe('補數')
  expect(find('2의 보수로 음수를 나타낸다.','보수')?.origin).toBe('補數')
  expect(find('교량 보수 공사를 시작했다.','보수')?.origin).toBe('補修')
  expect(find('일한 보수를 지급했다.','보수')?.origin).toBe('報酬')
  expect(find('보수 정당이 선거에 참여했다.','보수')?.origin).toBe('保守')
  expect(find('모집 공고상 자격 요건을 확인했다.','공고')).toMatchObject({origin:'公告',start:3,end:5,at:[3,4]})
  expect(find('수출입 공고상 수입 제한 품목','공고')?.origin).toBe('公告')
  expect(find('공고상(公故床)에 음식을 차렸다.','공고상')?.origin).toBe('公故床')
  const math='급수의 수렴과 발산을 공부했다.'
  expect(find(math,'급수')?.gloss).toContain('수열')
  expect(find(math,'수렴')?.gloss).toContain('가까워지는')
  expect(find(math,'발산')?.gloss).toContain('유한한')
  expect(find(math,'공부')?.origin).toBe('工夫')
  expect(find('급수 차량으로 수돗물을 공급했다.','급수')?.origin).toBe('給水')
})
