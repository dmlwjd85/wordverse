'use strict'
const $ = id => document.getElementById(id)
const { analyze, part, choicesFor, palette } = Bichum
const field = $('sentence')
$('toboard').onclick=()=>chrome.runtime.sendMessage({to:'bichum-class',text:field.value.slice(0,600)})
const toggle = $('toggle')
const examples = ['수상 스키 대회에서 수상했어요.', '축구 선수들이 강도 높은 훈련을 했다. 강철과 합금의 강도를 쟀다.', '발목 부상을 입었어요. 대회에서 부상으로 상금을 받았어요.']
let hits = [], current = 0, sample = 0, edited = false, tabId
const picks = new Map()
function add(parent, tag, text, cls='') {
  const node = document.createElement(tag)
  node.className = cls
  node.textContent = text
  parent.append(node)
  return node
}
function glyph(parent, ch, root) {
  const info = root && part(ch, root)
  const node = add(parent,'b',ch)
  if (info) Bichum.sense(node,info)
}
function wordLabel(parent, word, origin) {
  const b = add(parent,'b','')
  ;[...word].forEach((ch,i)=>glyph(b,ch,origin?.[i]))
}
function showReadings(sound, activeKey) {
  const rows=Bichum.readings(sound)
  const box=$('meaning')
  box.replaceChildren()
  const title=add(box,'div','','title')
  add(title,'b',sound)
  add(title,'small','확정된 뜻 '+rows.length+'개')
  if (activeKey) add(title,'button','풀이로 돌아가기').onclick=describe
  if (!rows.length) {add(box,'p','아직 등록된 뜻이 없어요.');return}
  let active
  for (const row of rows) {
    const line=add(box,'div','','reading')
    if(row.key===activeKey) {
      line.classList.add('here')
      active=line
    }
    const badge=add(line,'small',colors[row.grade-1])
    Bichum.finish.glyph(badge,row.color)
    glyph(add(line,'span',row.meaning,'tag'),sound,row.key[1])
    add(line,'small',row.examples.join(' · '))
  }
  box.scrollTop=active ? Math.max(0,active.offsetTop-box.clientHeight/2) : 0
}
function describe() {
  const box = $('meaning')
  box.replaceChildren()
  box.scrollTop = 0
  $('pos').textContent = (current+1)+' / '+hits.length
  const hit = hits[current]
  if (!hit) return
  const chosen = picks.get(current) || hit
  const title = add(box,'div','','title')
  wordLabel(title,hit.word,chosen.origin)
  add(title,'small',picks.has(current)?'직접 선택':hit.basis==='한자 병기'?'원문에 적힌 한자':hit.provisional?'추천 · '+hit.basis:hit.clue?(hit.learned?'예문 단서 · ':'문맥 단서 · ')+hit.clue:hit.basis||'교과 어휘')
  if (!picks.has(current) && hit.provisional && hit.basis!=='한자 병기') {
    add(title,'button','이 뜻이 맞아요').onclick=()=>{picks.set(current,hit);preview()}
  }
  if (chosen.origin) {
    add(box,'p',chosen.gloss || '글자별 뜻을 살펴보세요.')
    const parts = add(box,'div','','parts')
    ;[...hit.word].forEach((ch,i)=>{
      const root=chosen.origin[i], info=part(ch,root,chosen.origin)
      if (info) {
        const tag=add(parts,'button',info.meaning,'tag')
        tag.title=ch+'의 모든 뜻 보기'
        glyph(tag,ch,root)
        tag.onclick=()=>showReadings(ch,info.key)
      }
    })
  }
  const options=choicesFor(hit.word)
  if (options.length>1 || !hit.origin || picks.has(current)) {
    const more=add(box,'details','')
    add(more,'summary',chosen.origin?'다른 뜻 확인':'뜻 후보 '+options.length+'개')
    more.open=!chosen.origin
    if (picks.has(current)) add(more,'button','자동 분석으로 되돌리기').onclick=()=>{
      picks.delete(current); preview()
    }
    for (const v of options) {
      if (chosen.origin===v.origin && (v.gloss===chosen.gloss || options.filter(x=>x.origin===v.origin).length===1)) continue
      const option=add(more,'button','')
      wordLabel(option,hit.word,v.origin)
      option.append(v.gloss||'이 뜻으로 선택')
      option.onclick=()=>{picks.set(current,v);preview()}
    }
  }
}
function select(i) {
  current=i
  const tokens=$('preview').querySelectorAll('button')
  tokens.forEach((t,j)=>t.setAttribute('aria-pressed',String(i===j)))
  const token=tokens[current]
  if (token) {
    const holder=$('preview')
    const y=token.getBoundingClientRect().top-holder.getBoundingClientRect().top
    if (y<0 || y+token.offsetHeight>holder.clientHeight) holder.scrollTop+=y-10
  }
  describe()
}
function preview() {
  const target=$('preview'),text=field.value
  target.replaceChildren()
  let pos=0,pending=0
  hits.forEach((hit,i)=>{
    target.append(text.slice(pos,hit.start))
    const origin=(picks.get(i)||hit).origin
    const provisional=hit.provisional && hit.basis!=='한자 병기' && !picks.has(i)
    if (provisional) pending++
    const b=add(target,'button','','token'+(provisional?' pending':''))
    if (provisional) b.setAttribute('aria-label',hit.word+' 추천 뜻 보기')
    b.onclick=()=>select(i)
    let off=hit.start
    hit.at.forEach((at,j)=>{
      b.append(text.slice(off,at))
      glyph(b,text[at],origin?.[j])
      off=at+1
    })
    pos=hit.end
  })
  if (hits.length) target.append(text.slice(pos))
  $('nav').hidden=hits.length<2
  $('status').textContent=hits.length?'낱말 '+hits.length+'개 · '+(pending?'점선 추천 '+pending+'개':'낱말을 눌러 뜻을 보세요'):text.trim()?(/^(나의|저의|제가|너의|그의)(?:\s|$)/.test(text.trim())?'대명사와 조사는 색을 입히지 않아요.':'표시할 한자어가 없어요. 비춤 사전에서 찾아보세요.'):'웹페이지에서 문장을 선택하고 비춤 필터를 열어 보세요.'
  select(current)
  if (/^[가-힣]$/u.test(text.trim())) {
    $('status').textContent='한 글자 검색 · 색깔별 뜻과 관련 낱말'
    showReadings(text.trim())
  }
}
function refresh(label,focus=0,ctx) {
  $('label').textContent=label
  const direct=label==='직접 입력' && !/^(나의|저의|제가|너의|그의)$/.test(field.value.trim())
  hits=analyze(field.value,direct,ctx)
  current=Math.max(0,hits.findIndex(h=>h.start<=focus && focus<h.end))
  picks.clear()
  preview()
}
function loadText(text,label,focus=0,ctx) {
  $('clip').hidden=text.length<=1200
  field.value=text.slice(0,1200)
  refresh(label,focus,ctx)
}
field.oninput=()=>{edited=true;$('clip').hidden=true;refresh('직접 입력')}
$('prev').onclick=()=>select((current+hits.length-1)%hits.length)
$('next').onclick=()=>select((current+1)%hits.length)
$('clear').onclick=()=>{edited=true;loadText('','직접 입력');field.focus()}
$('sample').onclick=()=>{edited=true;loadText(examples[sample++%examples.length],'문장 · 한 글자 검색')}
$('key').onclick=()=>{
  const guide=$('guide')
  guide.hidden=!guide.hidden
  $('key').setAttribute('aria-expanded',String(!guide.hidden))
  if(!guide.hidden) guide.scrollIntoView({block:'nearest'})
}
const colors=['빨강','주황','노랑','초록','파랑','남색','보라','분홍','은빛','금빛']
palette.forEach((c,i)=>{
  add(document.querySelector('.stripe'),'i','').style.background=Bichum.finish.swatch(c)
  const row=add(document.querySelector('ol'),'li','')
  add(row,'i','').style.background=Bichum.finish.swatch(c)
  row.append((i+1)+'위'+(i===9?'부터':'')+' · '+colors[i])
})
const lesson=$('lesson')
let ice=false
function explainMode(){
  const on=toggle.getAttribute('aria-checked')==='true'
  $('toggle-title').textContent=on?(lesson.checked?'수업 필터 끄기':'페이지 색 지우기'):(lesson.checked?'이 수업에 색 입히기':'이 페이지에 색 입히기')
  $('lesson-note').textContent=lesson.checked?'현재 탭의 보이는 화면을 주기적으로 캡처해 기기에서만 읽어요. 학생 정보가 보일 때는 꺼 주세요.':'그림과 슬라이드까지 읽으려면 선택하세요.'
  if(!on)$('hint').textContent=lesson.checked?(ice?'아이스크림 · 슬라이드가 바뀌면 다시 읽어요.':'그림과 슬라이드까지 읽어요.'):'제목과 본문을 기기 안에서 함께 읽어요.'
}
lesson.onchange=explainMode
function showState(state) {
  toggle.disabled=false
  toggle.setAttribute('aria-checked',String(state.on))
  $('lesson-options').hidden=false
  lesson.disabled=!!state.on
  if(state.on)lesson.checked=!!state.board
  $('hint').textContent=state.message || (state.on ? state.count+'개 표시 · 클릭 또는 1초 머물러 뜻 보기'+(state.partial?' · 일부만 표시':'') : '제목과 본문을 기기 안에서 함께 읽어요.')
  explainMode()
}
function restricted() {
  $('lesson-options').hidden=true
  toggle.disabled=true
  toggle.setAttribute('aria-checked','false')
  $('toggle-title').textContent='이 탭에서는 본문을 읽을 수 없어요'
  $('hint').textContent='파일 열기 또는 문장 붙여넣기를 이용하세요.'
}
async function page(action) {
  const [{result}] = await chrome.scripting.executeScript({
    target:{tabId}, world:'ISOLATED',args:[action,lesson.checked],
    func:async(cmd,board)=>{
      if(cmd==='off')globalThis.__bichumBoard?.('off')
      if(cmd==='on'&&board)globalThis.__bichumBoard?.('on')
      const result=await globalThis.__bichumReader?.(cmd)
      if(!result?.on&&board)globalThis.__bichumBoard?.('off')
      if(result?.on && board)return {...result,...globalThis.__bichumBoard('status')}
      return result
    }
  })
  if (!result) throw Error('Page unavailable')
  return result
}
toggle.onclick=async()=>{
  toggle.disabled=true
  try {
    const active=toggle.getAttribute('aria-checked')==='true'
    if (!active) await chrome.scripting.executeScript({target:{tabId},world:'ISOLATED',files:['scope.js','engine-lite.js','ask.js','paint.js',...(lesson.checked?['board.js']:[])]})
    const result=await page(active?'off':'on')
    showState(result)
    if(result.board&&result.on)window.close()
  } catch {restricted()}
}
// Chrome retains user overrides, and a shortcut can be unassigned due to a conflict.
async function showShortcut(inViewer){
  let assigned
  try{
    const commands=await chrome.commands.getAll()
    assigned=commands.find(c=>c.name==='bichum-quick')?.shortcut||commands.find(c=>c.name==='toggle-ice-viewer')?.shortcut||''
  }catch{}
  const label=assigned?'바로 실행 / 끄기　'+assigned:assigned===''?'통합뷰어 단축키가 지정되지 않았어요.':'단축키 설정에서 현재 키를 확인하세요.'
  $('assigned').textContent=label
  if(inViewer){
    $('viewer-key').textContent=label+' · 범위는 Chrome으로 지정하세요.'
    $('viewer-key').hidden=false
  }
}
$('shortcuts').onclick=async()=>{
  try{await chrome.tabs.create({url:'chrome://extensions/shortcuts'})}
  catch{$('assigned').textContent='주소창에 chrome://extensions/shortcuts 를 입력하세요.'}
}
showShortcut(false)
async function start() {
  loadText(examples[0],'문장 · 한 글자 검색')
  try {
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
    tabId=tab.id
    if(tab.url&&chrome.runtime?.sendMessage){
      const url=new URL(tab.url)
      if(url.protocol==='https:'&&/(^|\.)i-scream\.co\.kr$/i.test(url.hostname)&&/^\/multiview\//i.test(url.pathname)){
        chrome.runtime.sendMessage({to:'bichum-popup',tabId}).catch(()=>{})
        window.close()
        return
      }
    }
    const [{result}]=await chrome.scripting.executeScript({
      target:{tabId},world:'ISOLATED',
      func:()=>{
        if(!/^https?:$/.test(location.protocol) || document.contentType!=='text/html')return null
        const state={...(globalThis.__bichumReader?.('status')||{on:false}),...globalThis.__bichumBoard?.('status'),ice:/(^|\.)i-scream\.co\.kr$/i.test(location.hostname),viewer:/^\/multiview\//i.test(location.pathname)}
        const sel=getSelection()
        if (!sel?.rangeCount || sel.isCollapsed) return {state}
        const r=sel.getRangeAt(0), n=r.startContainer
        const blocked=el=>el?.closest?.('textarea,input,select,[contenteditable],[role="textbox"]')
        if (blocked(document.activeElement) || blocked(n.parentElement) || blocked(r.endContainer.parentElement))return {state}
        const text=sel.toString().slice(0,1201)
        if (text.length>1 && text.trim().length<=8 && n.nodeType===3 && r.endContainer===n && /^[가-힣]+$/.test(text)) {
          const left=n.data.slice(Math.max(0,r.startOffset-34),r.startOffset).split(/[.!?。\n]/).pop()
          const right=n.data.slice(r.endOffset,r.endOffset+34).split(/[.!?。\n]/)[0]
          return {state,text:left+text+right,focus:left.length,context:!!(left||right)}
        }
        return {state,text}
      }
    })
    if (!result) return restricted()
    ice=!!result.state.ice
    const viewer=ice && result.state.viewer
    if(viewer)showShortcut(true)
    lesson.checked=result.state.on?!!result.state.board:viewer
    if(!edited && result.text?.trim()){
      let ctx
      if(result.text.trim().length>1){
        try{
          const target={tabId}
          if(!result.state.on)await chrome.scripting.executeScript({target,world:'ISOLATED',files:['scope.js']})
          const [{result:scope}]=await chrome.scripting.executeScript({target,world:'ISOLATED',func:()=>globalThis.__bichumSelection?.()})
          if(scope)ctx={school:scope.school,lesson:scope.lesson,encyclopedia:scope.encyclopedia,annotations:new Map(scope.annotations||[]),headline:scope.headline,article:scope.article,levels:scope.levels.map(list=>new Map(list))}
        }catch{/* Keep local selection usable on pages that limit scripts. */}
      }
      if(edited)return showState(result.state)
      loadText(result.text,result.context?'선택한 낱말과 문맥':'선택한 문장',result.focus,ctx)
    } else if(!edited) sample=1
    showState(result.state)
  } catch {restricted()}
}
start()
