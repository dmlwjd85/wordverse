import {startFeed} from '../malbitFeed'
import {beforeAll} from 'vitest'
beforeAll(()=>startFeed(false))
import {it,expect} from 'vitest'
import cases from './nearby-cases.json'
import { part } from './index'
import {recommend} from './recommend'
it('separates senses, particles, same-origin glosses and contextual syllable meanings',()=>{
 for(const row of cases){
  const [text,word,root,gloss,index,hun]=row as [string,string,string,string?,number?,string?]
  const hits=recommend(text).filter(h=>h.word===word)
  expect(hits.map(h=>h.origin).join(' '),text).toBe(root)
  if(gloss)expect(hits[0].gloss,text).toContain(gloss)
  if(index!==undefined)expect(part(word[index],root[index],root)?.meaning,text).toBe(hun)
 }
})
