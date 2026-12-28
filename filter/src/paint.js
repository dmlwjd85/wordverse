// Runs on demand in Chrome's isolated world. No listeners before the user opts in.
;(() => {
  'use strict'
  if (globalThis.__bichumReader) return
  const {part, palette}=globalThis.Bichum
  const skip='script,style,noscript,template,code,pre,kbd,samp,svg,math,canvas,video,audio,object,embed,iframe,input,textarea,select,option,[role="textbox"],[role="searchbox"],[hidden],[inert],[aria-hidden="true"],[contenteditable]'
  const maxRanges=12000
  // Set only inside the viewer's lesson frame (frame.js).
  const lessonFrame=globalThis.__bichumFrame
  let state={on:false},events,sheet,tip,observer,raf=0,rescan=0
  // The dictionary answers from its own room. Count the questions so that a
  // late answer never colours a page that was turned off or read again.
  let turn=0,busy=false,again=false
  const registered=new Map()
  // CSS highlights have no generated content. Use the original text range
  // and a click-through canvas. Never wrap words or inject page text.
  const rare=[]
  let sky, starFrame=0, resize
  // Lesson text often ignores the pointer or lies below a transparent drawing
  // layer. Find such words by position, unless something solid covers them.
  const spots=[]
  let measured=0
  function solid(el){
    if(el.matches('img,video,iframe,object,embed'))return true
    const style=getComputedStyle(el)
    if(style.opacity==='0')return false
    const c=style.backgroundColor.match(/[\d.]+/g)?.map(Number)
    return style.backgroundImage!=='none'||!!c&&(c[3]??1)>.5
  }
  function covered(node,x,y){
    const host=node.parentElement
    if(!host||!host.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return true
    const layers=document.elementsFromPoint(x,y)
    const own=layers.findIndex(el=>el===host||host.contains(el))
    if(own>=0)return layers.slice(0,own).some(solid)
    // Not in the list: the text itself lets the pointer through.
    if(getComputedStyle(host).pointerEvents!=='none')return true
    return layers.some(el=>el.matches('dialog,[role=dialog]'))
  }
  function spotAt(x,y){
    if(performance.now()-measured>400){
      const range=new Range()
      for(const s of spots){
        s.rect=null
        if(!s.node.isConnected||s.at>=s.node.length)continue
        range.setStart(s.node,s.at);range.setEnd(s.node,s.at+1)
        s.rect=range.getBoundingClientRect()
      }
      measured=performance.now()
    }
    return spots.find(({node,rect})=>rect&&x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom&&!covered(node,x,y))
  }
  function drawStars(){
    starFrame=0
    if(!sky||document.hidden)return
    const canvas=sky.layer
    const d=Math.min(devicePixelRatio||1,2,Math.sqrt(8800000/(innerWidth*innerHeight)))
    const w=Math.round(innerWidth*d),h=Math.round(innerHeight*d)
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const g=canvas.getContext('2d')
    g.setTransform(d,0,0,d,0,0)
    g.clearRect(0,0,innerWidth,innerHeight)
    g.textAlign='center';g.textBaseline='bottom'
    const range=new Range()
    for(const {node,start,mark,mode,set,original} of rare){
      if(!node.isConnected||!set.has(original)||start>=node.length)continue
      range.setStart(node,start);range.setEnd(node,start+1)
      const box=range.getBoundingClientRect()
      if(box.bottom<=0||box.top>=innerHeight||box.width<4||box.height<5||box.right<0||box.left>=innerWidth)continue
      const x=box.left+box.width/2
      if(lessonFrame){if(covered(node,x,box.top+box.height/2))continue}
      else{
        const under=document.elementFromPoint(x,box.top+box.height/2)
        if(!under||!node.parentElement?.contains(under))continue
      }
      const size=Math.max(5,Math.min(box.width*.35,box.height*.32))
      g.font='bold '+size+'px "Segoe UI Symbol",sans-serif'
      g.fillStyle=mode==='dark'?(mark.grade===9?'#e1edff':'#ffe076'):(mark.grade===9?'#525d70':'#895e00')
      g.fillText(mark.symbol,x,Math.max(size,box.top+box.height*.09),box.width)
    }
  }
  function queueStars(){if(sky&&!starFrame)starFrame=requestAnimationFrame(drawStars)}
  function mountStars(options){
    if(!rare.length)return
    sky=document.createElement('div')
    sky.setAttribute('aria-hidden','true')
    sky.style.cssText='all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483643!important;'
    const canvas=document.createElement('canvas')
    sky.layer=canvas
    canvas.style.cssText='display:block;width:100%;height:100%;pointer-events:none'
    sky.attachShadow({mode:'closed'}).append(canvas)
    document.documentElement.append(sky)
    resize=new ResizeObserver(queueStars)
    resize.observe(document.body)
    for(const e of ['scroll','resize','visibilitychange','transitionend','load'])addEventListener(e,queueStars,options)
    document.fonts?.addEventListener('loadingdone',queueStars,options)
    queueStars()
  }
  let lookups=new WeakMap(),scanned=new WeakSet(),waiting,shown,dwell
  const wipe=()=>{
    hide()
    clearTimeout(rescan)
    rescan=0
    events?.abort()
    observer?.disconnect()
    cancelAnimationFrame(raf)
    raf=0
    tip?.remove()
    tip=null
    for (const [name,set] of registered) {
      if (CSS.highlights.get(name)===set) CSS.highlights.delete(name)
    }
    registered.clear()
    resize?.disconnect()
    cancelAnimationFrame(starFrame)
    starFrame=0
    sky?.remove()
    sky=null
    rare.length=0
    spots.length=0;measured=0
    if(sheet) document.adoptedStyleSheets=document.adoptedStyleSheets.filter(s=>s!==sheet)
    sheet=undefined
    lookups=new WeakMap()
  }
  const reset=()=>{
    turn++
    again=false
    wipe()
    return state={on:false}
  }
  function surface(element,cache) {
    if (!element) return matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'
    if (cache.has(element)) return cache.get(element)
    const style=getComputedStyle(element)
    const raw=style.backgroundColor.match(/[\d.]+/g)?.map(Number)
    let mode
    if (!raw || raw[3]<0.55) {
      if(element===document.documentElement) {
        const fg=style.color.match(/[\d.]+/g)?.map(Number) || [0,0,0]
        mode=fg[0]+fg[1]+fg[2]>450?'dark':'light'
      } else mode=surface(element.parentElement,cache)
    } else {
      const brightness=raw[0]*.2126+raw[1]*.7152+raw[2]*.0722
      mode=brightness<132?'dark':brightness<205&&Math.max(...raw.slice(0,3))-Math.min(...raw.slice(0,3))>65?'tinted':'light'
    }
    cache.set(element,mode)
    return mode
  }
  function overlay(node,start,entry,hit,mode) {
    const color=entry.color
    const idx=palette.indexOf(color)
    if (idx<0) return
    const guess=hit.provisional && hit.basis!=='한자 병기'
    const name='bichum-v1-'+mode+'-'+idx+(guess?'-suggested':'')
    let set=registered.get(name)
    if (!set) {
      set=new Highlight()
      registered.set(name,set)
      // ::highlight allows text-shadow, but not stroke width or a gradient.
      // Keep the original text nodes and links intact.
      const style=Bichum.finish.highlight(color,mode)
      sheet.insertRule('::highlight('+name+'){'+style+(guess?';text-decoration:underline dotted':'')+'}')
    }
    const range=new StaticRange({startContainer:node,startOffset:start,endContainer:node,endOffset:start+1})
    set.add(range)
    if(idx>=8){
      const mark=Bichum.star(entry)
      if(mark?.stars)rare.push({node,start,mark,mode,set,original:range})
    }
    let offsets=lookups.get(node)
    if (!offsets) lookups.set(node,offsets=new Map())
    offsets.set(start,{hit,set,range})
    if(lessonFrame)spots.push({node,at:start})
  }
  function discard(node) {
    const offsets=lookups.get(node)
    if (!offsets)return
    for (const {set,range} of offsets.values()) set.delete(range)
    lookups.delete(node)
    hide()
  }
  function show(x,y,immediate=false,expected=null){
    if(!document.body || !getSelection()?.isCollapsed) return hide()
    const pos=document.caretRangeFromPoint(x,y)
    let node=pos?.startContainer,i=pos?.startOffset,offsets=node&&lookups.get(node)
    if(lessonFrame&&!(offsets?.has(i)||offsets?.has(i-1))){
      const spot=spotAt(x,y)
      node=spot?.node;i=spot?.at;offsets=node&&lookups.get(node)
    }
    if(!offsets)return hide()
    const range=new Range()
    for(const at of [i,i-1]){
      const info=offsets.get(at)
      if(!info || at>=node.length) continue
      range.setStart(node,at);range.setEnd(node,at+1)
      const rect=range.getBoundingClientRect()
      if(x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)continue
      if(expected&&info.hit!==expected)return hide()
      if(!immediate){
        if(shown===info.hit)return
        if(waiting?.hit===info.hit){waiting.x=x;waiting.y=y;return}
        hide()
        const target=waiting={x,y,hit:info.hit}
        dwell=setTimeout(()=>{
          if(waiting===target&&state.on&&!document.hidden)show(target.x,target.y,true,target.hit)
        },1000)
        return
      }
      hide()
      shown=info.hit
      if(!tip){
        tip=document.createElement('div')
        tip.setAttribute('aria-hidden','true')
        tip.style.cssText='all:initial!important;position:fixed!important;pointer-events:none!important;z-index:2147483647!important;'
        const shadow=tip.attachShadow({mode:'closed'})
        const card=document.createElement('div')
        card.style.cssText='box-sizing:border-box;width:min(284px,88vw);padding:13px 16px;border:1px solid #40557b;background:#0b182e;border-radius:14px;color:white;font:14px/1.5 system-ui,sans-serif;box-shadow:0 5px 24px #0004;word-break:keep-all;overflow-wrap:anywhere'+(lessonFrame?';width:min(390px,90vw);font-size:17px;padding:15px 18px':'')
        Bichum.starSheet(shadow)
        shadow.append(card)
        tip.card=card
        // Lesson pages scale their body to the window. Stay outside of it.
        ;(lessonFrame?document.documentElement:document.body).append(tip)
      }
      const {word,origin,gloss}=info.hit
      const box=tip.card
      box.replaceChildren()
      const head=document.createElement('strong')
      head.style.cssText='display:block;font-size:'+(lessonFrame?26:20)+'px;margin:0 0 4px'
      const tags=document.createElement('div')
      tags.style.cssText='margin:7px 0 0;color:#e1e8f9'
      ;[...word].forEach((c,k)=>{
        const entry=part(c,origin[k],origin)
        const glyph=document.createElement('b')
        glyph.textContent=c
        if(entry) {
          Bichum.sense(glyph,entry)
          tags.append(entry.meaning+' ',glyph.cloneNode(true),'　')
        }
        head.append(glyph)
      })
      box.append(head,info.hit.basis==='한자 병기'?'원문에 적힌 한자 · ':info.hit.provisional?(info.hit.basis==='페이지 주제'?'페이지 주제로 추천 · ':'추천 · '):'',gloss||'',tags)
      tip.style.setProperty('display','block','important')
      tip.style.setProperty('left',Math.max(4,Math.min(x+8,innerWidth-box.offsetWidth-10))+'px','important')
      const top=rect.bottom+box.offsetHeight+12<innerHeight?rect.bottom+8:Math.max(6,rect.top-box.offsetHeight-8)
      tip.style.setProperty('top',top+'px','important')
      return
    }
    hide()
  }
  function hide(){
    clearTimeout(dwell)
    cancelAnimationFrame(raf)
    shown=waiting=null
    tip?.style.setProperty('display','none','important')
  }
  // Blocks that belong together are read together: one lesson page, or one
  // article. Its whole text decides between meanings, not only the neighbours.
  function grouped(blocks){
    const whole=!!lessonFrame||blocks.reduce((n,b)=>n+b.text.length,0)<5000
    return blocks.map(b=>({text:b.text,group:whole?0:b.group,context:b.context}))
  }
  async function paint(){
    if (!document.body || !CSS.highlights || !globalThis.Highlight || !globalThis.StaticRange){reset();return {on:false,message:'이 페이지는 색 표시를 지원하지 않아요.'}}
    if (document.designMode==='on'){reset();return {on:false,message:'편집 화면에서는 색을 입히지 않아요.'}}
    if(busy){again=true;return state}
    busy=true
    again=false
    clearTimeout(rescan)
    rescan=0
    const mine=++turn
    if(!state.on)state={on:true,count:0,message:'읽는 중이에요.'}
    // The page may change while the dictionary answers.
    let changed=false
    const gap=new MutationObserver(records=>{changed||=records.some(r=>r.target!==tip)})
    gap.observe(document.body,{childList:true,characterData:true,subtree:true})
    try{
      const scan=globalThis.__bichumCollect()
      const reply=await globalThis.__bichumAsk(grouped(scan.blocks),{lesson:!!lessonFrame||scan.school,trail:!!lessonFrame,around:[[document.title.slice(0,220),.4]]})
      if(mine!==turn)return state
      if(!reply){reset();return {on:false,message:'사전을 준비하지 못했어요. 페이지를 새로 고친 뒤 다시 켜 주세요.'}}
      changed||=gap.takeRecords().length>0
      return apply(scan,reply.hits,changed)
    }catch(error){
      if(mine===turn)reset()
      return {on:false,message:'이 페이지에서는 색 표시를 사용할 수 없어요.'}
    }finally{
      gap.disconnect()
      busy=false
      if(again&&state.on)rescan=setTimeout(()=>{rescan=0;if(state.on&&!document.hidden)paint()},120)
    }
  }
  function apply(scan,answers,changed){
    wipe()
    sheet=new CSSStyleSheet()
    let {partial}=scan
    const {chars,nodes}=scan
    let ranges=0,count=0
    const surfaces=new WeakMap()
    const words=new Map()
    scanned=new WeakSet()
    for(const [n,{chunks}] of scan.blocks.entries()){
      let cursor=0
      for(const {node} of chunks)scanned.add(node)
      for (const hit of answers[n]||[]){
        if(!hit.origin)continue
        if(ranges+hit.at.length>maxRanges){partial=true;break}
        let painted=false
        for(const [i,offset] of hit.at.entries()){
          const entry=part(hit.word[i],hit.origin[i],hit.origin)
          if(!entry)continue
          while(cursor+1<chunks.length&&offset>=chunks[cursor+1].start)cursor++
          const {node,start}=chunks[cursor]
          // Text replaced in the meantime is read again right after this.
          if(!node.isConnected||node.data[offset-start]!==hit.word[i]){changed=true;continue}
          overlay(node,offset-start,entry,hit,surface(node.parentElement,surfaces))
          ranges++
          painted=true
        }
        if(!painted)continue
        count++
        const key=hit.word+'|'+hit.origin+'|'+hit.gloss
        if(lessonFrame&&words.size<80&&!words.has(key))words.set(key,{word:hit.word,origin:hit.origin,gloss:hit.gloss,provisional:!!hit.provisional&&hit.basis!=='한자 병기',at:hit.at})
      }
      if(ranges>=maxRanges)break
    }
    document.adoptedStyleSheets=[...document.adoptedStyleSheets,sheet]
    for(const [name,set] of registered)CSS.highlights.set(name,set)
    events=new AbortController()
    const options={signal:events.signal,capture:true,passive:true}
    mountStars(options)
    addEventListener('pointermove',e=>{
      if(e.buttons||e.pointerType==='touch')return hide()
      cancelAnimationFrame(raf)
      raf=requestAnimationFrame(()=>show(e.clientX,e.clientY))
    },options)
    addEventListener('pointerdown',hide,options)
    addEventListener('click',e=>{
      if(e.isTrusted&&e.button===0&&e.detail>0)show(e.clientX,e.clientY,true)
    },options)
    addEventListener('pointercancel',hide,options)
    document.addEventListener('visibilitychange',hide,options)
    addEventListener('scroll',hide,options)
    addEventListener('blur',hide,options)
    addEventListener('pointerout',e=>{if(!e.relatedTarget)hide()},options)
    addEventListener('keydown',e=>{if(e.key==='Escape')reset()},options)
    addEventListener('pagehide',reset,options)
    addEventListener('popstate',()=>{if(!globalThis.__bichumBoard?.('status')?.board)reset()},options)
    // Never touch the page's own text. Recompute boundaries when a news feed
    // changes. Batch work, ignore our tooltip, and stop on Escape or navigation.
    let dirty=changed
    function schedule() {
      if(!dirty || document.hidden || !state.on || partial)return
      if(busy){again=true;return}
      if(rescan)return
      rescan=setTimeout(()=>{
        rescan=0
        if(state.on && !document.hidden)paint()
      },chars>18000||nodes>6000?2000:lessonFrame?130:420)
    }
    document.addEventListener('visibilitychange',schedule,options)
    const relevant=n=>n!==tip && (n.nodeType===Node.TEXT_NODE
      ? /[가-힣]/.test(n.data)
      : n.nodeType===Node.ELEMENT_NODE && !n.matches(skip) && /[가-힣]/.test(n.textContent))
    // Answers and steps are pre-rendered and shown by a class or a style.
    // Rescan only when readable text appears that has not been seen yet, so
    // moving characters and progress bars never cause work.
    function revealed(host){
      if(dirty||host.nodeType!==Node.ELEMENT_NODE||host.closest(skip)||
        !host.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return
      const walker=document.createTreeWalker(host,NodeFilter.SHOW_TEXT)
      for(let n=0;n<400&&walker.nextNode();n++){
        const node=walker.currentNode
        if(scanned.has(node)||!/[가-힣]{2}/.test(node.data)||node.parentElement.closest(skip))continue
        if(node.parentElement.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})){dirty=true;return}
      }
    }
    if(lessonFrame)for(const type of ['transitionend','animationend'])addEventListener(type,e=>{
      if(e.target?.nodeType!==Node.ELEMENT_NODE)return
      revealed(e.target)
      schedule()
    },options)
    observer=new MutationObserver(records=>{
      queueStars()
      for(const record of records){
        if(lessonFrame&&record.type==='attributes'){revealed(record.target);continue}
        const host=record.target.nodeType===Node.TEXT_NODE?record.target.parentElement:record.target
        if(document.head?.contains(host)){
          if(host.closest('title')||[...record.addedNodes,...record.removedNodes].some(n=>n.nodeName==='TITLE'))dirty=true
          continue
        }
        if(!host||host===tip||host.closest(skip)||host.isContentEditable)continue
        // Some school menus only flip CSS on pre-rendered, hidden links.
        // Limit attribute rescans to navigation so carousels cannot keep us busy.
        if(record.type==='attributes' && (classroom&&record.attributeName!=='style'||host.closest(navigation)) &&
           /[가-힣]{2}/.test(host.textContent.slice(0,2400)))dirty=true
        if(record.type==='characterData'){
          if(lookups.has(record.target)||relevant(record.target))dirty=true
          discard(record.target)
        }
        if(!dirty && [...record.addedNodes].some(relevant))dirty=true
        for(const removed of record.removedNodes){
          if(!dirty && relevant(removed))dirty=true
          if(removed.nodeType===Node.TEXT_NODE)discard(removed)
          else if(removed.nodeType===Node.ELEMENT_NODE){
            const walker=document.createTreeWalker(removed,NodeFilter.SHOW_TEXT)
            while(walker.nextNode()) discard(walker.currentNode)
          }
        }
      }
      schedule()
    })
    const classroom=!!globalThis.__bichumBoard?.('status')?.board
    const navigation='nav,header,[role="navigation"],[role="menu"],[role="tablist"],.all-nav'
    const watch=lessonFrame?{attributes:true,attributeFilter:['class','style','hidden','aria-hidden']}:classroom||scan.school?{attributes:true,attributeFilter:['class','hidden','aria-hidden',...(scan.school?['style','aria-expanded']:[])]}:{}
    if(scan.school&&!lessonFrame){
      const menuChange=e=>{
        if(!e.target?.closest?.(navigation))return
        if(e.type==='pointerover'&&e.relatedTarget?.closest?.('a,button,[role="menuitem"]')===e.target.closest('a,button,[role="menuitem"]'))return
        dirty=true
        schedule()
      }
      for(const type of ['click','focusin','pointerover'])addEventListener(type,menuChange,options)
    }
    observer.observe(document.body,{childList:true,characterData:true,subtree:true,...watch})
    if(document.head)observer.observe(document.head,{childList:true,characterData:true,subtree:true})
    schedule()
    lessonFrame?.painted({count,hits:[...words.values()],text:scan.blocks.map(b=>b.text.trim()).join('\n').slice(0,600),blocks:scan.blocks})
    return state={on:true,count,partial,message:count?'':(partial?'일부만 확인했습니다.':'새로 나타나는 한자어도 확인해요.')}
  }
  globalThis.__bichumReader=command=>{
    if(command==='off'){globalThis.__bichumForget?.();return reset()}
    if(command!=='on'||state.on)return state
    return paint()
  }
})()
