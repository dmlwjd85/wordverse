import { recommend, choicesFor, terms } from './recommend'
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
    const entry=part(ch,origin[i])
    if(entry) glyph.style.color=entry.color
  }
}
const samples=['수상 스키 대회에서 수상했어요.', '분모와 분자를 비교해요. 물 분자가 운동해요.', '물이 증발했다. 화폐를 증발했다.', '발목 부상을 입었어요. 대회에서 부상으로 상금을 받았어요.']
const levels:Record<string,string>={초:'초등',중:'중등',고:'고등',전문:'전문'}
const schoolLevel=(s:string)=>levels[s]??'초등'
const names=Object.keys(terms).sort((a,b)=>a.localeCompare(b,'ko'))
export function render(dialog:HTMLDialogElement,initial:string,browse:boolean,offline=false,lens?:typeof import('./lens').mountLens){
  dialog.replaceChildren()
  const host=el(dialog,'div').attachShadow({mode:'open'})
  el(host,'style',css)
  if (!offline) {
    const head=el(host,'header')
    el(head,'strong','비춤 사전 2.1')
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
  const camera=lens?button(tabs,'비춤 렌즈',()=>change(false,true)):undefined
  const body=el(main,'section')
  let controller:AbortController|undefined
  let recognized=''
  const credit=el(main,'details')
  el(credit,'summary','자료 출처와 이용 조건')
  el(credit,'p',notice)
  el(credit,'p','오프라인 검색어 '+names.length.toLocaleString('ko')+'개 · 고유어나 활용형과 자주 겹치는 낱말은 직접 검색할 수 있어요.')
  el(credit,'p','예문과 구 표현 105,783건을 뜻별로 연결했습니다. 일부는 복합어나 파생어에서 뜻을 추정했습니다. 추천은 틀릴 수 있습니다.')
  let sentence=browse?'':initial||samples[0], query=browse?initial:''
  let refresh=()=>{}
  function change(search:boolean,scanning=false) {
    controller?.abort()
    camera?.setAttribute('aria-pressed',String(scanning))
    context.setAttribute('aria-pressed',String(!search&&!scanning))
    list.setAttribute('aria-pressed',String(search))
    body.replaceChildren()
    if(search) catalog()
    else {
      if(scanning)sentence=recognized
      read(scanning)
    }
    dialog.scrollTop=0
  }
  function card(parent:HTMLElement,word:string,origin:string,gloss:string,topics:string[]) {
    const box=el(parent,'article')
    const title=el(box,'div','','row')
    paintWord(el(title,'strong'),word,origin)
    if(topics.length) el(title,'small',topics.slice(0,3).join(' · '))
    if(gloss) el(box,'p',gloss)
    const parts=el(box,'div','','row')
    for(const [i,ch] of [...word].entries()){
      const entry=part(ch,origin[i])
      if(!entry) continue
      const node=el(parts,'span',entry.meaning+' ','part')
      el(node,'b',ch).style.color=entry.color
    }
    return box
  }
  function catalog(){
    el(body,'small','일반 어휘도 함께 찾습니다. 학교급이나 교과를 선택하면 교과 자료만 보여 줍니다.')
    const input=el(body,'input')
    input.type='search'
    input.maxLength=64
    input.placeholder='낱말이나 글자를 검색하세요'
    input.setAttribute('aria-label','교과 어휘 검색')
    input.value=query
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
        el(title,'small',tags.slice(0,2).join(' · ')||(general[word]?'일반 어휘':'보충 어휘'))
        const fill=()=>{
          if(!group.open||group.childElementCount>1) return
          const first=recommend(word,true)[0]
          const rows=choicesFor(word)
          const top=rows.findIndex(v=>v.origin===first?.origin&&(!first.gloss||v.gloss===first.gloss))
          if(top>0)rows.unshift(...rows.splice(top,1))
          if(rows.length>1)el(group,'small','　첫 번째 풀이가 추천한 뜻이에요.','suggested')
          for (const {origin,topics,gloss} of rows) card(group,word,origin,gloss,topics)
        }
        group.ontoggle=fill
        if(word===query.replace(/\s/g,'')) { group.open=true; fill() }
      }
      offset+=12
      more.hidden=offset>=found.length
    }
    refresh=()=>{
      const q=query.normalize().replace(/\s/g,'')
      found=names.filter(w=>w.includes(q)&&(!(level.selectedIndex||subject.selectedIndex)||terms[w][0].some(matches)))
      if(found.includes(q))found=[q,...found.filter(w=>w!==q)]
      status.textContent=found.length.toLocaleString('ko')+'개 · 낱말을 눌러 뜻을 펼쳐 보세요.'
      results.replaceChildren()
      offset=0
      append()
    }
    input.oninput=()=>{query=input.value;refresh()}
    level.onchange=()=>{subjects();refresh()}
    subject.onchange=refresh
    refresh()
  }
  function read(scanning:boolean){
    if(scanning && lens){
      controller=new AbortController()
      const path=offline?'./lens/':import.meta.env.BASE_URL+'engine/lens/'
      const box=el(body,'div')
      lens(box,new URL(path,location.href),text=>{input.value=text;update()},controller.signal)
      const stop=()=>controller?.abort()
      window.addEventListener('pagehide',stop,{once:true,signal:controller.signal})
    }
    el(body,'p','점선은 단서가 적어 먼저 추천한 뜻이에요. 색칠된 낱말을 눌러 뜻을 확인하거나 바꿔 보세요.','intro')
    const input=el(body,'textarea')
    input.placeholder='문장을 써 보세요'
    input.setAttribute('aria-label','분석할 문장')
    input.rows=3
    input.spellcheck=false
    input.autocomplete='off'
    input.maxLength=1200
    input.value=sentence
    const examples=el(body,'div','','row')
    if(scanning)examples.hidden=true
    if(offline) button(examples,'강도',()=>{input.value=initial;update()})
    const selected=new Map<number,number>()
    for(const [i,label] of ['수상','분자','증발','부상'].entries()) button(examples,label,()=>{input.value=samples[i];update()})
    button(examples,'지우기',()=>{input.value='';update();input.focus()})
    const preview=el(body,'p','','preview')
    const status=el(body,'small')
    status.setAttribute('role','status')
    const results=el(body,'div')
    refresh=()=>{
      results.replaceChildren()
      preview.replaceChildren()
      preview.hidden=!sentence
      const hits=recommend(sentence,!/^(나의|저의|제가|너의|그의)$/.test(sentence.trim()))
      let pos=0, pending=0
      for(const hit of hits) {
        const {word,start,at}=hit
        const choices=choicesFor(word)
        const pick=selected.get(start)
        const best=choices.findIndex(v=>v.origin===hit.origin && v.gloss===hit.gloss)
        const active=pick??(best>=0?best:Math.max(0,choices.findIndex(v=>v.origin===hit.origin)))
        const origin=choices[active].origin
        const provisional=pick===undefined && hit.provisional
        if(provisional)pending++
        const group=el(results,'section','','result')
        group.tabIndex=-1
        preview.append(sentence.slice(pos,start))
        pos=start
        const token=button(preview,'',()=>group.focus(),'token')
        token.setAttribute('aria-label',word+(provisional?' 추천 뜻 보기':' 뜻 보기'))
        for(const [i,offset] of at.entries()){
          token.append(sentence.slice(pos,offset))
          const glyph=el(token,'span',sentence[offset],provisional?'pending':'')
          const entry=part(word[i],origin[i])
          if(entry)glyph.style.color=entry.color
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
        card(group,word,c.origin,pick===undefined?hit.gloss||c.gloss:c.gloss,c.topics)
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
      preview.append(sentence.slice(pos))
      status.textContent=!sentence.trim()?'문장을 입력하거나 예시를 골라 보세요.':!hits.length?'색을 입힐 한자어를 찾지 못했어요. 낱말을 직접 검색할 수도 있어요.':
        '찾은 낱말 '+hits.length+'개'+(pending?' · 점선 추천 '+pending+'개':'')
      if(!hits.length && sentence.trim()){
        const k=sentence.trim().replace(/\s/g,'')
        const close=names.filter(t=>t.startsWith(k)||k.startsWith(t)).slice(0,4)
        const links=el(results,'div','','row')
        for(const w of close)button(links,w,()=>{query=w;change(true)})
        button(links,'교과 어휘에서 찾기',()=>{query=close.length?k:'';change(true)})
      }
    }
    function update(){sentence=input.value;if(scanning)recognized=sentence;selected.clear();refresh()}
    input.oninput=()=>{if(input.value.length>1200) input.value=input.value.slice(0,1200); update()}
    refresh()
  }
  change(browse,!!camera && new URLSearchParams(location.search).get('study')==='lens')
  host.querySelector<HTMLButtonElement>('header button')?.focus({preventScroll:true})
  const off=subscribeFeed(()=>refresh())
  dialog.addEventListener('close',()=>{controller?.abort();off()},{once:true})
}
