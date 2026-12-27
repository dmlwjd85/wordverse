import {names,senseIndex,clearIndex,filteredChoices,links,identity,notebook,savedItem,matchesFor,isRootQuery,searchWords,type ReadKey} from './browse'
import {edition} from './edition24'
import { recommend, choicesFor, terms } from './recommend'
import {paintSense} from './starGlyph'
import { general } from './general'
import { sources, part } from './index'
import { subscribeFeed } from '../malbitFeed'
import notice from './NOTICE.txt?raw'
import css from './panel.css?raw'

type Parent = ShadowRoot | HTMLElement
function el<K extends keyof HTMLElementTagNameMap>(parent:Parent,tag:K,text='',cls='') {
  const item=document.createElement(tag)
  item.className=cls
  item.textContent=text
  parent.append(item)
  return item
}
function button(parent:Parent,text:string,action:()=>void,cls='') {
  const b=el(parent,'button',text,cls)
  b.type='button'
  b.onclick=action
  return b
}
function paintWord(node:HTMLElement,word:string,origin:string) {
  for(const [i,ch] of [...word].entries()){
    const glyph=el(node,'span',ch)
    const entry=part(ch,origin[i],origin)
    if(entry) paintSense(glyph,entry.key,entry.color)
  }
}
const samples=['수상 스키 대회에서 수상했어요.', '분모와 분자를 비교해요. 물 분자가 운동해요.', '물이 증발했다. 화폐를 증발했다.', '발목 부상을 입었어요. 대회에서 부상으로 상금을 받았어요.']
const levels:Record<string,string>={초:'초등',중:'중등',고:'고등',전문:'전문'}
const schoolLevel=(s:string)=>levels[s]??'초등'
export function render(dialog:HTMLDialogElement,initial:string,browse:boolean,offline=false,getStorage?:()=>Storage,lens?:typeof import('./lens').mountLens){
  dialog.replaceChildren()
  const host=el(dialog,'div').attachShadow({mode:'open'})
  el(host,'style',css)
  if (!offline) {
    const head=el(host,'header')
    el(head,'strong','비춤 사전 2.4.1')
    const link=el(head,'a','오프라인으로 열기 ↗')
    link.href=import.meta.env.BASE_URL+'engine/'
    link.target='_blank'
    link.rel='noopener noreferrer'
    button(head,'닫기',()=>dialog.close())
  }
  const main=el(host,'main')
  const tabs=el(main,'nav')
  const context=button(tabs,'문장 분석',()=>change(false))
  const list=button(tabs,'교과 어휘',()=>change(true))
  const book=notebook(getStorage)
  const mine=button(tabs,'내 단어장',()=>change('mine'))
  const camera=lens?button(tabs,'비춤 렌즈',()=>change(false,true)):undefined
  let controller:AbortController|undefined
  let recognized=''
  const tools=el(main,'div','','toolrow')
  const feedback=el(tools,'small')
  feedback.setAttribute('role','status')
  const reveal=button(tools,'한자 보기',()=>{
    const show=main.classList.toggle('show-origin')
    reveal.setAttribute('aria-pressed',String(show))
    reveal.textContent=show?'한자 숨기기':'한자 보기'
  },'minor')
  reveal.setAttribute('aria-pressed','false')
  const guide=el(main,'details','','star-guide')
  const title=el(guide,'summary','십색과 별 표시')
  el(title,'span','✦ 은빛','guide-silver')
  el(title,'span','★ 금빛','guide-gold')
  el(guide,'p','색은 열 가지예요. 같은 소리 안에서 9번은 은빛, 10번부터는 모두 금빛이에요. 금빛 안에서는 별 개수로 뜻의 순번을 구별해요.')
  const line=el(guide,'div','','demo-line')
  for (const [label,word,root] of [['9번','수도','首都'],['10번','수비','守備'],['11번','수사','搜査'],['12번 이상','수요','需要']]) {
    const cell=el(line,'div')
    el(cell,'small',label)
    paintWord(el(cell,'strong'),word,root)
    el(cell,'small',part(word[0],root[0])?.meaning+' 수')
  }
  el(guide,'p','‘다를 수’(13번)와 ‘나무 수’(15번)는 모두 금빛 별 세 개예요. 별은 글자의 뜻에 붙고, 낱말의 난이도와는 관계없어요.')
  const body=el(main,'section')
  let mode:boolean|'mine'=browse,active:ReadKey|undefined
  const syncSaved=()=>{
    mine.textContent='내 단어장'+(book.items.size?' '+book.items.size:'')
    for(const b of body.querySelectorAll<HTMLButtonElement>('button[data-save]')){
      const has=book.items.has(b.dataset.save!)
      b.setAttribute('aria-pressed',String(has))
      b.textContent=has?'저장됨':'저장'
      b.title=has?'단어장에서 빼기':'내 단어장에 추가'
    }
  }
  const credit=el(main,'details')
  el(credit,'summary','자료 출처와 이용 조건')
  el(credit,'p',notice)
  el(credit,'p','오프라인 검색어 '+names.length.toLocaleString('ko')+'개 · 고유어나 활용형과 자주 겹치는 낱말은 직접 검색할 수 있어요.')
  el(credit,'p','예문과 구 표현 105,783건을 뜻별로 연결했습니다. 일부는 복합어나 파생어에서 뜻을 추정했습니다. 추천은 틀릴 수 있습니다.')
  let sentence=browse?'':initial||samples[0], query=browse?initial:''
  let refresh=()=>{}
  function change(search:boolean|'mine',scanning=false) {
    controller?.abort()
    camera?.setAttribute('aria-pressed',String(scanning))
    mode=search
    feedback.textContent=''
    mine.setAttribute('aria-pressed',String(mode==='mine'))
    context.setAttribute('aria-pressed',String(!search&&!scanning))
    list.setAttribute('aria-pressed',String(search===true))
    body.replaceChildren()
    if(search==='mine') saved()
    else if(search) catalog()
    else read(scanning)
    syncSaved()
    dialog.scrollTop=0
  }
  function card(parent:HTMLElement,word:string,origin:string,gloss:string,topics:string[],allowLinks=true,canonical=gloss) {
    const box=el(parent,'article')
    const title=el(box,'div','','row')
    paintWord(el(title,'strong'),word,origin)
    el(title,'span',origin,'origin')
    if(topics.length) el(title,'small',topics.slice(0,3).join(' · '))
    const key=identity(word,{origin,topics,gloss:canonical})
    const save=button(title,book.items.has(key)?'저장됨':'저장',()=>{
      book.toggle(key)
      const added=book.items.has(key)
      if(mode==='mine'&&!added)refresh()
      syncSaved()
      feedback.textContent=book.permanent?word+(added?' 저장 완료':' 저장 취소'):'이 창에서만 보관됩니다.'
    },'save')
    save.dataset.save=key
    save.setAttribute('aria-pressed',String(book.items.has(key)))
    save.setAttribute('aria-label',word+' 단어장 저장')
    el(box,'p',gloss||'아직 등록된 낱말 풀이가 없어요. 아래에서 글자별 뜻을 확인해 보세요.',gloss?'':'waiting')
    const parts=el(box,'div','','row')
    const related=el(box,'div','','related')
    let current=-1
    for(const [i,ch] of [...word].entries()){
      const entry=part(ch,origin[i],origin)
      if(!entry) continue
      const open=()=>{
        for(const child of parts.querySelectorAll('button'))child.setAttribute('aria-expanded','false')
        related.replaceChildren()
        if(current===i){current=-1;return}
        current=i
        node.setAttribute('aria-expanded','true')
        const near=links(word,origin,i)
        el(related,'small',near.length?'‘'+entry.meaning+' '+ch+'’를 함께 쓰는 낱말':'같은 뜻으로 연결된 다른 낱말이 아직 없어요.')
        const options=el(related,'div','','row')
        const detail=el(related,'div')
        for(const item of near){
          const v=item.choice
          const peer=button(options,'',()=>{
            for(const other of options.querySelectorAll('button'))other.setAttribute('aria-pressed',String(other===peer))
            detail.replaceChildren()
            card(detail,item.word,v.origin,v.gloss,v.topics,false)
          },'peer')
          paintWord(peer,item.word,v.origin)
        }
      }
      const node=allowLinks?button(parts,entry.meaning+' ',open,'part'):el(parts,'span',entry.meaning+' ','part')
      if(allowLinks){
        node.setAttribute('aria-expanded','false')
        node.setAttribute('aria-label',entry.meaning+' '+ch+' 연결 낱말')
      }
      paintSense(el(node,'b',ch),entry.key,entry.color)
      el(node,'span',origin[i],'origin')
      if(allowLinks)el(node,'span','⌄','chevron').setAttribute('aria-hidden','true')
    }
    return box
  }
  function saved(){
    refresh=()=>{
      body.replaceChildren()
      el(body,'p',book.permanent?'직접 저장한 뜻만 이 브라우저에 남습니다. 저장됨을 누르면 뺄 수 있어요.':'저장 공간을 사용할 수 없어 이 창에서만 보관합니다.','intro')
      if(!book.items.size){
        el(body,'p','아직 저장한 낱말이 없어요. 뜻풀이 옆의 저장 버튼을 눌러 보세요.')
        button(body,'낱말 찾기',()=>change(true))
      }
      for(const id of [...book.items].reverse()){
        const row=savedItem(id)
        if(!row)continue
        const {word,choice:v}=row
        card(body,word,v.origin,v.gloss,v.topics)
      }
    }
    refresh()
  }
  function catalog(){
    el(body,'p','낱말, 한 글자 또는 ‘물 수’처럼 뜻과 소리를 함께 입력하세요. 한자로도 찾을 수 있어요.','intro')
    const input=el(body,'input')
    input.type='search'
    input.maxLength=64
    input.placeholder='예) 수상, 수, 물 수'
    input.setAttribute('aria-label','교과 어휘 검색')
    input.value=query
    const shortcuts=el(body,'div','','row shortcuts')
    for(const v of ['수','물 수','받을 수','나무 수','유리'])button(shortcuts,v,()=>{
      query=input.value=v
      active=undefined
      refresh()
    })
    const readings=el(body,'div','','readings')
    const filters=el(body,'div','','row')
    const level=el(filters,'select')
    level.setAttribute('aria-label','학교급')
    for(const label of ['모든 학교급','초등','중등','고등','전문'])el(level,'option',label)
    const subject=el(filters,'select')
    subject.setAttribute('aria-label','교과')
    function subjects(){
      subject.replaceChildren()
      el(subject,'option','모든 교과')
      const groups=new Set(sources.filter(s=>!level.selectedIndex||schoolLevel(s[0])===level.value).map(s=>s[1]))
      for(const group of [...groups].sort())el(subject,'option',group)
    }
    subjects()
    const status=el(body,'small')
    status.setAttribute('role','status')
    const results=el(body,'div')
    const more=button(body,'더 보기',append,'wide')
    let found:string[]=[], offset=0
    function matches(i:number) {
      const [s,g]=sources[i]
      return (!level.selectedIndex||schoolLevel(s)===level.value)&&(!subject.selectedIndex||g===subject.value)
    }
    function append() {
      for(const word of found.slice(offset,offset+12)){
        const tags=[...new Set(terms[word][0].filter(matches).map(i=>schoolLevel(sources[i][0])+' '+sources[i][1]))]
        const group=el(results,'details')
        const title=el(group,'summary',word)
        el(title,'small',tags.slice(0,2).join(' · ')||(edition.add[word]?.[5]?'검색 전용':general[word]?'일반 어휘':'보충 어휘'))
        const fill=()=>{
          if(!group.open||group.childElementCount>1) return
          const first=recommend(word,true)[0]
          const rows=filteredChoices(word,query,active)
          const top=rows.findIndex(v=>v.origin===first?.origin&&(!first.gloss||v.gloss===first.gloss))
          if(top>0)rows.unshift(...rows.splice(top,1))
          if(rows.length>1&&!active&&top>=0)el(group,'small','　첫 번째 풀이가 추천한 뜻이에요.','suggested')
          for (const {origin,topics,gloss} of rows) card(group,word,origin,gloss,topics)
        }
        group.ontoggle=fill
        if(word===query.replace(/\s/g,'')||found.length===1||filteredChoices(word,query,active).some(v=>v.origin===query.trim())) { group.open=true; fill() }
      }
      offset+=12
      more.hidden=offset>=found.length
    }
    refresh=()=>{
      const q=query.normalize().replace(/\s/g,'')
      readings.replaceChildren()
      const keys=matchesFor(q)
      if(active&&!keys.includes(active))active=undefined
      const label=isRootQuery(query,keys)
      if(!active&&label&&keys.length===1)active=keys[0]
      if(keys.length){
        const msg=el(readings,'div','','row')
        el(msg,'small',keys.length+'가지 뜻 · 뜻을 고르면 같은 글자를 쓰는 낱말만 보여요.')
        const group=el(readings,'div','','row roots')
        if(!label&&(keys.length>1||terms[q])){
          const reset=button(group,'모두',()=>{active=undefined;refresh()})
          reset.setAttribute('aria-pressed',String(!active))
        }
        for(const k of keys){
          const b=button(group,k.hun+' ',()=>{active=k;refresh()})
          b.setAttribute('aria-pressed',String(active===k))
          b.setAttribute('aria-label',k.hun+' '+k.sound+' 뜻으로 찾기')
          const ch=el(b,'b',k.sound)
          paintSense(ch,k.key,part(k.sound,k.root)?.color)
          el(b,'span',k.root,'origin')
          if(ch.dataset.order){
            const label=Number(ch.dataset.order)>=12?'12번+':ch.dataset.order+'번'
            el(b,'span',label,'star-order').setAttribute('aria-hidden','true')
          }
        }
      }
      found=searchWords(q,active).filter(w=>!(level.selectedIndex||subject.selectedIndex)||terms[w][0].some(matches))
      status.textContent=found.length?found.length.toLocaleString('ko')+'개 · 낱말을 눌러 뜻을 펼쳐 보세요.':'맞는 낱말이 없어요. 검색어나 교과 필터를 바꿔 보세요.'
      results.replaceChildren()
      offset=0
      append()
    }
    input.oninput=()=>{active=undefined;query=input.value;refresh()}
    level.onchange=()=>{subjects();refresh()}
    subject.onchange=refresh
    refresh()
  }
  const sentenceChoices=new Map<number,number>(),lensChoices=new Map<number,number>()
  function read(scanning:boolean){
    if(scanning && lens){
      controller=new AbortController()
      const path=offline?'./lens/':import.meta.env.BASE_URL+'engine/lens/'
      const box=el(body,'div')
      lens(box,new URL(path,location.href),text=>{input.value=text;update()},controller.signal)
      const stop=()=>controller?.abort()
      window.addEventListener('pagehide',stop,{once:true,signal:controller.signal})
    }
    const selected=scanning?lensChoices:sentenceChoices

    el(body,'p','점선은 추천한 뜻이에요. 색칠된 낱말을 누르면 뜻풀이로, 글자별 뜻을 누르면 연결 낱말로 이어져요.','intro')
    const input=el(body,'textarea')
    input.placeholder='문장을 써 보세요'
    input.setAttribute('aria-label','분석할 문장')
    input.rows=3
    input.spellcheck=false
    input.autocomplete='off'
    input.maxLength=1200
    let content=scanning?recognized:sentence
    input.value=content
    const examples=el(body,'div','','row')
    if(scanning)examples.hidden=true
    button(examples,'별 표시 예문',()=>{input.value='서울은 우리나라의 수도다. 축구 수비가 튼튼하다. 경찰이 사건을 수사했다. 쌀 수요가 늘었다.';update()})
    button(examples,'유리',()=>{input.value='자연환경이 유리한 지역에 모여 살았다. 투명한 유리 한 장을 샀다. 현실과 유리된 계획을 고쳤다.';update()})
    if(offline) button(examples,'강도',()=>{input.value=initial;update()})

    for(const [i,label] of ['수상','분자','증발','부상'].entries()) button(examples,label,()=>{input.value=samples[i];update()})
    button(examples,'지우기',()=>{input.value='';update();input.focus()})
    const preview=el(body,'p','','preview')
    const status=el(body,'small')
    status.setAttribute('role','status')
    const results=el(body,'div')
    refresh=()=>{
      results.replaceChildren()
      preview.replaceChildren()
      preview.hidden=!content
      const hits=recommend(content,!/^(나의|저의|제가|너의|그의)$/.test(content.trim()))
      let pos=0, pending=0
      for(const hit of hits) {
        const {word,start,at}=hit
        const choices=choicesFor(word)
        const pick=selected.get(start)
        const active=pick??senseIndex(choices,hit.origin,hit.gloss)
        const origin=choices[active].origin
        const provisional=pick===undefined && hit.provisional
        if(provisional)pending++
        const group=el(results,'section','','result')
        group.tabIndex=-1
        preview.append(content.slice(pos,start))
        pos=start
        const token=button(preview,'',()=>group.focus(),'token')
        token.setAttribute('aria-label',word+(provisional?' 추천 뜻 보기':' 뜻 보기'))
        for(const [i,offset] of at.entries()){
          token.append(content.slice(pos,offset))
          const glyph=el(token,'span',content[offset],provisional?'pending':'')
          const entry=part(word[i],origin[i],origin)
          if(entry)paintSense(glyph,entry.key,entry.color,true)
          pos=offset+1
        }
        const info=el(group,'div','','row')
        el(info,'small',pick!==undefined?'직접 고른 뜻':provisional?'추천 · '+hit.basis:hit.clue?(hit.learned?'예문 단서 · ':'문맥 단서 · ')+hit.clue:hit.basis||(general[word]?'일반 어휘':'교과 어휘'),provisional?'suggested':'')
        function select(i?:number){
          if(i===undefined)selected.delete(start)
          else selected.set(start,i)
          const index=Array.from(results.children).indexOf(group)
          refresh()
          ;(results.children[index] as HTMLElement)?.focus()
        }
        if(pick!==undefined)button(info,'선택 취소',()=>select())
        else if(provisional)button(info,'이 뜻이 맞아요',()=>select(active))
        const c=choices[active]
        card(group,word,c.origin,pick===undefined?hit.gloss||c.gloss:c.gloss,c.topics,true,c.gloss)
        if(choices.length>1){
          const options=el(group,'details')
          el(options,'summary','다른 뜻 확인 · '+(choices.length-1)+'개')
          for (const [i,v] of choices.entries()) {
            if(i===active)continue
            const box=card(options,word,v.origin,v.gloss,v.topics)
            button(box,'이 뜻 선택',()=>select(i))
          }
        }
      }
      preview.append(content.slice(pos))
      status.textContent=!content.trim()?'문장을 입력하거나 예시를 골라 보세요.':!hits.length?'색을 입힐 한자어를 찾지 못했어요. 낱말을 직접 검색할 수도 있어요.':
        '찾은 낱말 '+hits.length+'개'+(pending?' · 점선 추천 '+pending+'개':'')
      if(!hits.length && content.trim()){
        const k=content.trim().replace(/\s/g,'')
        const close=names.filter(t=>t.startsWith(k)||k.startsWith(t)).slice(0,4)
        const links=el(results,'div','','row')
        for(const w of close)button(links,w,()=>{query=w;change(true)})
        button(links,'교과 어휘에서 찾기',()=>{query=close.length?k:'';change(true)})
      }
    }
    function update(){content=input.value;if(scanning)recognized=content;else sentence=content;selected.clear();refresh()}
    input.oninput=()=>{if(input.value.length>1200) input.value=input.value.slice(0,1200); update()}
    refresh()
  }
  change(browse,!browse&&!!camera&&new URLSearchParams(location.search).get('study')==='lens')
  host.querySelector<HTMLButtonElement>('header button')?.focus({preventScroll:true})
  const off=subscribeFeed(()=>{clearIndex();refresh()})
  dialog.addEventListener('close',()=>{controller?.abort();off()},{once:true})
}
