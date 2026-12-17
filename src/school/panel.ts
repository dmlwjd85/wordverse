import { analyze, terms, sources, part, choicesFor } from './index'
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
export function render(dialog:HTMLDialogElement,initial:string,browse:boolean,offline=false){
  dialog.replaceChildren()
  const host=el(dialog,'div').attachShadow({mode:'open'})
  el(host,'style',css)
  if (!offline) {
    const head=el(host,'header')
    el(head,'strong','교과 사전')
    const link=el(head,'a','오프라인 사전 ↗')
    link.href=import.meta.env.BASE_URL+'engine/'
    link.target='_blank'
    link.rel='noopener noreferrer'
    button(head,'닫기',()=>dialog.close())
  }
  const main=el(host,'main')
  const tabs=el(main,'nav')
  const context=button(tabs,'문장 분석',()=>change(false))
  const list=button(tabs,'교과 어휘',()=>change(true))
  const body=el(main,'section')
  const credit=el(main,'details')
  el(credit,'summary','자료 출처와 이용 조건')
  el(credit,'p',notice)
  if (offline) {
    el(credit,'p','비춤 언어 엔진 2.0 베타 · 2026년 12월판\n사전 예문과 구 표현 12,603건으로 문맥 단서를 수집했습니다. 한국어 위키백과의 35만 문장으로 단서의 빈도를 계산했습니다. 한자가 병기된 8,703건은 뜻을 연결하는 데에도 활용했습니다. 자동 추천에는 오류가 있을 수 있습니다.\n한국어 위키백과 기여자 · 2025-06-11 덤프 · Chang-Su/ko-wiki-250611\nhttps://ko.wikipedia.org/ · https://creativecommons.org/licenses/by-sa/4.0/\n국립국어원 사전의 일부 뜻풀이와 용례를 추출·정리했습니다. 원문과 사용자의 문장은 모델에 저장하지 않습니다.')
  }
  let sentence=browse?'':initial||samples[0], query=browse?initial:''
  let refresh=()=>{}
  function change(search:boolean) {
    context.setAttribute('aria-pressed',String(!search))
    list.setAttribute('aria-pressed',String(search))
    body.replaceChildren()
    if(search) catalog()
    else read()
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
        el(title,'small',tags.slice(0,2).join(' · ')||'보충 어휘')
        const fill=()=>{
          if(!group.open||group.childElementCount>1) return
          for (const {origin,topics,gloss} of choicesFor(word)) card(group,word,origin,gloss,topics)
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
  function read(){
    if(offline) el(body,'p','앞뒤 표현으로 뜻을 찾습니다. 점선이 있는 낱말은 아래에서 직접 뜻을 골라 보세요.','intro')
    else el(body,'p','문장에 어울리는 뜻을 찾아요. 단서가 부족하면 색을 비워 둬요.')
    const input=el(body,'textarea')
    input.placeholder='문장을 써 보세요'
    input.setAttribute('aria-label','분석할 문장')
    input.rows=3
    input.spellcheck=false
    input.autocomplete='off'
    input.maxLength=1200
    input.value=sentence
    const examples=el(body,'div','','row')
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
      const hits=analyze(sentence)
      let pos=0, pending=0
      for(const hit of hits) {
        const {word,start,at}=hit
        const choices=choicesFor(word)
        const pick=selected.get(start)
        const origin=pick===undefined?hit.origin:choices[pick].origin
        for(const [i,offset] of at.entries()){
          preview.append(sentence.slice(pos,offset))
          const glyph=el(preview,'span',sentence[offset])
          const entry=origin&&part(word[i],origin[i])
          if(entry)glyph.style.color=entry.color
          else if(!origin)glyph.className='pending'
          pos=offset+1
        }
        const group=el(results,'section')
        const info=el(group,'div','','row')
        if(!origin)pending++
        el(info,'small',pick!==undefined?'직접 고른 뜻':!origin?word+' · 뜻을 골라 보세요':hit.clue?(hit.learned?'예문 단서 · ':'문맥 단서 · ')+hit.clue:'교과 어휘')
        if(pick!==undefined)button(info,'선택 취소',()=>{selected.delete(start);refresh()})
        const options=el(group,'details')
        el(options,'summary',origin?'다른 뜻 확인':'뜻 후보 '+choices.length+'개')
        options.open=!origin
        let shown=false
        for (const [i,c] of choices.entries()) {
          const current=pick!==undefined?i===pick:origin===c.origin && (!hit.gloss||hit.gloss===c.gloss||choices.filter(v=>v.origin===origin).length===1)
          const box=card(current?group:options,word,c.origin,current&&pick===undefined?hit.gloss||c.gloss:c.gloss,c.topics)
          if(current)shown=true
          else button(box,'이 뜻 선택',()=>{selected.set(start,i);refresh()})
        }
        if(shown && choices.length===1)options.remove()
        else group.append(options)
      }
      preview.append(sentence.slice(pos))
      status.textContent=!sentence?'문장을 입력하거나 예시를 골라 보세요.':!hits.length?'이 문장에서 교과 어휘를 찾지 못했어요.':
        '찾은 낱말 '+hits.length+'개 · 뜻 확인 '+pending+'개'
    }
    function update(){sentence=input.value;selected.clear();refresh()}
    input.oninput=()=>{if(input.value.length>1200) input.value=input.value.slice(0,1200); update()}
    refresh()
  }
  change(browse)
  host.querySelector<HTMLButtonElement>('header button')?.focus({preventScroll:true})
  const off=subscribeFeed(()=>refresh())
  dialog.addEventListener('close',off,{once:true})
}
