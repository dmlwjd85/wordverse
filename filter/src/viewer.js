// Only the HTTPS multiview top document gets a launcher. No screen or lesson
// text is read before a trusted user action. Keep the engine in the isolated world.
;(() => {
  'use strict'
  const here=()=>window===top&&location.protocol==='https:'&&/(^|\.)i-scream\.co\.kr$/i.test(location.hostname)&&/^\/multiview\//i.test(location.pathname)
  if(!here()||globalThis.__bichumViewer)return
  let key='',quick='',actionKey='',last,wait,ready=false,failed=false
  const host=document.createElement('div')
  host.style.cssText='all:initial!important;display:contents!important;pointer-events:none!important'
  const shadow=host.attachShadow({mode:'closed'})
  const button=document.createElement('button')
  button.type='button'
  button.style.cssText='position:fixed;z-index:2147483646;right:clamp(110px,10vw,220px);bottom:7px;display:flex;align-items:center;gap:9px;pointer-events:auto;cursor:pointer;background:#10283b;color:#bfffe9;border:1px solid #78d8c5;font:700 15px/1.4 system-ui,sans-serif;border-radius:12px;padding:6px 13px;box-shadow:0 2px 7px #0003'
  const label=document.createElement('span'),hint=document.createElement('kbd')
  hint.style.cssText='padding:2px 6px;background:#ffffff20;border-radius:5px;color:white;font:600 13px system-ui,sans-serif'
  button.append(label,hint)
  shadow.append(button)
  function paint(note=''){
    const active=!!globalThis.__bichumBoard?.('status')?.board
    button.style.display=active||!here()?'none':'flex'
    label.textContent=note||(failed?'수업 창을 새로고침하세요':'비춤 켜기')
    hint.hidden=!(quick||key||actionKey)||!!note||failed
    hint.textContent=quick||key||actionKey
    button.title='수업 화면을 기기에서만 읽습니다. 학생 정보가 보이기 전에 꺼 주세요.'
  }
  function mount(){
    if(!here()||!document.documentElement)return
    const full=document.fullscreenElement
    const parent=full&&!full.matches('iframe,video,img,canvas,object,embed')?full:document.documentElement
    if(host.parentElement!==parent)parent.append(host)
    paint()
  }
  async function lookup(){
    if(!here())return
    try{
      const settings=await chrome.runtime.sendMessage({to:'bichum-viewer',command:'binding'})
      if(settings){
        key=settings.key||''
        quick=settings.quick||''
        actionKey=settings.actionKey||''
        paint()
      }
    }catch{if(!chrome.runtime?.id){failed=true;paint()}}
  }
  function trigger(source){
    if(!here()||document.hidden||!document.hasFocus())return
    if(!chrome.runtime?.id){failed=true;paint();return}
    const now=performance.now()
    // A physical key may arrive via both Chrome and the page. Only consume
    // duplicate paths, never two consecutive deliberate clicks.
    const nativeGrant=['menu','action','command'].includes(source)
    const currentBoard=globalThis.__bichumBoard
    if(last&&last.source!==source&&now-last.at<650&&[last.source,source].includes('key')&&
      [last.source,source].some(v=>['command','global','action'].includes(v))){
      if(nativeGrant&&currentBoard?.('status').needsGrant)currentBoard('resume')
      return
    }
    last={source,at:now}
    if(!ready){
      wait=source
      paint('비춤 준비 중')
      return
    }
    const board=globalThis.__bichumBoard
    const reader=globalThis.__bichumReader
    if(!board||!reader){failed=true;paint();return}
    try{
      const current=board('status')
      if(current.board && current.needsGrant && (nativeGrant||source==='key'||source==='global')){
        board('resume')
        return
      }
      if(current.board){
        board('off')
        reader('off')
      }else{
        if(reader('status').on)reader('off')
        board('on')
        reader('on')
      }
      paint()
    }catch{
      board('off')
      reader('off')
      paint('시작 실패 · 다시 켜기')
    }
  }
  globalThis.__bichumViewer={paint,trigger,shortcut:()=>quick||actionKey||key}
  chrome.runtime.onMessage.addListener((m,sender,reply)=>{
    if(m?.to!=='bichum-launch'||sender.id!==chrome.runtime.id||sender.tab||!here())return
    if(!['menu','action','command','global'].includes(m.source))return
    if(!document.hasFocus()||document.hidden){reply({handled:false});return}
    trigger(m.source)
    reply({handled:true})
  })
  button.addEventListener('pointerdown',e=>{if(e.isTrusted){e.preventDefault();e.stopPropagation()}})
  button.addEventListener('click',e=>{
    if(!e.isTrusted)return
    e.preventDefault();e.stopPropagation()
    trigger('button')
  })
  function matches(e,shortcut){
    const parts=shortcut.toLowerCase().split('+')
    const name=parts.pop()
    if(!/^[a-z0-9]$/.test(name)||!parts.length)return false
    return e.altKey===parts.includes('alt')&&e.ctrlKey===parts.includes('ctrl')&&e.shiftKey===parts.includes('shift')&&
      e.metaKey===parts.includes('command')&&
      (e.code==='Key'+name.toUpperCase()||e.code==='Digit'+name)
  }
  // Match only the configured command when Chrome leaves the keystroke to
  // the viewer. Never inspect typed text or handle synthetic key events.
  window.addEventListener('keydown',e=>{
    if(!here()||!e.isTrusted||e.repeat||e.isComposing||e.getModifierState('AltGraph')||
      !document.hasFocus()||document.hidden||document.designMode==='on'||
      e.composedPath().some(t=>t?.isContentEditable||t?.matches?.('input,textarea,select,[role=textbox],[role=searchbox]')))return
    if(!matches(e,key)&&!matches(e,actionKey)&&!matches(e,quick))return
    // Do not cancel the browser accelerator. Only Chrome's native command
    // event can grant activeTab for a frame served by another origin.
    e.stopImmediatePropagation()
    trigger('key')
  },true)
  function init(){
    if(ready)return
    ready=true
    mount()
    if(wait){const source=wait;wait=null;last=null;trigger(source)}
  }
  addEventListener('focus',e=>{if(e.target===window)lookup()})
  addEventListener('pageshow',()=>{mount();lookup()})
  document.addEventListener('fullscreenchange',mount)
  document.addEventListener('DOMContentLoaded',init,{once:true})
  if(document.readyState!=='loading')init()
  lookup()
})()
