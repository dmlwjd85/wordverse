// MV3. Only the injected script in a user-activated tab can initiate a single frame.
// The screenshot is passed to the private extension document, never to a web page.
'use strict'
const room=chrome.runtime.getURL('board-ocr.html')
let creating,lastCapture=0,inFlight,owner,permittedSlide
function limited(task,ms){
  let timer
  return Promise.race([task,new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(Error('timeout')),ms)
  })]).finally(()=>clearTimeout(timer))
}
async function prepare(){
  if(!creating)creating=(async()=>{
    if(!(await chrome.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT'],documentUrls:[room]})).length)
      await chrome.offscreen.createDocument({url:'board-ocr.html',reasons:['WORKERS'],justification:'사전을 한 번만 올려 두고, 수업 화면의 글자를 기기 안에서 읽습니다.'})
  })().finally(()=>{creating=null})
  await creating
}
// 사전은 방 한 곳에만 올린다. 화면마다 다시 읽지 않는다.
const screen=['scope.js','engine-lite.js','ask.js','paint.js']
const dictionary=['engine.js','context-data.js','context.js']
async function selected(tab){
  const window=await chrome.windows.get(tab.windowId)
  if(!window.focused||window.state==='minimized')return false
  const [active]=await chrome.tabs.query({windowId:tab.windowId,active:true})
  return active?.id===tab.id && !active.discarded && (!active.url||active.url===tab.url)
}
async function frame(m,sender){
  const tab=sender.tab
  const key=tab.id+':'+sender.documentId+':'+m.token
  if(m.command==='forget'){
    if(permittedSlide===key)permittedSlide=null
    if(owner===key){
      owner=null
      if(inFlight?.key===key)inFlight=null
      await chrome.runtime.sendMessage({to:'bichum-ocr',key,forget:true}).catch(()=>{})
    }
    return {paused:true}
  }
  const viewer=isViewer(sender.url)
  const direct=m.command==='slide'
  if(direct && (!viewer||permittedSlide!==key||typeof m.image!=='string'||
    m.image.length>12*1024*1024||!m.image.startsWith('data:image/png;base64,')))return {paused:true}
  if(inFlight||(!direct&&Date.now()-lastCapture<700))return {wait:true}
  // An interrupted worker must never lock all subsequent slide reads.
  const request={key}
  inFlight=request
  const current=()=>owner===key&&inFlight===request
  let error='수업 창을 다시 선택해 주세요'
  try{
    if(!await selected(tab))return {paused:true}
    if(!direct)permittedSlide=null
    owner=key
    error='글자 인식 도구를 시작하지 못했습니다'
    await limited(prepare(),4500)
    if(!current()||!await selected(tab))return {paused:true}
    lastCapture=Date.now()
    // captureVisibleTab returns the active viewport, so recheck the bound window
    // and tab after the asynchronous call as well. Never analyse a mismatched frame.
    error='화면 캡처 제한 · 수업 창에서 필터를 다시 켜세요'
    let image
    if(direct)image=m.image
    else try{
      image=await limited(chrome.tabs.captureVisibleTab(tab.windowId,{format:'png'}),4000)
    }catch(err){
      // Transient capture errors and policy restrictions need different
      // handling. Neither is solved by asking the teacher to rebind keys.
      const detail=String(err?.message||'')
      if(/MAX_CAPTURE_VISIBLE_TAB|quota|too many calls/i.test(detail))return {wait:true}
      if(/policy|administrator|DLP|disabled by/i.test(detail))
        return {error:'관리자 정책으로 화면 캡처가 제한됐어요'}
      if(/timeout|image readback|failed to capture|view is invisible/i.test(detail))
        return {error:'화면이 아직 준비되지 않았어요. 잠시 후 다시 읽을게요'}
      // Global shortcuts do not grant activeTab. Accept only a page-readable
      // lesson image from this exact content-script session, never another tab.
      if(!viewer||!current()||!await selected(tab))return {error}
      permittedSlide=key
      return {noCapture:true}
    }
    if(!current()||!await selected(tab))return {paused:true}
    if(image.length>32*1024*1024)return {error:'크기가 큰 화면이에요. 창 크기를 줄여 주세요.'}
    error='본문 인식 지연 · 잠시 후 재시도'
    const reply=await limited(chrome.runtime.sendMessage({to:'bichum-ocr',key,image,area:direct?[0,0,1,1]:m.area,probe:m.probe,stencil:m.stencil,skip:!direct&&Array.isArray(m.skip)?m.skip.slice(0,240):[],viewer,enhance:viewer&&!!m.enhance}),viewer?27500:22000)
    if(!current()||!await selected(tab))return {paused:true}
    return reply||{error:'수업 인식을 다시 켜 주세요.'}
  }catch{
    if(current())chrome.runtime.sendMessage({to:'bichum-ocr',key,forget:true}).catch(()=>{})
    return {error}
  }finally{if(inFlight===request)inFlight=null}
}
// Lesson text inside the viewer's frames. The top viewer decides whether the
// filter is on; frames only colour their own words and report the result.
const lessonHost=/(^|\.)i-scream\.co\.kr$/i
function framePattern(raw){
  try{
    const url=new URL(raw)
    if(url.protocol!=='https:'||url.port||/(?:login|sign[-_]?in|payment|password|accounts\.|auth\.)/i.test(url.hostname))return
    return url.origin+'/*'
  }catch{}
}
const toTop=(tabId,m)=>chrome.tabs.sendMessage(tabId,m,{frameId:0}).catch(()=>{})
async function lessonFrame(m,sender){
  const tabId=sender.tab.id
  if(sender.frameId===0){
    if(!isViewer(sender.url))return
    if(m.command==='set'){
      await chrome.tabs.sendMessage(tabId,{to:'bichum-frame-set',on:!!m.on}).catch(()=>{})
      return {done:true}
    }
    if(m.command==='alive'&&Array.isArray(m.ids)){
      const ids=m.ids.slice(0,24).filter(id=>typeof id==='string')
      const live=await Promise.all(ids.map(id=>chrome.tabs.sendMessage(tabId,{to:'bichum-frame-ping'},{documentId:id}).then(v=>v===true,()=>false)))
      return {ids:ids.filter((_,i)=>live[i])}
    }
    if(m.command==='picture'&&typeof m.id==='string')
      return limited(chrome.tabs.sendMessage(tabId,{to:'bichum-frame-picture'},{documentId:m.id}),4000).catch(()=>null)
    const pattern=framePattern(m.origin)
    if(!pattern)return
    if(m.command==='access')return {allowed:await chrome.permissions.contains({origins:[pattern]})}
    if(m.command==='ask'){
      await chrome.windows.create({url:'allow.html#'+encodeURIComponent(new URL(m.origin).origin),type:'popup',width:470,height:430})
      return {asked:true}
    }
    return
  }
  const state=await toTop(tabId,{to:'bichum-frame-state'})
  if(!state?.on)return {on:false}
  if(m.command==='load'){
    await chrome.scripting.executeScript({target:{tabId,documentIds:[sender.documentId]},world:'ISOLATED',files:screen})
    return {loaded:true}
  }
  if(m.command==='hello')toTop(tabId,{to:'bichum-frame-top',command:'hello',id:sender.documentId})
  if(m.command==='report'&&m.report)toTop(tabId,{to:'bichum-frame-top',command:'report',id:sender.documentId,report:m.report})
  if(m.command==='escape')toTop(tabId,{to:'bichum-frame-top',command:'escape'})
  return {on:true}
}
// A lesson served from another address needs one explicit approval by the
// teacher. Keep the launcher registered for exactly the approved addresses.
async function syncFrames(){
  const {origins=[]}=await chrome.permissions.getAll()
  const matches=origins.filter(o=>{
    try{return /^https:\/\/[^*]+\/\*$/.test(o)&&!lessonHost.test(new URL(o.slice(0,-1)).hostname)}catch{return false}
  })
  const id='lesson-frames'
  await chrome.scripting.unregisterContentScripts({ids:[id]}).catch(()=>{})
  if(matches.length)await chrome.scripting.registerContentScripts([{id,matches,js:['frame.js'],allFrames:true,runAt:'document_end',persistAcrossSessions:true}])
}
chrome.permissions.onAdded.addListener(async()=>{
  await syncFrames().catch(()=>{})
  for(const tab of await chrome.tabs.query({url:'https://*.i-scream.co.kr/multiview/*'}).catch(()=>[]))
    chrome.scripting.executeScript({target:{tabId:tab.id,allFrames:true},world:'ISOLATED',files:['frame.js']}).catch(()=>{})
})
chrome.permissions.onRemoved.addListener(()=>{syncFrames().catch(()=>{})})
// Pass only the current selection through memory. The local tab consumes it once.
const lessons=new Map()
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(sender.id===chrome.runtime.id && m?.to==='bichum-class'){
    if(sender.url!==chrome.runtime.getURL('popup.html') && !isViewer(sender.url))return
    const id=crypto.randomUUID()
    lessons.set(id,String(m.text||'').slice(0,600))
    setTimeout(()=>lessons.delete(id),25000)
    chrome.tabs.create({url:chrome.runtime.getURL('classroom.html')+'#'+id}).then(()=>reply(true),()=>reply(false))
    return true
  }
  if(sender.id===chrome.runtime.id && m?.to==='bichum-consume' &&
    sender.url?.split('#')[0]===chrome.runtime.getURL('classroom.html')){
    reply(lessons.get(m.id)??null)
    lessons.delete(m.id)
    return
  }
  // An action can beat document_start on an old tab or during reload.
  // Only the extension popup can request this handoff, never a web page.
  if(m?.to==='bichum-popup'&&sender.id===chrome.runtime.id&&!sender.tab&&
      sender.url===chrome.runtime.getURL('popup.html')&&Number.isInteger(m.tabId)){
    chrome.tabs.get(m.tabId).then(async tab=>{
      if(!isViewer(tab.url)||!tab.active)return
      await chrome.action.setPopup({tabId:tab.id,popup:''}).catch(()=>{})
      await new Promise(resolve=>setTimeout(resolve,130))
      await invokeViewer(tab,'action')
    }).catch(()=>{})
    return
  }
  if(m?.to==='bichum-wake'&&sender.id===chrome.runtime.id&&sender.tab){
    prepare().then(()=>reply({ready:true}),()=>reply({}))
    return true
  }
  // Fallback without the shared room: load the dictionary into this document.
  if(m?.to==='bichum-frame-local'&&sender.id===chrome.runtime.id&&sender.tab&&sender.documentId){
    chrome.scripting.executeScript({target:{tabId:sender.tab.id,documentIds:[sender.documentId]},world:'ISOLATED',files:dictionary}).then(()=>reply({loaded:true}),()=>reply({}))
    return true
  }
  if(m?.to==='bichum-viewer'&&m.command==='binding'&&sender.id===chrome.runtime.id&&
    sender.tab&&sender.frameId===0&&isViewer(sender.url)){
    // The viewer is open: have the dictionary ready before the first click.
    prepare().catch(()=>{})
    binding(sender.tab).then(reply,()=>reply({}))
    return true
  }
  if(m?.to==='bichum-frame'&&sender.id===chrome.runtime.id&&sender.tab&&sender.documentId){
    lessonFrame(m,sender).then(reply,()=>reply())
    return true
  }
  if(m?.to!=='bichum-screen'||sender.id!==chrome.runtime.id||sender.frameId!==0||
    !sender.tab||!/^https?:\/\//.test(sender.url)||!['read','slide','forget'].includes(m.command)||
    !/^[0-9a-f-]{36}$/.test(m.token))return
  frame(m,sender).then(reply,()=>reply({error:'화면 인식이 제한됐어요. 페이지 글자만 표시합니다.'}))
  return true
})

