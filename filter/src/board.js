// Classroom companion, dormant until the user enables classroom mode.
// Glyphs keep their original shape; a transparent, click-through canvas
// tints the ink on light and dark surfaces without touching lesson content.
;(() => {
  'use strict'
  if(globalThis.__bichumBoard)return
  const {part,profile,palette}=globalThis.Bichum
  // Keep the original ink intact. The dilated rim is clipped to the same
  // per-syllable crop as the fill, including next to punctuation or units.
  function tintMask([nx,ny,encoded],paint,dark){
    const bytes=atob(encoded),alpha=Uint8ClampedArray.from(bytes,c=>c.charCodeAt(0))
    const c=document.createElement('canvas')
    c.width=nx;c.height=ny
    const g=c.getContext('2d')
    function tone(colors,stops,base){
      if(!colors)return '#'+base
      const gradient=g.createLinearGradient(0,0,.76*nx,ny)
      colors.forEach((color,i)=>gradient.addColorStop(stops[i]/100,'#'+color))
      return gradient
    }
    const radius=Math.min(4,Math.max(.64,Math.min(nx,ny)*(dark?.023:.033)))
    // Maximum coverage, not stacked translucent shadows. Repeated painting
    // would otherwise darken small counters and narrow gaps in a Hangul block.
    const points=[]
    for(let y=-Math.ceil(radius);y<=radius+1;y++)for(let x=-Math.ceil(radius);x<=radius+1;x++){
      const coverage=Math.min(1,radius+1-Math.hypot(x,y))
      if(coverage>0)points.push([x,y,coverage])
    }
    const data=g.createImageData(nx,ny)
    for(let y=0,i=0;y<ny;y++)for(let x=0;x<nx;x++,i++){
      const a=alpha[i]
      if(!a)continue
      for(const [dx,dy,f] of points){
        if(x+dx<0||x+dx>=nx||y+dy<0||y+dy>=ny)continue
        const j=4*(i+dx+nx*dy)+3
        if(data.data[j]<a*f)data.data[j]=a*f
      }
    }
    g.putImageData(data,0,0)
    g.globalCompositeOperation='source-in'
    g.fillStyle=tone(paint.edge,[0,31,65,100],paint.border)
    g.fillRect(0,0,nx,ny)
    const face=document.createElement('canvas')
    face.width=nx;face.height=ny
    const fg=face.getContext('2d')
    for(let i=0;i<alpha.length;i++)data.data[4*i+3]=alpha[i]
    fg.putImageData(data,0,0)
    fg.globalCompositeOperation='source-in'
    fg.fillStyle=tone(paint.shine,paint.stops,paint.c)
    fg.fillRect(0,0,nx,ny)
    g.globalCompositeOperation='source-over'
    g.drawImage(face,0,0)
    return c
  }
  const baseStyle='all:initial!important;display:contents!important;pointer-events:none!important'
  const input='input,textarea,select,[role=textbox],[role=searchbox],[contenteditable]:not([contenteditable=false])'
  const media='canvas,iframe,img,object,embed,svg,[style*="background-image"],[class*="slide"],[class*="viewer"],[class*="board"]'
  const ask=m=>chrome.runtime.sendMessage({to:'bichum-screen',...m})
  const isViewer=()=>/(^|\.)i-scream\.co\.kr$/i.test(location.hostname)&&/^\/multiview\//i.test(location.pathname)
  const viewer=isViewer()
  const sensitive='input[type=password],input[autocomplete=one-time-code],input[autocomplete=cc-number]'
  let session
  // What the lesson frames have coloured by themselves, by document.
  const reports=new Map()
  const link=m=>chrome.runtime.sendMessage({to:'bichum-frame',...m}).catch(()=>{})
  function lessonFrames(){
    return Array.from(document.querySelectorAll('iframe')).filter(el=>visible(el,el.getBoundingClientRect()))
  }
  // A frame reports its own window size. Match it with the element on this
  // page to translate its coordinates, including a scaled frame.
  function locate(report,frames=lessonFrames()){
    if(!report.w||!report.h)return
    const el=frames.find(el=>Math.abs(el.clientWidth-report.w)<=2&&Math.abs(el.clientHeight-report.h)<=2)
    if(!el)return
    const r=el.getBoundingClientRect()
    const sx=r.width/(el.offsetWidth||r.width),sy=r.height/(el.offsetHeight||r.height)
    return {el,left:r.left+el.clientLeft*sx,top:r.top+el.clientTop*sy,sx,sy}
  }
  function lessonBody(){
    const sum={count:0,hits:[],text:'',areas:[],words:new Set(),pending:false}
    const frames=reports.size?lessonFrames():[]
    for(const r of reports.values()){
      if(r.pending){sum.pending||=performance.now()-r.at<12000;continue}
      if(!r.w||!r.h)continue
      sum.count+=r.count
      sum.hits.push(...r.hits)
      if(r.text)sum.text+=(sum.text?'\n':'')+r.text
      const at=locate(r,frames)
      if(at)for(const [a,b,c,d] of r.rects)sum.areas.push([at.left+a*at.sx,at.top+b*at.sy,at.left+c*at.sx,at.top+d*at.sy])
      else for(const hit of r.hits)sum.words.add(hit.word)
    }
    return sum
  }
  async function prune(){
    if(!reports.size)return
    const reply=await link({command:'alive',ids:[...reports.keys()]})
    if(!Array.isArray(reply?.ids))return
    for(const id of reports.keys())if(!reply.ids.includes(id))reports.delete(id)
  }
  // An image-only slide in a frame of another origin. Its own script can read
  // the picture; this page cannot.
  async function framePicture(){
    const frames=lessonFrames()
    const best=[...reports].map(([id,r])=>({id,r,at:!r.pending&&locate(r,frames)})).filter(v=>v.at).sort((a,b)=>b.r.w*b.r.h-a.r.w*a.r.h)[0]
    if(!best||best.r.w*best.r.h<innerWidth*innerHeight*.2)return
    const got=await link({command:'picture',id:best.id})
    if(typeof got?.image!=='string'||!allowed())return
    const at=locate(got)
    if(!at)return
    const [l,t,r,b]=got.area
    const box=[(at.left+l*got.w*at.sx)/innerWidth,(at.top+t*got.h*at.sy)/innerHeight,(at.left+r*got.w*at.sx)/innerWidth,(at.top+b*got.h*at.sy)/innerHeight]
    return box.every(Number.isFinite)?{image:got.image,area:box}:undefined
  }
  // The lesson lives on an address this extension may not enter yet.
  function outsider(){
    const frames=lessonFrames()
    const known=new Set([...reports.values()].map(r=>locate(r,frames)?.el))
    let best=innerWidth*innerHeight*.2,origin
    for(const el of frames){
      const r=el.getBoundingClientRect(),area=r.width*r.height
      if(area<best||known.has(el))continue
      try{
        const url=new URL(el.src)
        if(url.protocol!=='https:'||/(^|\.)i-scream\.co\.kr$/i.test(url.hostname)||/(?:login|sign[-_]?in|payment|password|accounts\.|auth\.)/i.test(el.src))continue
        best=area;origin=url.origin
      }catch{}
    }
    return origin
  }
  if(viewer)chrome.runtime.onMessage.addListener((m,sender,reply)=>{
    if(sender.id!==chrome.runtime.id||sender.tab)return
    if(m?.to==='bichum-frame-state'){reply({on:!!session&&isViewer()});return}
    if(m?.to!=='bichum-frame-top'||!session)return
    if(m.command==='escape'){stop();globalThis.__bichumReader?.('off');return}
    if(m.command==='hello'){if(!reports.has(m.id))reports.set(m.id,{pending:true,at:performance.now()})}
    else if(m.report)reports.set(m.id,m.report)
    session.framed?.()
  })
  function visible(el,bounds){
    if(bounds.width<2||bounds.height<2||bounds.bottom<=0||bounds.right<=0||bounds.top>=innerHeight||bounds.left>=innerWidth)return false
    const style=getComputedStyle(el)
    return style.display!=='none'&&style.visibility==='visible'&&style.opacity!=='0'
  }
  function allowed(){
    if(document.hidden||!document.hasFocus()||document.designMode==='on'||document.activeElement?.closest(input))return false
    if(/(?:^|\/)(?:login|signin|password|register|mypage|join|payment|account|member)(?:[./_-]|$)/i.test(location.pathname))return false
    if(viewer && !isViewer())return false
    for(const el of document.querySelectorAll(sensitive+',video')){
      if(el.tagName==='VIDEO'&&el.paused)continue
      if(visible(el,el.getBoundingClientRect()))return false
    }
    if(viewer){
      for(const el of document.querySelectorAll('iframe,dialog[open],[role=dialog],input:not([type]),input[type=text],textarea,[contenteditable=true]')){
        if(el.matches('input,textarea')&&!el.value)continue
        if(el.tagName==='IFRAME'&&!/(?:login|sign[-_]?in|password|accounts\.|auth\.)/i.test(el.src))continue
        if(visible(el,el.getBoundingClientRect()))return false
      }
    }
    return true
  }
  // In the dedicated lesson viewer a slide may be a CSS background, many
  // small images, or have no inspectable children at all. Only crop visible
  // pixels between the toolbars. Never fall back on arbitrary sites.
  function centralArea(W,H){
    let top=.055,bottom=.914
    for(const el of document.querySelectorAll('header,footer,[role=banner],[role=contentinfo]')){
      const r=el.getBoundingClientRect()
      if(r.width<W*.55||!visible(el,r))continue
      if(r.top<2&&r.bottom<H*.23)top=Math.max(top,r.bottom/H)
      if(r.bottom>H-2&&r.top>H*.75)bottom=Math.min(bottom,r.top/H)
    }
    return [.01,top,.99,bottom].map(n=>Math.round(n*10000)/10000)
  }
  function bounds(){
    const W=innerWidth,H=innerHeight
    if(!W||!H)return
    if(viewer&&session?.central)return centralArea(W,H)
    let best=0,region
    for(const el of Array.from(document.querySelectorAll(media)).slice(0,650)){
      if(el.closest('header,footer,nav,aside,[role=navigation],[role=banner],[hidden],[inert],[contenteditable]'))continue
      const r=el.getBoundingClientRect()
      if(!visible(el,r))continue
      if(!el.matches('canvas,iframe,img,object,embed,svg')&&!getComputedStyle(el).backgroundImage.includes('url('))continue
      const l=Math.max(0,r.left),t=Math.max(0,r.top),b=Math.min(H,r.bottom),u=Math.min(W,r.right)
      const area=(u-l)*(b-t)
      if(area<=best||area<W*H*.085||u-l<210||b-t<90)continue
      if(el.tagName==='IFRAME'&&/(?:login|sign[-_]?in|payment|password|accounts\.|auth\.)/i.test(el.src))continue
      const top=document.elementFromPoint((l+u)/2,(t+b)/2)
      if(top?.closest(input+',dialog,[role=dialog]')&&!el.contains(top))continue
      best=area
      region=[l/W,t/H,u/W,b/H].map(n=>Math.round(n*100000)/100000)
    }
    if(viewer && (!region||best<W*H*.38||region[0]>.28||region[2]<.72||region[1]>.29||region[3]<.70))return centralArea(W,H)
    return region
  }
  // Only visible, already loaded pixels. A same-origin lesson can place the
  // slide inside a frame. Never request a frame URL or read a foreign document.
  function frameSurface(doc,x,y,level=0){
    const win=doc.defaultView
    if(!win||level>3||doc.hidden||doc.designMode==='on'||doc.activeElement?.closest(input))return
    const W=win.innerWidth,H=win.innerHeight
    const stack=doc.elementsFromPoint(x,y)
    for(const el of stack){
      if(el.matches('video,object,embed,dialog,[role=dialog],input,textarea,[contenteditable=true]'))return
      const r=el.getBoundingClientRect()
      if(r.width<W*.45||r.height<H*.35||r.left<-.5||r.top<-.5||r.right>W+1||r.bottom>H+1)continue
      const style=win.getComputedStyle(el)
      if(style.visibility!=='visible'||style.opacity==='0'||style.display==='none')continue
      const sx=r.width/(el.offsetWidth||r.width),sy=r.height/(el.offsetHeight||r.height)
      const left=r.left+el.clientLeft*sx,top=r.top+el.clientTop*sy
      const w=el.clientWidth*sx,h=el.clientHeight*sy
      if(el.tagName==='IFRAME'){
        if(/(?:login|sign[-_]?in|password|payment|accounts\.|auth\.|member|mypage)/i.test(el.src))return
        const sub=el.contentDocument
        if(!sub||sub.location.origin!==location.origin||sub.querySelector(sensitive+',dialog[open],[role=dialog],input[type=text],textarea,[contenteditable=true],video'))return
        const inner=frameSurface(sub,(x-left)/sx,(y-top)/sy,level+1)
        if(!inner)return
        return {...inner,left:left+inner.left*sx,top:top+inner.top*sy,w:inner.w*sx,h:inner.h*sy}
      }
      if(el.matches('canvas,img')){
        if(!['fill','contain','cover'].includes(style.objectFit))continue
        return {el,left,top,w,h,fit:style.objectFit,position:style.objectPosition}
      }
      const url=style.backgroundImage
      if(!/^url\("data:image\/(?:png|jpeg|webp);base64,/i.test(url)||!url.endsWith('")')||
          url.length>12000000||!['100% 100%','100%','cover','contain'].includes(style.backgroundSize))continue
      return {el,left,top,w,h,url,fit:style.backgroundSize,position:style.backgroundPosition}
    }
  }
  async function slide(){
    const W=innerWidth,H=innerHeight
    const surface=frameSurface(document,W/2,H/2)
    if(!surface)return
    const {el,left,top,w,h,url,fit,position}=surface
    let source=el
    if(url){
      source=new Image()
      source.src=url.slice(5,-2)
      await source.decode()
      if(!el.isConnected||el.ownerDocument.defaultView.getComputedStyle(el).backgroundImage!==url)return
    }
    if(!allowed()||!w||!h||!el.isConnected)return
    const iw=source.naturalWidth||source.width,ih=source.naturalHeight||source.height
    if(!iw||!ih)return
    let dw=w,dh=h,dx=0,dy=0
    if(['cover','contain','100%'].includes(fit)){
      const ratio=fit==='cover'?Math.max(w/iw,h/ih):fit==='contain'?Math.min(w/iw,h/ih):w/iw
      dw=iw*ratio;dh=ih*ratio
      const pos=position.split(/\s+/)
      const offset=(v,free)=>v.endsWith('%')?free*parseFloat(v)/100:v.endsWith('px')?parseFloat(v):NaN
      dx=offset(pos[0],w-dw);dy=offset(pos[1]||'50%',h-dh)
      if(!Number.isFinite(dx+dy))return
    }
    const c=document.createElement('canvas')
    const factor=Math.min(devicePixelRatio||1,1680/w,1300/h)
    c.width=Math.round(w*factor);c.height=Math.round(h*factor)
    const g=c.getContext('2d',{alpha:false})
    g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)
    g.scale(c.width/w,c.height/h)
    g.drawImage(source,dx,dy,dw,dh)
    const image=c.toDataURL('image/png')
    if(image.length<12000000&&image.startsWith('data:image/png;base64,'))return {image,area:[left/W,top/H,(left+w)/W,(top+h)/H]}
  }
  function stop(){
    if(!session)return
    const s=session
    session=null
    s.cancelRead?.()
    s.events.abort()
    clearTimeout(s.timer)
    clearTimeout(s.hide)
    clearTimeout(s.dwell)
    clearTimeout(s.settle)
    s.frames?.disconnect()
    reports.clear()
    if(viewer)link({command:'set',on:false})
    s.el.remove()
    globalThis.__bichumViewer?.paint()
    ask({command:'forget',token:s.token}).catch(()=>{})
  }
  function state(){
    if(!session)return {board:false}
    return {board:true,needsGrant:!!session.needsGrant,boardCount:session.count+lessonBody().count,message:session.message}
  }
  function create(){
    const el=document.createElement('div')
    if(!viewer)el.setAttribute('aria-hidden','true')
    el.style.cssText=baseStyle
    const shadow=el.attachShadow({mode:'closed'})
    const layer=document.createElement('canvas')
    layer.style.cssText='position:fixed;inset:0;z-index:2147483644;pointer-events:none;width:100vw;height:100vh'
    Bichum.starSheet(shadow)
    shadow.append(layer)
    const notice=document.createElement('div')
    notice.style.cssText='position:fixed;right:10px;bottom:10px;z-index:2147483645;background:#0c2039ef;color:#b8ffe4;box-shadow:0 2px 10px #0b123826;border:1px solid #41627a;padding:5px 12px;border-radius:18px;font:600 13px/1.5 system-ui,sans-serif;pointer-events:none'
    const message=document.createElement('span')
    notice.append(message)
    const retry=document.createElement('button')
    if(viewer){
      notice.style.cssText+=';bottom:8px;right:clamp(110px,10vw,220px);display:flex;gap:10px;align-items:center;font:600 15px/1.4 system-ui,sans-serif;max-width:calc(100vw - 126px);padding:5px 7px 5px 13px;border-radius:13px;box-shadow:0 2px 8px #0004'
      retry.type='button'
      retry.textContent='본문 다시 읽기'
      retry.title='가운데 수업 화면을 다시 읽습니다'
      retry.style.cssText='pointer-events:auto;white-space:nowrap;border:0;background:#befff0;color:#092a38;font:700 14px/1.5 system-ui,sans-serif;padding:5px 12px;border-radius:9px;cursor:pointer'
      message.setAttribute('role','status')
      const close=document.createElement('button')
      close.type='button'
      close.textContent='끄기'
      close.style.cssText=retry.style.cssText+';background:#263f58;color:white'
      close.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation()})
      close.addEventListener('click',e=>{
        if(!e.isTrusted)return
        e.preventDefault();e.stopPropagation()
        stop();globalThis.__bichumReader?.('off')
      })
      notice.prepend(close)
      notice.append(retry)
    }
    const tip=document.createElement('div')
    shadow.append(notice,tip)
    document.documentElement.append(el)
    const token=Array.from(crypto.getRandomValues(new Uint8Array(18)),v=>v.toString(16).padStart(2,'0')).join('')
    const s=session={el,notice,tip,token,count:0,generation:0,events:new AbortController(),marks:[],probe:false}
    const set=text=>{
      s.message=text
      message.textContent='비춤 수업  ·  '+text+(viewer?'':'  ·  Esc 종료')
    }
    // Keep the word and sound labels in the same top layer as the tinted ink.
    // A body-level tooltip can otherwise end up behind a fullscreen frame.
    const cardCSS='box-sizing:border-box;background:#102039;color:#f1f5ff;border:1px solid #455e7e;border-radius:16px;box-shadow:0 8px 25px #06152938;width:min(390px,calc(100vw - 20px));font:17px/1.54 system-ui,sans-serif;letter-spacing:0;word-break:keep-all;overflow-wrap:anywhere;text-align:left;padding:15px 18px;'
    tip.style.cssText=cardCSS+'position:fixed;z-index:2147483646;pointer-events:none;display:none;max-height:calc(100vh - 75px);overflow:hidden'
    tip.setAttribute('role','tooltip')
    const node=(parent,tag,text,style)=>{
      const n=document.createElement(tag)
      n.style.cssText=style
      n.textContent=text
      parent.append(n)
      return n
    }
    function describe(card,hit){
      const {word,origin,gloss}=hit
      card.replaceChildren()
      const head=node(card,'div','','display:flex;align-items:center;justify-content:space-between;gap:12px;line-height:1.25')
      const label=node(head,'strong','','font-size:26px;letter-spacing:.3px')
      if(hit.provisional)node(head,'span','추천','padding:3px 8px;border-radius:6px;background:#2a4363;color:#ccdcf4;font-size:13px;font-weight:700')
      if(gloss)node(card,'div',gloss,'margin:8px 0 0')
      const row=node(card,'div','','margin-top:12px;padding-top:10px;border-top:1px solid #38506e;display:flex;flex-wrap:wrap;gap:4px 15px;color:#deebfa;font-size:16px')
      ;[...word].forEach((ch,i)=>{
        const info=part(ch,origin[i],origin)
        if(i&&hit.at[i]>hit.at[i-1]+1)label.append(' ')
        const glyph=node(label,'b',ch,'')
        if(!info)return
        Bichum.sense(glyph,info)
        const pair=node(row,'span',info.meaning+' ','white-space:nowrap')
        pair.append(glyph.cloneNode(true))
      })
    }
    const zones=node(shadow,'div','','display:contents;pointer-events:none')
    const words=node(notice,'button','낱말 뜻',retry.style.cssText+';background:#2a4963;color:#f7fbff;display:none')
    words.type='button'
    words.setAttribute('aria-expanded','false')
    words.title='이 화면에서 찾은 한자어의 뜻을 살펴봅니다'
    if(viewer)notice.insertBefore(words,retry)
    const gate=node(notice,'button','가운데 화면 허용',retry.style.cssText+';background:#ffe38a;color:#3a2a00;display:none')
    gate.type='button'
    if(viewer)notice.insertBefore(gate,words)
    gate.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation()})
    gate.addEventListener('click',e=>{
      e.preventDefault();e.stopPropagation()
      if(e.isTrusted&&s.origin)link({command:'ask',origin:s.origin})
    })
    const panel=node(shadow,'section','',cardCSS+'display:none;position:fixed;bottom:62px;right:clamp(10px,9vw,180px);max-height:calc(100vh - 78px);z-index:2147483646;overflow:auto;overscroll-behavior:contain;pointer-events:auto')
    panel.setAttribute('aria-label','수업 낱말 뜻')
    const panelHead=node(panel,'div','','display:flex;align-items:center;justify-content:space-between;margin-bottom:10px')
    node(panelHead,'strong','수업 낱말 뜻','font-size:16px;color:#cdf7ec')
    const dismiss=node(panelHead,'button','닫기',words.style.cssText+';display:block;padding:4px 10px')
    dismiss.type='button'
    const teach=node(panelHead,'button','수업판',dismiss.style.cssText)
    panelHead.insertBefore(teach,dismiss)
    teach.type='button'
    teach.title='현재 화면의 인식 문장으로 낱말 퀴즈와 뜻 비교 열기'
    teach.onclick=e=>{
      const text=[lessonBody().text,s.lessonText].filter(Boolean).join('\n').slice(0,600)
      if(!e.isTrusted||!text)return
      chrome.runtime.sendMessage({to:'bichum-class',text}).catch(()=>{teach.textContent='다시 열기'})
    }
    const choices=node(panel,'div','','display:flex;flex-wrap:wrap;gap:6px;max-height:min(26vh,180px);overflow:auto;margin-bottom:16px')
    const detail=node(panel,'div','','')
    detail.setAttribute('aria-live','polite')
    function hideTip(){
      clearTimeout(s.dwell)
      s.exitWatch?.remove()
      s.exitWatch=null
      s.pending=null
      clearTimeout(s.hide)
      s.hover=null
      tip.style.display='none'
      if(s.relay)s.relay.style.pointerEvents='auto'
      s.relay=null
    }
    function closeWords(){
      panel.style.display='none'
      words.setAttribute('aria-expanded','false')
      words.style.background='#2a4963'
    }
    function choose(button,hit){
      for(const c of choices.children){
        const selected=c===button
        c.style.background=selected?'#baffeb':'#294360'
        c.style.color=selected?'#123544':'#f1f5ff'
        c.setAttribute('aria-pressed',String(selected))
      }
      describe(detail,hit)
    }
    function openWords(){
      if(panel.style.display!=='none')return closeWords()
      const found=[...lessonBody().hits,...s.marks.map(m=>m.hit)]
      if(!found.length)return
      const current=s.hover?.hit
      hideTip()
      choices.replaceChildren()
      const seen=new Set()
      let selected
      for(const hit of found){
        const key=hit.word+'|'+hit.origin+'|'+hit.gloss
        if(seen.has(key))continue
        seen.add(key)
        const b=node(choices,'button',hit.word,'border:0;border-radius:8px;cursor:pointer;padding:7px 10px;font:600 16px/1.35 system-ui,sans-serif')
        b.type='button'
        b.onclick=()=>choose(b,hit)
        if(!selected||current?.word===hit.word&&current.origin===hit.origin)selected={b,hit}
      }
      choose(selected.b,selected.hit)
      panel.style.display='block'
      panel.style.right=Math.min(Math.max(10,innerWidth*.09),Math.max(10,innerWidth-panel.offsetWidth-10))+'px'
      words.setAttribute('aria-expanded','true')
      words.style.background='#38698a'
    }
    for(const control of [panel,words]){
      control.addEventListener('pointerdown',e=>e.stopPropagation())
      control.addEventListener('click',e=>e.stopPropagation())
    }
    words.onclick=openWords
    dismiss.onclick=()=>{closeWords();words.focus({preventScroll:true})}
    function explain(mark){
      if(!mark||panel.style.display!=='none'||session!==s)return hideTip()
      if(mark!==s.hover){
        hideTip()
        s.hover=mark
        describe(tip,mark.hit)
        tip.style.display='block'
        const x=(mark.left+mark.right-tip.offsetWidth)/2
        const below=mark.bottom+10
        const y=below+tip.offsetHeight<innerHeight-58?below:mark.top-tip.offsetHeight-10
        tip.style.left=Math.max(8,Math.min(x,innerWidth-tip.offsetWidth-8))+'px'
        tip.style.top=Math.max(8,Math.min(y,innerHeight-tip.offsetHeight-8))+'px'
        // Pointer motion inside a child browsing context never bubbles here.
        // Let the underlying lesson receive the *next* pointer event and click.
        if(mark.zone){
          s.relay=mark.zone
          mark.zone.style.pointerEvents='none'
        }
      }
      clearTimeout(s.hide)
      s.hide=setTimeout(hideTip,6500)
    }
    function markAt(e){
      if(!s.marks.length||panel.style.display!=='none')return
      if(e.target!==el&&e.target?.closest?.('button,a,input,textarea,select,[role=button],[contenteditable]'))return
      const x=e.clientX,y=e.clientY
      return s.marks.find(m=>x>=m.left&&x<=m.right&&y>=m.top&&y<=m.bottom)
    }
    function dwell(mark){
      if(!mark)return hideTip()
      if(mark===s.pending||mark===s.hover)return
      hideTip()
      s.pending=mark
      // Moving straight into a remote iframe can omit pointerleave in the
      // parent process. Keep the first exit move in the parent, then remove
      // this temporary surface immediately, before a click on the lesson.
      if(mark.frame&&mark.frame.isConnected){
        const r=mark.frame.getBoundingClientRect()
        const watch=s.exitWatch=document.createElement('span')
        watch.style.cssText='position:fixed;z-index:2147483643;background:transparent;pointer-events:auto'
        Object.assign(watch.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})
        watch.addEventListener('pointerenter',()=>{if(s.pending===mark)hideTip()},{once:true})
        zones.prepend(watch)
      }
      s.dwell=setTimeout(()=>{
        if(s.pending!==mark)return
        if(session===s&&allowed()&&s.marks.includes(mark))explain(mark)
        else hideTip()
      },1000)
    }
    function prepareWords(){
      if(viewer&&(s.marks.length||lessonBody().hits.length))words.style.display='block'
      if(!matchMedia('(any-hover: hover)').matches)return
      for(const mark of s.marks){
        const x=(mark.left+mark.right)/2,y=(mark.top+mark.bottom)/2
        const frame=document.elementFromPoint(x,y)
        if(!frame?.matches('iframe,object,embed'))continue
        mark.frame=frame
        // Keep the lesson's own answer and navigation controls clickable.
        if(/^(정답|정답공개|공개|해설|확인|힌트|선택|이전|다음|재생|풀이|학습목차)$/.test(mark.hit.word))continue
        // Only individual word bounds accept clicks for definitions.
        const zone=mark.zone=node(zones,'span','','position:fixed;z-index:2147483644;background:transparent;pointer-events:auto')
        Object.assign(zone.style,{left:mark.left+'px',top:mark.top+'px',width:(mark.right-mark.left)+'px',height:(mark.bottom-mark.top)+'px'})
        zone.addEventListener('pointerenter',e=>{
          if(!e.buttons&&e.pointerType!=='touch'&&e.isTrusted)dwell(mark)
        })
        zone.addEventListener('pointerleave',()=>{
          if(s.pending===mark)hideTip()
        })
        zone.addEventListener('click',e=>{
          if(e.isTrusted&&e.button===0)explain(mark)
        })
      }
    }
    function clear(){
      hideTip()
      closeWords()
      zones.replaceChildren()
      choices.replaceChildren()
      detail.replaceChildren()
      words.style.display=viewer&&lessonBody().hits.length?'block':'none'
      s.lessonText='';s.drawn=null
      s.marks=[];s.probe=false;s.count=0
      layer.width=layer.height=1
    }
    function schedule(ms){
      if(session!==s)return
      clearTimeout(s.timer)
      s.timer=setTimeout(check,ms)
    }
    let viewport=[innerWidth,innerHeight,scrollX,scrollY]
    function refresh(e){
      // Clicking our controls from inside a lesson frame focuses the top
      // window before the click. Do not remove the button in that interval.
      if(e?.target===el){
        if(e.type==='pointerdown')s.uiFocusUntil=performance.now()+350
        return
      }
      if((e?.type==='focusout'||e?.type==='focusin'||e?.type==='focus')&&
          performance.now()<s.uiFocusUntil&&allowed())return
      if(e?.type==='pointerdown'&&e.button===0&&markAt(e)){
        // A click on text must survive until click. Do not intercept the
        // page's own pointer event or discard all OCR boxes on pointerdown.
        hideTip()
        s.uiFocusUntil=performance.now()+350
        return
      }
      if(e?.type==='resize'||e?.type==='scroll'){
        const now=[innerWidth,innerHeight,scrollX,scrollY]
        if(now.every((v,i)=>Math.abs(v-viewport[i])<1))return
        viewport=now
      }
      if(s.needsGrant&&e&&['focus','visibilitychange','pointerdown','fullscreenchange'].includes(e.type))s.misses=0
      s.generation++
      clear()
      if(!allowed()){
        s.cancelRead?.()
        set('일시정지')
        ask({command:'forget',token}).catch(()=>{})
      }
      schedule(400)
    }
    function retryBody(resume=false){
      if(session!==s||!viewer)return
      s.needsGrant=false
      s.misses=0
      s.central=!resume
      s.enhance=!resume
      s.generation++
      clear()
      set('본문 다시 읽는 중')
      // Release a stalled OCR request without awaiting its eventual reply.
      s.cancelRead?.()
      ask({command:'forget',token}).catch(()=>{})
      schedule(350)
    }
    if(viewer){
      s.resume=()=>retryBody(true)
      retry.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation()})
      retry.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();retryBody()})
    }
    function mount(){
      const full=document.fullscreenElement
      const replaced=!!full?.matches('canvas,iframe,img,object,embed,video,svg')
      // In the viewer the document can form its own compositing layer above
      // hardware-accelerated frames. Draw only recognised ink, not solid boxes.
      const root=replaced?document.documentElement:(full||document.documentElement)
      const raised=(viewer||replaced)&&typeof el.showPopover==='function'
      if(el.parentElement===root && s.raised===raised && (!raised||el.matches(':popover-open')))return
      if(el.matches(':popover-open'))el.hidePopover()
      el.removeAttribute('popover')
      el.style.cssText=baseStyle
      root.append(el)
      if(raised){
        el.popover='manual'
        el.style.cssText='all:initial!important;position:fixed!important;inset:0!important;display:block!important;pointer-events:none!important;background:transparent!important'
        el.showPopover()
      }
      s.raised=raised
      clear()
    }
    // OCR sometimes inserts a space inside one short answer: "분 수".
    function* splits(text){
      if(viewer&&/[가-힣] +[가-힣]/.test(text))for(const m of text.matchAll(/(?:^|[^가-힣])([가-힣]) +([가-힣])(?=$|[^가-힣])/g))
        yield {word:m[1]+m[2],i:m.index+m[0].indexOf(m[1]),j:m.index+m[0].length-1}
    }
    function lineHits(line,found,answers,chars){
      const hits=[...found]
      // Join only neighbours whose actual ink is close and whose combined form
      // has a dictionary meaning. Do not change ordinary text or existing hits.
      const used=new Set(hits.flatMap(h=>h.at))
      for(const {word,i,j} of splits(line.text)){
        const a=chars.get(i),b=chars.get(j),v=answers.get(word)
        if(!v||!a||!b||used.has(i)||used.has(j)||b[1]-a[1]-a[3]>Math.max(a[3],b[3])*.23)continue
        hits.push({word,origin:v.origin,gloss:v.gloss,provisional:true,basis:'붙여 읽은 말',at:[i,j],start:i,end:j+1})
      }
      return hits
    }
    // All lines of the slide, its title and the live text around the picture
    // are read together.
    async function readLines(lines){
      const topics=profile(lines.map(v=>v.text).join(' '))
      const heading=[document.title,...Array.from(document.querySelectorAll('h1,h2,[role=heading]')).filter(el=>visible(el,el.getBoundingClientRect())).slice(0,4).map(el=>el.innerText)].join(' ').slice(0,600)
      const title=profile(heading),own=lessonBody()
      const blocks=lines.map((line,i)=>({text:line.text,group:0,context:{article:true,lesson:true,school:viewer,
        levels:[profile([lines[i-1]?.text,line.text,lines[i+1]?.text].join(' ')),topics,title]}}))
      const words=[...new Set(lines.flatMap(line=>[...splits(line.text)].map(v=>v.word)))].slice(0,60)
      const r=await globalThis.__bichumAsk(blocks,{lesson:true,words,around:[[heading,.5],[own.text||'',.8]]})
      return r&&{hits:r.hits,words:new Map(words.map((w,i)=>[w,r.words[i]]))}
    }
    async function draw(lines,rect,read){
      if(!read){
        const generation=s.generation
        read=await readLines(lines)
        if(session!==s||generation!==s.generation)return
        if(!read){clear();set('사전을 준비하지 못했어요. 수업 창을 새로 고쳐 주세요');return}
      }
      clear()
      s.drawn=[lines,rect,read]
      const own=lessonBody()
      s.lessonText=lines.map(v=>v.text).join('\n').trim().slice(0,600)
      const ratio=Math.min(devicePixelRatio||1,Math.sqrt(9600000/(innerWidth*innerHeight)),5120/innerWidth,3200/innerHeight)
      layer.width=Math.round(innerWidth*ratio);layer.height=Math.round(innerHeight*ratio)
      const g=layer.getContext('2d')
      const sx=layer.width/innerWidth,sy=layer.height/innerHeight
      const [l,t,r,b]=rect
      for(const [i,line] of lines.entries()){
        const chars=new Map(line.boxes.map(row=>[row[0],row]))
        for(const hit of lineHits(line,read.hits[i]||[],read.words,chars)){
          if(!hit.origin)continue
          const data=hit.at.map((at,k)=>({box:chars.get(at),info:part(hit.word[k],hit.origin[k])}))
          if(!data.every(v=>v.box)||!data.some(v=>v.info))continue
          // The frame already coloured its live text. Add only the pictures.
          if(own.words.has(hit.word)||data.some(({box:[,x,y,w,h]})=>{
            const cx=(l+(x+w/2)*(r-l))*innerWidth,cy=(t+(y+h/2)*(b-t))*innerHeight
            return own.areas.some(a=>cx>=a[0]-3&&cx<=a[2]+3&&cy>=a[1]-3&&cy<=a[3]+3)
          }))continue
          const mark={left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity,hit}
          for(const {box,info} of data){
            if(!info)continue
            const [,x,y,w,h,dark]=box
            const ix=palette.indexOf(info.color)
            if(ix<0)continue
            const left=(l+x*(r-l))*innerWidth,top=(t+y*(b-t))*innerHeight
            const width=w*(r-l)*innerWidth,height=h*(b-t)*innerHeight
            if(!box[6])continue
            const paint=Bichum.finish.ink(info,dark?'dark':'light')
            const c=tintMask(box[6],paint,dark)
            // Align both edges in backing pixels. Fractional placement lets
            // the old ink show through, especially under display scaling.
            const x0=Math.round(left*sx),y0=Math.round(top*sy)
            g.drawImage(c,x0,y0,Math.round((left+width)*sx)-x0,Math.round((top+height)*sy)-y0)
            const rare=Bichum.star(info)
            if(rare?.stars){
              g.save()
              const size=Math.max(5,Math.min(width*.34,height*.33))*sy
              g.font='bold '+size+'px "Segoe UI Symbol",sans-serif'
              g.textAlign='center';g.textBaseline='bottom'
              g.fillStyle=dark?(ix===8?'#e1edff':'#ffe076'):(ix===8?'#525d70':'#895e00')
              g.fillText(rare.symbol,x0+width*sx/2,Math.max(size,y0-1),width*sx)
              g.restore()
            }
            mark.left=Math.min(mark.left,left)
            mark.top=Math.min(mark.top,top)
            mark.right=Math.max(mark.right,left+width)
            mark.bottom=Math.max(mark.bottom,top+height)
          }
          if(mark.left!==Infinity){
            s.marks.push(mark)
            s.count++
          }
        }
      }
      prepareWords()
      if(viewer && !s.count && !own.count && !s.enhance){
        // One automatic retry per unchanged slide, not an endless OCR loop.
        s.central=true;s.enhance=true
        set('가운데 본문 다시 읽는 중')
        return
      }
      set(own.count?summary():s.count?'그림 속 한자어 '+s.count+'곳':viewer?'본문 한자어를 찾지 못했어요':'글자 표시 중 · 그림에서 찾은 한자어 없음')
      s.probe=true
    }
    function summary(){
      const own=lessonBody().count,shortcut=s.needsGrant&&globalThis.__bichumViewer?.shortcut()
      return '본문 한자어 '+(own+s.count)+'곳'+(shortcut?' · 그림 글자까지 '+shortcut:'')
    }
    // Frames answer at their own pace. Show their result as soon as it comes,
    // and drop the ones that belonged to the previous page of the lesson.
    s.framed=()=>{
      clearTimeout(s.settle)
      s.settle=setTimeout(async()=>{
        await prune()
        if(session!==s)return
        const own=lessonBody()
        gate.style.display='none'
        if(s.drawn&&panel.style.display==='none')return draw(...s.drawn)
        if(own.hits.length)words.style.display='block'
        if(own.count&&(s.needsGrant||!s.busy)){
          s.misses=3
          set(summary())
        }else if(!own.count&&!own.pending&&s.needsGrant&&!s.asked){
          // Only pictures so far. Give the picture reader one more try.
          s.asked=true;s.misses=0
          schedule(120)
        }
      },90)
    }
    if(viewer){
      s.frames=new MutationObserver(records=>{
        const isFrame=n=>n.nodeName==='IFRAME'||n.nodeType===1&&n.querySelector('iframe')
        if(!records.some(r=>r.type==='attributes'?r.target.nodeName==='IFRAME':[...r.addedNodes,...r.removedNodes].some(isFrame)))return
        clearTimeout(s.turn)
        s.turn=setTimeout(async()=>{
          await prune()
          if(session!==s)return
          s.central=false;s.enhance=false;s.asked=false;s.misses=0
          gate.style.display='none'
          refresh()
        },160)
      })
      s.frames.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src']})
    }
    async function check(){
      if(session!==s)return
      if((viewer&&!isViewer())||(!viewer&&!globalThis.__bichumReader?.('status')?.on)){stop();return}
      if(s.busy)return schedule(300)
      if(!allowed()){
        if(s.message!=='일시정지')refresh()
        return schedule(1250)
      }
      try{mount()}catch{clear();set('전체 화면을 해제해 주세요.');return schedule(1800)}
      const area=bounds()
      // A native gesture may finish after the initial page key event.
      // Retry twice, then wait for a gesture or for the visible lesson to change.
      if(s.needsGrant&&s.misses>=3)return
      if(!area){
        if(s.probe)clear()
        set('페이지 글자 표시 중')
        return schedule(1300)
      }
      if(s.area!==area.join(',')){clear();s.area=area.join(',')}
      if(s.hover||panel.style.display!=='none')return schedule(650)
      // Let the frames colour their text first; read only what is left.
      const ready=lessonBody()
      if(ready.pending&&!ready.count&&(s.waited=(s.waited||0)+1)<12){set('본문 연결 중');return schedule(350)}
      s.waited=0
      if(!s.probe&&!s.needsGrant)set(viewer?(s.enhance?'본문 다시 읽는 중':'본문 글자 읽는 중'):'화면 글자 읽는 중')
      const generation=s.generation
      s.busy=true
      let delay=viewer?1150:1850,guard,ticker
      try{
        const start=performance.now()
        if(viewer&&!s.probe&&!s.needsGrant)ticker=setInterval(()=>{
          if(session!==s||generation!==s.generation)return
          if(!el.isConnected||el.popover==='manual'&&!el.matches(':popover-open')){
            try{mount()}catch{return}
          }
          set('본문 인식 중 · '+Math.floor((performance.now()-start)/1000)+'초')
        },1000)
        const limit=new Promise(resolve=>{
          s.cancelRead=()=>resolve({cancelled:true})
          guard=setTimeout(()=>resolve({timeout:true}),viewer?33500:30000)
        })
        const [al,at,ar,ab]=area,clip=v=>Math.min(1,Math.max(0,v))
        const skip=ready.areas.slice(0,240).map(([x0,y0,x1,y1])=>[clip((x0/innerWidth-al)/(ar-al)),clip((y0/innerHeight-at)/(ab-at)),clip((x1/innerWidth-al)/(ar-al)),clip((y1/innerHeight-at)/(ab-at))].map(v=>Math.round(v*1e5)/1e5)).filter(v=>v[2]>v[0]&&v[3]>v[1])
        const options={token,area,probe:s.probe,stencil:true,enhance:!!s.enhance,skip}
        let r=await Promise.race([ask({command:'read',...options}),limit])
        let placement=area
        if(viewer&&r?.noCapture&&session===s&&generation===s.generation&&allowed()){
          let own=lessonBody()
          let local=own.count||own.pending?null:await Promise.race([slide().catch(()=>null),limit])
          if(!local?.image&&!own.count&&!own.pending)local=await Promise.race([framePicture().catch(()=>null),limit])
          if(session!==s||generation!==s.generation||!allowed())return
          if(!local?.image){
            clear()
            own=lessonBody()
            if(own.count){
              // Live text is done. Pictures wait for a native key or menu.
              s.needsGrant=true;s.misses=3
              set(summary())
              return
            }
            if(own.pending){set('본문 연결 중');delay=700;return}
            const origin=s.misses?outsider():undefined
            if(origin){
              const access=await link({command:'access',origin})
              if(session!==s)return
              if(!access?.allowed){
                s.needsGrant=true;s.misses=3;s.origin=origin
                gate.style.display='block'
                set('가운데 화면은 처음 한 번 허용이 필요해요')
                return
              }
            }
            s.needsGrant=true
            s.misses=(s.misses||0)+1
            delay=s.misses===1?850:2300
            const shortcut=globalThis.__bichumViewer?.shortcut()
            set(s.misses===1?'본문 연결 중':shortcut?'본문 켜기 · '+shortcut+' 또는 위쪽 여백 우클릭 → 비춤 필터':'위쪽 여백 우클릭 → 비춤 필터로 본문 켜기')
            return
          }
          placement=local.area
          r=await Promise.race([ask({...options,command:'slide',image:local.image}),limit])
        }
        if(session!==s||generation!==s.generation||!allowed()||bounds()?.join(',')!==s.area){
          delay=400
          return
        }
        if(s.hover||panel.style.display!=='none'){delay=650;return}
        if(r?.timeout||r?.error||!r){
          clear()
          if(r?.timeout)ask({command:'forget',token}).catch(()=>{})
          if(viewer && !s.enhance){
            s.central=true;s.enhance=true
            set('본문 영역을 바꿔 다시 읽는 중')
            delay=850
          }else{
            set(r?.error||'본문 인식 지연 · 다시 시도합니다')
            delay=7500
          }
        }
        else if(r.paused){clear();set('일시정지');delay=1200}
        else if(r.refresh){clear();s.central=false;s.enhance=false;set('바뀐 본문 읽는 중');delay=540}
        else if(r.wait){delay=780;if(viewer&&!s.probe)set('화면 인식 대기 중')}
        else if(Array.isArray(r.lines)){s.needsGrant=false;s.misses=0;await draw(r.lines,placement);if(!s.probe)delay=750}
      }catch{
        if(session===s&&generation===s.generation){
          clear();set('그림 인식 제한 · 페이지 글자만 표시');delay=8000
        }
      }finally{
        clearTimeout(guard)
        clearInterval(ticker)
        s.cancelRead=null
        s.busy=false
        schedule(delay)
      }
    }
    const options={capture:true,passive:true,signal:s.events.signal}
    for(const type of ['scroll','resize','orientationchange','popstate','hashchange','pointerdown','focusin','focusout'])addEventListener(type,refresh,options)
    for(const type of ['visibilitychange','fullscreenchange'])document.addEventListener(type,refresh,options)
    addEventListener('blur',e=>{if(e.target===window)refresh()},options)
    addEventListener('focus',e=>{if(e.target===window)refresh(e)},options)
    addEventListener('pagehide',stop,options)
    addEventListener('keydown',e=>{
      if(e.key==='Escape'){stop();globalThis.__bichumReader?.('off')}
      else if(e.target!==el&&['ArrowLeft','ArrowRight','PageUp','PageDown','Enter',' '].includes(e.key))refresh()
    },options)
    addEventListener('pointermove',e=>{
      if(!e.isTrusted||!s.marks.length)return
      if(e.buttons||e.pointerType==='touch')return hideTip()
      dwell(markAt(e))
    },options)
    addEventListener('pointercancel',hideTip,options)
    addEventListener('pointerout',e=>{if(!e.relatedTarget&&s.pending)hideTip()},options)
    addEventListener('click',e=>{
      if(!e.isTrusted||e.target===el||e.button!==0||!e.detail)return
      const mark=markAt(e)
      if(mark&&getSelection()?.isCollapsed)explain(mark)
    },options)
    set('페이지 글자 표시 중')
    if(viewer)link({command:'set',on:true})
    globalThis.__bichumViewer?.paint()
    schedule(200)
  }
  globalThis.__bichumBoard=cmd=>{
    if(cmd==='resume')session?.resume?.()
    if(cmd==='off')stop()
    else if(cmd==='on'&&!session)create()
    return state()
  }
})()
