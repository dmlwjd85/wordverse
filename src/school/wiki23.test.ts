import {it,expect} from 'vitest'
import {recommend} from './recommend'
import {printed} from './byline'
const wiki={levels:[],encyclopedia:true,article:true}
it('resolves each printed origin separately, even when punctuation and translations follow',()=>{
 const hits=recommend('시장(市長, mayor)은 시장（市場，market）을 찾았다.',false,wiki)
 expect(hits.filter(x=>x.word==='시장').map(x=>x.origin)).toEqual(['市長','市場'])
 expect(recommend('수학(한자: 數學, mathematics)',false,wiki)[0].origin).toBe('數學')
 expect(recommend('나의 테슬라 뽐내기',false,wiki).some(x=>x.word==='나의')).toBe(false)
 expect(printed('(市長室, office)',[['市長']])).toBeUndefined()
 expect(printed('（牀, bed）',[['床']])).toBe('床')
})
it('retains local evidence when reading an encyclopedia and never invents senses',()=>{
 const ctx={...wiki,annotations:new Map([['한류','韓流'],['시장','天氣']])}
 expect(recommend('한류와 난류의 해수 온도',false,ctx)[0].origin).toBe('寒流')
 expect(recommend('시장은 크다.',false,ctx)[0].origin).not.toBe('天氣')
 expect(recommend('최고 책임자를 말한다.',false,ctx)[0].origin).toBe('最高')
 expect(recommend('한류가 시작됐다.',false,wiki)[0].origin).toBe('韓流')
})