// A Chrome popup window may have no toolbar. These two native gestures grant
// activeTab on the *viewer*, not on the lesson catalogue that opened it.
const commandName='toggle-ice-viewer'
const quickName='bichum-quick'
const switching=new Set()
function isViewer(raw){
  try{
    const url=new URL(raw)
    return /^https?:$/.test(url.protocol)&&/(^|\.)i-scream\.co\.kr$/i.test(url.hostname)&&/^\/multiview\//i.test(url.pathname)
  }catch{return false}
}
// A separate viewer may be classified as either a normal window or a
// popup. Bind the action to the verified viewer tab, regardless of its type.
async function binding(tab){
  const [commands]=await Promise.all([
    chrome.commands.getAll().catch(()=>[]),
    chrome.action.setPopup({tabId:tab.id,popup:''}).catch(()=>{})
  ])
  const shortcut=name=>commands.find(c=>c.name===name)?.shortcut||''
  return {key:shortcut(commandName),quick:shortcut(quickName),actionKey:shortcut('_execute_action')}
}
// Outside the viewer the dedicated quick command only toggles page text.
// Never capture a screen just because the user pressed a key on another site.
async function toggleText(tab){
  if(!tab?.active||!/^https?:\/\//i.test(tab.url||'')||switching.has(tab.id))return
  switching.add(tab.id)
  try{
    if(!await selected(tab))return
    const exec=(target,options)=>chrome.scripting.executeScript({target,world:'ISOLATED',...options})
    const [first]=await exec({tabId:tab.id,frameIds:[0]},{func:()=>{
      if(document.hidden||!document.hasFocus()||document.contentType!=='text/html')return 'skip'
      if(globalThis.__bichumReader?.('status').on||globalThis.__bichumBoard?.('status').board){
        globalThis.__bichumBoard?.('off')
        globalThis.__bichumReader?.('off')
        return 'off'
      }
      return globalThis.__bichumReader?'ready':'load'
    }})
    if(!first?.documentId||!['load','ready'].includes(first.result))return
    const target={tabId:tab.id,documentIds:[first.documentId]}
    if(first.result==='load')await exec(target,{files:screen})
    if(!await selected(tab))return
    await exec(target,{func:()=>{
      if(!document.hidden&&document.hasFocus())globalThis.__bichumReader('on')
    }})
  }finally{switching.delete(tab.id)}
}
async function toggleViewer(invoked,source){
  const tab=invoked?.id!=null?invoked:(await chrome.tabs.query({active:true,lastFocusedWindow:true}))[0]
  if(tab?.id==null||switching.has(tab.id))return
  switching.add(tab.id)
  try{
    const current=await chrome.tabs.get(tab.id)
    if(!current.active||current.url&&!isViewer(current.url)||!await selected(current))return
    // A global command can omit both the command tab and its URL. Route the
    // event only to the focused top frame. The isolated receiver independently
    // verifies the HTTPS origin, viewer path, visibility and focus.
    if(chrome.tabs.sendMessage){
      try{
        const reply=await chrome.tabs.sendMessage(current.id,{to:'bichum-launch',source},{frameId:0})
        if(reply?.handled)return
      }catch{/* Older open tabs may not have a launcher until refreshed. */}
    }
    if(!isViewer(current.url))return
    // Compatibility for an already-open document before an extension reload.
    const run=(target,options)=>chrome.scripting.executeScript({target,world:'ISOLATED',...options})
    const [first]=await run({tabId:current.id,frameIds:[0]},{func:()=>{
      if(!/(^|\.)i-scream\.co\.kr$/i.test(location.hostname)||!/^\/multiview\//i.test(location.pathname)||document.hidden)return 'skip'
      const board=globalThis.__bichumBoard?.('status')?.board
      if(board){
        if(globalThis.__bichumBoard('status').needsGrant){
          globalThis.__bichumBoard('resume')
          return 'resume'
        }
        globalThis.__bichumBoard('off')
        globalThis.__bichumReader?.('off')
        return 'off'
      }
      return globalThis.__bichumBoard?'ready':'load'
    }})
    if(!first?.documentId||!['load','ready'].includes(first.result))return
    // Keep the gesture bound to this document even if the lesson navigates.
    const target={tabId:current.id,documentIds:[first.documentId]}
    if(first.result==='load')await run(target,{files:[...screen,'board.js']})
    if(!await selected(current))return
    await run(target,{func:()=>{
      if(document.hidden||!/(^|\.)i-scream\.co\.kr$/i.test(location.hostname)||!/^\/multiview\//i.test(location.pathname))return
      if(globalThis.__bichumBoard('status').board)return
      if(globalThis.__bichumReader('status').on)globalThis.__bichumReader('off')
      globalThis.__bichumBoard('on')
      const result=globalThis.__bichumReader('on')
      // Picture mode works even if CSS text highlighting is unavailable.
    }})
  }finally{switching.delete(tab.id)}
}
function invokeViewer(tab,source){
  return toggleViewer(tab,source).catch(()=>{ /* Window closed, navigation, or permission revoked. */ })
}
chrome.commands.onCommand.addListener((name,tab)=>{
  if(name===quickName&&tab?.url&&!isViewer(tab.url))return toggleText(tab).catch(()=>{})
  if(name===commandName||name===quickName)return invokeViewer(tab,tab?.id!=null?'command':'global')
})
chrome.runtime.onInstalled.addListener(()=>{
  syncFrames().catch(()=>{})
  chrome.contextMenus.create({
    id:commandName,title:'비춤 필터 · 수업 화면 켜기/끄기',
    contexts:['page','selection','image','frame'],
    documentUrlPatterns:['*://*.i-scream.co.kr/multiview/*']
  })
})
chrome.contextMenus.onClicked.addListener((info,tab)=>{
  if(info.menuItemId===commandName)return invokeViewer(tab,'menu')
})

chrome.action?.onClicked.addListener(tab=>{
  if(tab.url&&!isViewer(tab.url)){
    chrome.action.setPopup({tabId:tab.id,popup:'popup.html'}).catch(()=>{})
    return
  }
  return invokeViewer(tab,'action')
})
