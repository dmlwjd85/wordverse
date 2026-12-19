// Browser-only Korean OCR. No image upload, saved photo or camera stream.
import {createWorker, OEM, PSM, type Worker} from 'tesseract.js'

import {compareReadings,needsSecondRead} from './lensWords'

export function mountLens(host:HTMLElement,base:URL,accept:(text:string)=>void,signal:AbortSignal){
  host.className='lens'
  const message=document.createElement('p')
  message.setAttribute('role','status')
  message.textContent='한글이 잘 보이게 찍거나 사진을 고르세요. 사진은 기기 안에서만 읽고, 인식한 글에 바로 색을 입혀요.'
  const buttons:HTMLButtonElement[]=[]
  let busy=false
  function choose(label:string,camera:boolean) {
    const file=document.createElement('input')
    file.type='file'
    file.accept='image/*'
    file.hidden=true
    if(camera)file.setAttribute('capture','environment')
    const button=document.createElement('button')
    button.type='button'
    button.textContent=label
    button.onclick=()=>{ if(!busy) file.click() }
    file.onchange=()=>{
      const photo=file.files?.[0]
      file.value=''
      if(photo && !busy)void scan(photo)
    }
    buttons.push(button)
    host.append(button,file)
  }
  choose('사진 찍기',true)
  choose('사진 선택',false)
  const undo=document.createElement('button')
  undo.type='button'
  undo.hidden=true
  undo.textContent='처음 읽은 글로 되돌리기'
  undo.style.gridColumn='1 / -1'
  host.append(message,undo)

  async function scan(file:File){
    if(file.size>25*1024*1024){message.textContent='25MB 이하의 사진을 골라 주세요.';return}
    busy=true
    undo.hidden=true
    undo.onclick=null
    buttons.forEach(b=>b.disabled=true)
    message.textContent='비춤 렌즈를 준비하고 있어요…'
    const job=new AbortController()
    const cancel=()=>job.abort()
    signal.addEventListener('abort',cancel,{once:true})
    let worker:Worker|undefined
    const timeout=window.setTimeout(cancel,60000)
    const canvas=document.createElement('canvas')
    const img=new Image()
    const url=URL.createObjectURL(file)
    const cancelled=new Promise<never>((_,reject)=>job.signal.addEventListener('abort',()=>reject(new Error('cancelled')),{once:true}))
    try {
      img.src=url
      await Promise.race([img.decode(),cancelled])
      const scale=Math.min(2,2000/Math.max(img.naturalWidth,img.naturalHeight))
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale))
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
      const ctx=canvas.getContext('2d')!
      ctx.fillStyle='#fff'
      ctx.fillRect(0,0,canvas.width,canvas.height)
      ctx.drawImage(img,0,0,canvas.width,canvas.height)
      const ready=createWorker('kor',OEM.LSTM_ONLY,{
        workerPath:new URL('worker.min.js',base).href,
        corePath:new URL('tesseract-core-lstm.wasm.js',base).href,
        langPath:base.href,workerBlobURL:false,cacheMethod:'none',
        errorHandler:cancel,
        logger:e=>{
          if(!job.signal.aborted && e.status==='recognizing text')
            message.textContent='한글을 읽고 있어요… '+Math.round(e.progress*100)+'%'
        }
      })
      void ready.then(w=>{if(job.signal.aborted)void w.terminate()},()=>{})
      worker=await Promise.race([ready,cancelled])
      await Promise.race([worker.setParameters({tessedit_pageseg_mode:PSM.SINGLE_BLOCK}),cancelled])
      const {data}=await Promise.race([worker.recognize(canvas),cancelled])
      if(signal.aborted||job.signal.aborted)return
      const first=data.text.normalize().trim()
      let text=first
      if(needsSecondRead(first) && canvas.width>=180){
        message.textContent='글자 크기를 바꿔 한 번 더 읽고 있어요…'
        canvas.width=Math.round(canvas.width/2)
        canvas.height=Math.max(1,Math.round(canvas.height/2))
        ctx.fillStyle='#fff'
        ctx.fillRect(0,0,canvas.width,canvas.height)
        ctx.drawImage(img,0,0,canvas.width,canvas.height)
        try{
          const retry=await Promise.race([worker.recognize(canvas),cancelled])
          text=compareReadings(first,retry.data.text.normalize().trim())
        }catch{ /* Keep the first reading if a second pass is unavailable. */ }
        if(signal.aborted)return
      }
      if(!/[가-힣]/u.test(text)){
        message.textContent='한글을 찾지 못했어요. 글자가 크게 보이도록 다시 찍거나 아래에 직접 써 보세요.'
        return
      }
      accept(text.slice(0,1200))
      message.textContent=(text.length>1200?'처음 1,200자를 분석했어요. ':'사진 속 글에 비춤 사전을 적용했어요. ')+'잘못 읽은 글자는 아래에서 고칠 수 있어요.'
      if(first!==text){
        message.textContent='사진을 두 번 읽어 비춤 사전을 적용했어요. 처음 읽은 글은 “'+first+'”입니다.'
        undo.hidden=false
        undo.onclick=()=>{
          accept(first)
          undo.hidden=true
          message.textContent='처음 읽은 글로 되돌렸어요.'
        }
      }
    } catch {
      if(!signal.aborted)message.textContent='사진을 읽지 못했어요. 연결 상태를 확인하거나 JPG, PNG 사진으로 다시 시도해 보세요.'
    } finally {
      clearTimeout(timeout)
      signal.removeEventListener('abort',cancel)
      URL.revokeObjectURL(url)
      canvas.width=canvas.height=0
      if(worker)void worker.terminate()
      busy=false
      buttons.forEach(b=>b.disabled=false)
    }
  }
}
