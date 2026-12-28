// The lesson body sits in a frame of the viewer as live text. A pixel capture
// is not needed for it: colour the words inside the frame itself.
// Dormant until the teacher turns the viewer on. Loads no dictionary before that.
;(() => {
  'use strict'
  if(window===top||globalThis.__bichumFrame)return
  const viewerOrigin=/^https:\/\/([a-z0-9-]+\.)*i-scream\.co\.kr$/i
  if(![...location.ancestorOrigins].some(o=>viewerOrigin.test(o)))return
  if(/(?:^|\/)(?:login|signin|password|register|mypage|join|payment|account|member)(?:[./_-]|$)/i.test(location.pathname))return
  const sensitive='input[type=password],input[autocomplete=one-time-code],input[autocomplete=cc-number]'
  const send=m=>{
    try{return chrome.runtime.sendMessage({to:'bichum-frame',...m}).catch(()=>{})}
    catch{return Promise.resolve()}
  }
  let on=false,ready=false,loading=false,last,moved=0,watch
  const large=()=>innerWidth>=210&&innerHeight>=90
  // Client rectangles of the readable text. The viewer leaves these areas to
  // us when it also reads the pictures on the same slide.
  function rects(blocks){
    const list=[],range=new Range()
    for(const {chunks} of blocks)for(const {node} of chunks){
      if(list.length>=240)return list
      if(!node.isConnected||!/[가-힣]/.test(node.data))continue
      range.selectNodeContents(node)
      for(const r of range.getClientRects()){
        if(r.width<4||r.height<4||r.bottom<0||r.right<0||r.top>innerHeight||r.left>innerWidth)continue
        list.push([r.left,r.top,r.right,r.bottom].map(Math.round))
      }
    }
    return list
  }
  function report(){
    if(!on)return
    const {count,hits,text,blocks}=last||{count:0,hits:[],text:'',blocks:[]}
    send({command:'report',report:{count,hits,text,w:innerWidth,h:innerHeight,rects:rects(blocks)}})
  }
  function painted(result){last=result;report()}
  async function apply(){
    if(!on||loading||!document.body||!large()||document.querySelector(sensitive))return
    if(!ready){
      // Picture slides and empty helper frames never need the dictionary.
      // Many lessons build their text after loading, so wait for it to appear.
      if(!/[가-힣]{2}/.test(document.body.innerText)){
        report()
        watch??=new MutationObserver(()=>{clearTimeout(moved);moved=setTimeout(apply,220)})
        watch.observe(document.body,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['class','style','hidden']})
        return
      }
      watch?.disconnect()
      loading=true
      const reply=await send({command:'load'})
      loading=false
      if(!reply?.loaded||!globalThis.__bichumReader)return
      ready=true
      if(!on)return
    }
    globalThis.__bichumReader('on')
  }
  function set(value){
    if(on===value)return
    on=value
    if(on){send({command:'hello'});apply()}
    else{last=null;watch?.disconnect();clearTimeout(moved);globalThis.__bichumReader?.('off')}
  }
  // The largest picture in the middle of an image-only slide. Same-origin
  // pixels only; a tainted canvas throws and yields nothing.
  async function picture(){
    if(!on||!large()||document.hidden)return
    for(const el of document.elementsFromPoint(innerWidth/2,innerHeight/2)){
      if(el.matches('video,object,embed,iframe,dialog,[role=dialog],input,textarea,[contenteditable=true]'))return
      const r=el.getBoundingClientRect(),style=getComputedStyle(el)
      if(r.width<innerWidth*.45||r.height<innerHeight*.35||style.visibility!=='visible'||style.opacity==='0')continue
      let source,fit=style.objectFit,position=style.objectPosition
      if(el.matches('img,canvas'))source=el
      else{
        const url=/^url\("([^"]+)"\)$/.exec(style.backgroundImage)?.[1]
        if(!url||!['100% 100%','100%','cover','contain'].includes(style.backgroundSize))continue
        fit=style.backgroundSize;position=style.backgroundPosition
        source=new Image()
        source.src=url
        await source.decode()
      }
      const iw=source.naturalWidth||source.width,ih=source.naturalHeight||source.height
      if(!iw||!ih)continue
      const w=r.width,h=r.height
      let dw=w,dh=h
      if(fit==='100%'){dw=w;dh=ih*w/iw}
      else if(fit==='contain'||fit==='cover'){
        const k=fit==='cover'?Math.max(w/iw,h/ih):Math.min(w/iw,h/ih)
        dw=iw*k;dh=ih*k
      }else if(!['fill','100% 100%'].includes(fit))continue
      const at=position.split(/\s+/)
      const offset=(v='50%',free)=>v.endsWith('%')?free*parseFloat(v)/100:v.endsWith('px')?parseFloat(v):NaN
      const dx=offset(at[0],w-dw),dy=offset(at[1],h-dh)
      if(!Number.isFinite(dx+dy))continue
      const k=Math.min(Math.max(1,devicePixelRatio||1),1680/w,1300/h)
      const c=document.createElement('canvas')
      c.width=Math.round(w*k);c.height=Math.round(h*k)
      const g=c.getContext('2d',{alpha:false})
      g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)
      g.scale(c.width/w,c.height/h)
      g.drawImage(source,dx,dy,dw,dh)
      const image=c.toDataURL('image/png')
      if(image.length<12000000)return {image,w:innerWidth,h:innerHeight,area:[r.left/innerWidth,r.top/innerHeight,r.right/innerWidth,r.bottom/innerHeight]}
      return
    }
  }
  globalThis.__bichumFrame={painted}
  chrome.runtime.onMessage.addListener((m,sender,reply)=>{
    if(sender.id!==chrome.runtime.id||sender.tab)return
    if(m?.to==='bichum-frame-set')set(!!m.on)
    else if(m?.to==='bichum-frame-ping')reply(true)
    else if(m?.to==='bichum-frame-picture'){
      picture().catch(()=>{}).then(value=>reply(value||null))
      return true
    }
  })
  // Text revealed by scrolling or resizing keeps its colour. Only the areas
  // handed to the viewer have to follow.
  const follow=()=>{
    if(!on)return
    if(!ready)return void apply()
    clearTimeout(moved)
    moved=setTimeout(report,160)
  }
  addEventListener('resize',follow,{passive:true})
  addEventListener('scroll',follow,{capture:true,passive:true})
  addEventListener('keydown',e=>{if(on&&e.isTrusted&&e.key==='Escape')send({command:'escape'})},true)
  send({command:'hello'}).then(reply=>{if(reply?.on)set(true)})
})()
