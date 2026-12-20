import {startFeed} from '../malbitFeed'
import {beforeAll} from 'vitest'
beforeAll(()=>startFeed(false))
import {edition} from './edition24'
import { expect,it } from 'vitest'
import { choicesFor,recommend,terms,rankingTerms } from './recommend'
import { educationLabels } from './education'
import { part } from './index'

const school={school:true,levels:[]}
const read=(s:string)=>recommend(s,false,school).map(v=>v.origin)
it('only colours approved educational readings, with intact offsets and options',()=>{
  const missing:string[]=[]
  for(const [w,[h]] of Object.entries(educationLabels)){
    const start='📚 '+(({주:'이 ',간:'국가 ',비해:'면적에 '} as Record<string,string>)[w]??'')
    const s=start+w+(w==='주'?'의 창체':w==='간'?' 거래':'')
    const hit=recommend(s,false,school).find(a=>a.word===w)
    if(w.length!==h.length||h!==hit?.origin||hit?.start!==start.length||hit.end!==start.length+w.length||
        !choicesFor(w).some(c=>c.origin===h)||[...w].some((c,i)=>hit.at[i]!==i+start.length||!!part(c,h[i])!==(h[i]!=='·')))missing.push(w+' '+h)
  }
  expect(Object.keys(educationLabels)).toHaveLength(174)
  const additions=Object.keys(educationLabels).filter(w=>!rankingTerms[w])
  expect(Object.keys(terms).length).toBe(32366+Object.keys(edition.add).length+additions.length)
  expect(additions.length).toBeGreaterThan(130)
  expect(missing).toEqual([])
})
it('distinguishes menu labels from other senses and keeps printed evidence',()=>{
  expect(read('사회 골든벨 Quiz')).toEqual(['社會'])
  expect(read('사회 6학년 2학기')).toEqual(['社會','學年','學期'])
  expect(read('실과')).toEqual(['實科'])
  expect(read('활동지')).toEqual(['活動紙'])
  expect(read('사회(司會)')).toEqual(['司會'])
  expect(read('활동지(活動地)')).toEqual(['活動地'])
  expect(read('실과(實果)')).toEqual(['實果'])
  expect(read('행사의 사회를 맡았다.')).toContain('司會')
  expect(read('독립운동가의 주요 활동지는 상하이였다.')).not.toContain('活動紙')
  expect(read('실과 바늘을 가져왔다.')).toEqual([])
  expect(read('이 주의 창체')).toEqual(['週','創體'])
  expect(read('수학 게임')).toEqual(['數學'])
  expect(read('국가 간 거래')).toEqual(['國家','間','去來'])
  expect(read('집에 간 동생')).not.toContain('間')
  expect(read('주의 사항')).not.toContain('週')
  expect(read('판서')).toEqual(['板書'])
  expect(read('판서(判書)')).toEqual(['判書'])
  expect(read('사회 알짜정리 학습지')).toEqual(['社會','··整理','學習紙'])
  expect(read('나의 테슬라 뽐내기')).toEqual([])
  expect(read('아이스크림 하이클래스 띵커벨 더보기 로그아웃 쌤블로그')).toEqual([])
  expect(read('내교과활동모음 교과활동가족 사회송아지')).toEqual([])
  expect(read('고객센터에서 AI평어와 자료실을 찾아요.')).toEqual(['顧客··','評語','資料室'])
  expect(read('평가자료 공유자료실 사회활동지')).toEqual(['評價資料','共有資料室','社會活動紙'])
  expect(read('인구 밀도는 인구수와 면적에 어떤 영향을 받나요?')).toEqual(['人口密度','人口數','面積','影響'])
})

it('keeps particles and endings neutral in population geography lessons',()=>{
  expect(read('기후가 온화한 지역')).toContain('溫和')
  expect(read('일자리가 풍부하고')).toContain('豐富')
  expect(read('교육과 문화 시설이')).toEqual(['教育','文化施設'])
  expect(read('교육과(教育科) 학생')).toContain('教育科')
  expect(read('온화산 풍부산')).toEqual([])
})
