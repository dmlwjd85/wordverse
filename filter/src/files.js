// Local reader. No account, storage, service worker, external URL or file-system permission.
'use strict'
const $=id=>document.getElementById(id)
const {analyze,part,choicesFor,profile}=globalThis.Bichum
const embedded=globalThis.BichumReaderFiles
const link=name=>embedded?.urls[name]||new URL('local/'+name,location.href).href
const node=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e}
let doc,colour=true,show=true,size=23,editing=false
const current=d=>d===doc&&!d.closed
const fail=msg=>{throw new Error(msg)}
function status(text,error=false){
  $('message').className=error?'error':''
  $('message').textContent=text
}
function busy(d,message){
  if(!current(d))return
  d.running=!!message
  $('busy').hidden=!message
  $('reader').inert=!!message
  $('reader').hidden=!!message&&!d.data
  $('start').hidden=true
  status(message)
}
function reset(){
  const d=doc
  doc=null
  if(d){
    d.closed=true
    d.stopHangul?.()
    d.task?.cancel()
    if(d.load){
      d.load.destroy().catch(()=>{}).finally(()=>{d.bridge?.destroy();d.port?.terminate()})
    }else d.port?.terminate()
    d.ocr?.terminate()
    d.abortOCR?.()
    d.pages.clear()
  }
  $('deck').hidden=true
  for(const id of ['deck-name','deck-body','deck-notes','deck-stat','deck-index'])$(id).replaceChildren()
  $('meaning').close()
  $('detail').replaceChildren()
  $('word-title').textContent=''
  $('paper').replaceChildren()
  $('words').replaceChildren()
  $('draft').value=''
  $('name').textContent=''
  $('file').value=''
  $('start').hidden=false
  $('busy').hidden=$('reader').hidden=true
  editing=false
  status('')
}
function xmlText(xml){
  const dom=new DOMParser().parseFromString(xml,'application/xml')
  if(dom.getElementsByTagName('parsererror').length)fail('한글 문서의 XML 본문이 손상됐습니다.')
  // A table cell can itself contain paragraphs. Walk runs in reading order just once.
  let result=''
  const walker=dom.createTreeWalker(dom,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT)
  let n
  while((n=walker.nextNode())){
    if(n.nodeType===3){if(n.parentNode.localName==='t')result+=n.nodeValue;continue}
    if(n.localName==='p'||n.localName==='lineBreak')result+='\n'
    else if(n.localName==='tab')result+='\t'
    else if(n.localName==='fwSpace'||n.localName==='nbSpace')result+=' '
  }
  return result
}
async function hangul(d,buffer){
  const r=await new Promise((resolve,reject)=>{
    const w=new Worker(embedded?.hangul||'hangul-worker.js')
    const finish=(fn,v)=>{clearTimeout(timer);w.terminate();d.stopHangul=null;fn(v)}
    d.stopHangul=()=>finish(reject,Error('한글 문서를 읽는 데 시간이 너무 오래 걸립니다.'))
    const timer=setTimeout(d.stopHangul,20000)
    w.onerror=()=>finish(reject,Error('한글 문서를 불러올 수 없습니다.'))
    w.onmessage=e=>finish(resolve,e.data)
    w.postMessage({buffer,kind:d.kind},[buffer])
  })
  if(r.error)fail(r.error)
  const text=(r.xml?r.xml.map(xmlText).join('\n'):r.text).normalize('NFC').replace(/\n{3,}/g,'\n\n').trim()
  if(!text)fail('읽을 수 있는 본문이 없습니다. 그림 문서는 화면을 캡처해 붙여넣어 주세요.')
  if(text.length>1500000)fail('글자가 150만 자를 넘습니다. 한글 문서를 나눠 열어 주세요.')
  d.sections=[]
  for(let i=0;i<text.length;){
    let end=Math.min(i+3800,text.length)
    if(end<text.length){
      const cut=Math.max(text.lastIndexOf('\n',end),text.lastIndexOf(' ',end))
      if(cut>i+2300)end=cut+1
      else if(/[\ud800-\udbff]/.test(text[end-1]))end--
    }
    d.sections.push(text.slice(i,end))
    i=end
  }
  d.total=d.sections.length
}
function canvas(width,height){
  const c=document.createElement('canvas')
  c.width=Math.max(1,Math.ceil(width));c.height=Math.max(1,Math.ceil(height))
  const ctx=c.getContext('2d',{alpha:false})
  ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)
  return c
}
function scaleFor(w,h,target){
  if(!Number.isFinite(w*h)||w*h<1)fail('이미지 크기를 확인해 주세요.')
  return Math.min(target,4400/Math.max(w,h),Math.sqrt(8500000/(w*h)))
}
async function bitmap(file){
  const b=await createImageBitmap(file)
  try {
    const scale=scaleFor(b.width,b.height,Math.max(1,Math.min(3,1700/b.width)))
    const c=canvas(b.width*scale,b.height*scale)
    c.getContext('2d').drawImage(b,0,0,c.width,c.height)
    return c
  }finally{b.close()}
}
async function pdf(d,buffer){
  const lib=await import(link('pdf.mjs'))
  if(!current(d))return
  d.port=new Worker(link('pdf.worker.mjs'),{type:'module'})
  d.bridge=new lib.PDFWorker({port:d.port})
  d.load=lib.getDocument({worker:d.bridge,data:new Uint8Array(buffer),isEvalSupported:false,enableXfa:false,
    cMapUrl:link('cmaps/'),cMapPacked:true,standardFontDataUrl:link('standard_fonts/'),
    wasmUrl:link('wasm/'),iccUrl:link('iccs/'),useWorkerFetch:true,useSystemFonts:true,
    maxImageSize:40000000,canvasMaxAreaInBytes:48000000,stopAtErrors:false})
  d.pdf=await d.load.promise
  d.total=d.pdf.numPages
}
function pdfText(items){
  let s='',last
  for(const it of items){
    if(typeof it.str!=='string')continue
    if(last && !s.endsWith('\n')){
      const h=Math.max(1,Math.min(last.height||10,it.height||10))
      const gap=it.transform[4]-last.transform[4]-last.width
      if(Math.abs(last.transform[5]-it.transform[5])>h*.65)s+='\n'
      else if(gap>h*.2&&!/\s$/.test(s)&&!/^\s/.test(it.str))s+=' '
    }
    s+=it.str
    if(it.hasEOL)s+='\n'
    last=it
  }
  return s.normalize('NFC').replace(/[\u200b\u00ad\u0000]/g,'').trim()
}
async function readPDFPage(d,index,skip){
  const page=await d.pdf.getPage(index+1)
  if(!current(d))return {}
  try{
    const {width,height}=page.getViewport({scale:1})
    const viewport=page.getViewport({scale:scaleFor(width,height,Math.max(2,Math.min(4,1700/width)))})
    const c=canvas(viewport.width,viewport.height)
    d.task=page.render({canvasContext:c.getContext('2d'),viewport,background:'#fff',annotationMode:0})
    try{await d.task.promise}finally{d.task=null}
    const text=skip?'':pdfText((await page.getTextContent().catch(()=>({items:[]}))).items)
    return {c,text}
  }finally{page.cleanup()}
}
async function recognize(d,c){
  busy(d,'기기에서 한글을 인식하고 있어요…')
  const worker=async()=>{
    if(!d.ocr){
      const ocr=await Tesseract.createWorker('kor',1,{
        workerPath:link('worker.js'),corePath:link('core.js'),langPath:link(''),
        workerBlobURL:false,cacheMethod:'none',gzip:true,
        logger:m=>{
          if(current(d)&&m.status==='recognizing text')status('글자 인식 중 · '+Math.round(m.progress*100)+'%')
        },
        errorHandler:()=>d.abortOCR?.()
      })
      if(!current(d)||aborted){await ocr.terminate();return ''}
      d.ocr=ocr
    }
    const {data}=await d.ocr.recognize(c)
    return data.text.normalize('NFC').trim()
  }
  let timer,aborted=false
  const limit=new Promise((_,reject)=>{
    d.abortOCR=()=>{aborted=true;reject(Error('글자 인식을 완료하지 못했어요. 선명한 사진을 사용하거나 글자를 직접 고쳐 주세요.'))}
    timer=setTimeout(d.abortOCR,90000)
  })
  try{return await Promise.race([limit,worker()])}
  catch(err){d.ocr?.terminate();d.ocr=null;throw err}
  finally{clearTimeout(timer);d.abortOCR=null}
}
async function openFile(file){
  if(!file)return
  if(editing&&$('draft').value!==doc.data.text&&!confirm('고친 글자를 버리고 다른 파일을 여시겠어요?'))return
  reset()
  if(!file.size||file.size>64*1024*1024)return status('비어 있지 않은 64MB 이하의 파일을 선택해 주세요.',true)
  const kind=file.name.split('.').pop().toLowerCase()
  const isHwp=['hwp','hwpx'].includes(kind)
  const d=doc={kind,isHwp,total:1,index:0,pages:new Map(),closed:false}
  busy(d,'파일을 기기에서 열고 있어요…')
  $('name').textContent=file.name
  colour=show=true
  try{
    if(kind==='pptx')return await openDeck(d,file)
    if(kind==='ppt'||kind==='pptm')fail('PowerPoint에서 다른 이름으로 저장을 눌러 일반 PowerPoint 프레젠테이션(.pptx)으로 저장한 뒤 열어 주세요.')
    if(kind==='pdf'||isHwp){
      const data=await file.arrayBuffer()
      if(!current(d))return
      if(isHwp)await hangul(d,data)
      else await pdf(d,data)
    }else if(/^(png|jpe?g|webp|bmp|avif)$/.test(kind)||/^image\/(png|jpeg|webp|bmp|avif)$/.test(file.type)){
      d.image=await bitmap(file)
    }else fail('PPTX, PDF, HWP 5, HWPX 또는 JPG·PNG·WebP·BMP·AVIF 이미지를 선택해 주세요.')
    if(current(d))await loadPage(d,0)
  }catch(e){showError(d,e)}
}
function showError(d,e){
  if(!current(d))return
  if(!d.data)reset()
  else busy(d,'')
  status(e.name==='PasswordException'?'암호가 설정된 PDF는 지원하지 않습니다.':
    /[가-힣]/.test(e.message)?e.message:'파일을 읽지 못했습니다. 손상 여부와 형식을 확인해 주세요.',true)
}
async function loadPage(d,index,retry=false){
  if(index<0||index>=d.total||!current(d))return
  busy(d,'자료를 읽고 있어요…')
  try{
    let data=d.pages.get(index),c=d.image,text='',error=''
    if(d.pdf){
      if(retry)c=d.canvas
      else ({c,text}=await readPDFPage(d,index,!!data))
    }else if(d.isHwp)text=d.sections[index]
    if(!current(d))return
    if(!data||retry){
      const scan=!!c&&(retry||!text.replace(/\s/g,'')||/\uFFFD{2,}/.test(text)||(/^\s*\d{1,4}\s*$/.test(text)))
      if(scan){
        try{
          const value=await recognize(d,c)
          if(value)text=value
          else error='글자를 찾지 못했어요. 선명한 사진을 사용하거나 글자 고치기를 눌러 입력해 주세요.'
        }catch(e){error=e.message}
      }
      if(!current(d))return
      if(text.length>40000)fail('한 쪽의 글자가 4만 자를 넘습니다. 쪽을 나눠서 열어 주세요.')
      if(!data||!error)data={text,scan,changes:new Map()}
      d.pages.set(index,data)
    }
    Object.assign(d,{canvas:c,index,data})
    if(c)$('paper').replaceChildren(c)
    busy(d,'')
    paint()
    $('words').scrollTop=$('paper').scrollTop=0
    if(error)status(error,true)
  }catch(e){showError(d,e)}
}
function mark(b,text,hit,origin){
  let pos=hit.start
  for(const [i,offset] of hit.at.entries()){
    if(offset>pos)b.append(text.slice(pos,offset))
    const span=node('span',text[offset])
    const info=part(text[offset],origin[i])
    if(info)Bichum.sense(span,info)
    b.append(span)
    pos=offset+1
  }
}
function detail(hit){
  const d=doc.data
  const {origin,gloss}=d.changes.get(hit.start)||hit
  $('word-title').textContent=hit.word+' · '+origin
  const div=$('detail')
  const basis=d.changes.has(hit.start)?'직접 선택':hit.basis==='한자 병기'?'원문에 적힌 한자':hit.provisional?'추천한 뜻':'문장에서 찾은 뜻'
  div.replaceChildren(node('p',basis),node('h2',gloss||hit.word))
  const row=node('p','')
  for(const [i,k] of [...hit.word].entries()){
    const info=part(k,origin[i],origin)
    if(!info)continue
    const span=node('strong',k);Bichum.sense(span,info)
    row.append(info.meaning+' ',span)
  }
  div.append(row)
  const other=choicesFor(hit.word).filter(v=>v.origin!==origin||v.gloss!==gloss)
  if(other.length)div.append(node('p','다른 뜻으로 바꾸기 · 현재 위치에만 적용'))
  for(const v of other){
    const b=node('button',v.origin+'　'+v.gloss)
    b.onclick=()=>{d.changes.set(hit.start,v);$('meaning').close();paint();$('words').querySelector('[data-at="'+hit.start+'"]')?.focus({preventScroll:true})}
    div.append(b)
  }
  $('meaning').showModal()
  $('meaning').scrollTop=0
}
function paint(){
  const d=doc,{text,scan,changes}=d.data
  $('reader').hidden=false
  $('editor').hidden=!editing
  $('words').hidden=editing
  $('note').textContent=(d.isHwp?'한글 본문만 읽어요. 표의 셀은 순서대로 표시하며 그림·수식·쪽 배치는 생략될 수 있어요.':
    scan?'사진에서 읽은 글자는 틀릴 수 있어요. 원본을 보며 글자 고치기로 바로잡아 주세요.':
    'PDF의 글자를 추출했어요. 누락되거나 순서가 다르면 사진으로 다시 읽기를 사용하세요.')+' 수정은 이 파일을 닫을 때 사라져요.'
  $('paging').hidden=d.total===1
  $('pos').textContent=(d.index+1)+' / '+d.total+(d.isHwp?' 구간':' 쪽')
  $('prev').disabled=editing||!d.index
  $('next').disabled=editing||d.index===d.total-1
  $('retry').hidden=!d.pdf
  $('show').hidden=d.isHwp
  $('show').textContent=show?'원본 숨기기':'원본 보기'
  $('show').setAttribute('aria-pressed',String(show))
  $('source').hidden=d.isHwp||!show
  $('sheets').classList.toggle('single',$('source').hidden)
  $('toggle').textContent=colour?'색 켜짐':'색 꺼짐'
  $('toggle').setAttribute('aria-pressed',String(colour))
  for(const name of ['toggle','retry','edit'])$(name).disabled=editing
  if(editing)return
  const out=$('words')
  if(!colour){out.textContent=text;$('count').textContent='';return}
  const hits=analyze(text,false,{article:true,levels:[profile(text)]}).filter(h=>h.origin)
  $('count').textContent='한자어 '+hits.length+'곳'
  const frag=document.createDocumentFragment()
  let pos=0
  for(const hit of hits){
    frag.append(text.slice(pos,hit.start))
    const b=node('button',''),choice=changes.get(hit.start)
    b.dataset.at=hit.start
    b.className='term'+(!choice&&hit.provisional&&hit.basis!=='한자 병기'?' guess':'')
    b.title=choice?.gloss||hit.gloss||hit.word
    b.onclick=()=>detail(hit)
    mark(b,text,hit,choice?.origin||hit.origin)
    frag.append(b)
    pos=hit.end
  }
  frag.append(text.slice(pos))
  out.replaceChildren(frag)
}
for(const b of document.querySelectorAll('.pick'))b.onclick=()=>$('file').click()
$('file').onchange=e=>openFile(e.target.files[0])
$('prev').onclick=()=>loadPage(doc,doc.index-1)
$('next').onclick=()=>loadPage(doc,doc.index+1)
$('retry').onclick=()=>{
  if((doc.data.edited||doc.data.changes.size)&&!confirm('이 쪽에서 고친 내용을 지우고 다시 읽을까요?'))return
  loadPage(doc,doc.index,true)
}
$('cancel').onclick=$('close').onclick=reset
$('show').onclick=()=>{show=!show;paint()}
$('toggle').onclick=()=>{colour=!colour;paint()}
$('edit').onclick=()=>{editing=true;$('draft').value=doc.data.text;paint();$('draft').focus()}
$('undo').onclick=()=>{editing=false;paint()}
$('apply').onclick=()=>{
  if(doc.data.text!==$('draft').value){
    doc.data.text=$('draft').value.normalize('NFC')
    doc.data.edited=true
    doc.data.changes.clear()
  }
  status('');editing=false;paint()
}
function zoom(by){
  size=Math.max(16,Math.min(52,size+by))
  document.documentElement.style.setProperty('--size',size+'px')
}
$('bigger').onclick=()=>zoom(3)
$('smaller').onclick=()=>zoom(-3)
document.addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('drag')})
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drag')})
document.addEventListener('drop',e=>{
  e.preventDefault();document.body.classList.remove('drag')
  if(e.dataTransfer.files.length===1)openFile(e.dataTransfer.files[0])
  else status('파일을 하나씩 열어 주세요.',true)
})
document.addEventListener('paste',e=>{
  const img=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'))
  if(img){e.preventDefault();openFile(img)}
})
window.addEventListener('pagehide',reset)

// PPTX review uses the same local dictionary as page reading. The original
// buffer is retained until close so repeated downloads start from the original.
function step(d){
  return (label,index,total)=>{
    if(!current(d))throw new Error('취소')
    status(label+' · '+index+' / '+total)
  }
}
async function openDeck(d,file){
  const data=await file.arrayBuffer()
  if(!current(d))return
  d.book=await BichumPptx.prepare(data,step(d))
  if(!current(d))return
  d.total=d.book.slides.length
  d.filename=file.name.replace(/\.pptx$/i,'')+'-비춤.pptx'
  $('deck-name').textContent=file.name
  $('deck-mode').value='auto'
  busy(d,'')
  $('reader').hidden=true
  $('deck').inert=false
  $('deck').hidden=false
  renderDeck()
}
function deckChoices(hit,source){
  const {origin,gloss}=hit.pick||hit
  const box=$('detail')
  $('word-title').textContent=hit.word+' · '+origin
  box.replaceChildren(node('p',hit.omit?'원래 색 유지 중':hit.pick?'직접 선택한 뜻':hit.provisional?'추천한 뜻':'문장에서 찾은 뜻'),node('h2',gloss||hit.word))
  const select=(label,value,omit=false)=>{
    const b=node('button',label)
    b.onclick=()=>{
      hit.pick=value;hit.omit=omit
      $('meaning').close();renderDeck()
      $('deck-body').querySelector('[data-spot="'+source+'"]')?.focus({preventScroll:true})
    }
    box.append(b)
  }
  if(!hit.omit)select('이 낱말은 원래 색 유지 · 풀이 제외',null,true)
  if(hit.pick||hit.omit)select('자동 분석으로 되돌리기',null)
  const others=choicesFor(hit.word).filter(v=>hit.omit||v.origin!==origin||v.gloss!==gloss)
  if(others.length)box.append(node('p','이 위치의 뜻 바꾸기'))
  for(const v of others)select(v.origin+'　'+v.gloss,v)
  $('meaning').showModal()
  $('meaning').scrollTop=0
}
function originalText(parent,line,from,to){
  if(from>=to)return
  let i=from,lo=0,hi=line.colors.length
  while(lo<hi){
    const mid=(lo+hi)>>1
    if(line.colors[mid].end<=from)lo=mid+1
    else hi=mid
  }
  for(let n=lo;n<line.colors.length;n++){
    const c=line.colors[n]
    if(c.start>=to)break
    if(c.end<=i)continue
    if(c.start>i)parent.append(line.text.slice(i,c.start))
    const end=Math.min(c.end,to)
    const s=node('span',line.text.slice(Math.max(i,c.start),end))
    s.style.color='#'+c.rgb
    parent.append(s)
    i=end
  }
  if(i<to)parent.append(line.text.slice(i,to))
}
function paintPptxGlyph(span,paint,style){
  span.style.color='#'+paint.c
  if(style==='outline')Bichum.finish.outline(span,paint)
  if(style==='underline'){
    span.style.textDecorationLine='underline'
    span.style.textDecorationStyle={sng:'solid',dash:'dashed',wavy:'wavy',dbl:'double'}[paint.u]
  }
  if(style==='number')span.append(node('sup',paint.rank))
}
function renderDeck(){
  const d=doc,slide=d.book.slides[d.index]
  const style=$('deck-style').value,mode=$('deck-mode').value
  const hint=$('deck-hint')
  hint.classList.toggle('warn',style==='number'||style==='outline')
  hint.textContent={
    plain:'십색 체계에 따라 글자색을 바꿔요. 원본의 글꼴과 글자 크기를 유지해요.',
    outline:'은빛 ✦와 금빛 ★, ★★, ★★★를 작은 윗첨자로 넣어요. 좁은 칸에서 줄이 바뀌면 색만 적용을 선택하세요.',
    underline:'1~3단계 실선　·　4~6단계 파선　·　7~8단계 물결선　·　9~10단계 겹선　 /　원래 밑줄이 있으면 유지해요.',
    number:'글자 위에 단계 숫자를 추가해요. 좁은 칸의 줄바꿈이나 글자 단위 애니메이션이 달라질 수 있어요.'
  }[style]
  $('deck-prev').disabled=d.index===0
  $('deck-next').disabled=d.index===d.total-1
  $('deck-index').textContent='슬라이드 '+(d.index+1)+' / '+d.total
  const body=$('deck-body'),notes=$('deck-notes')
  body.replaceChildren();notes.replaceChildren()
  let spot=0
  for(const line of slide.lines){
    if(!line.text.trim())continue
    const panel=node('div',''),bg=mode==='auto'?line.mode:mode
    panel.className=bg
    let pos=0
    for(const hit of line.hits){
      const value=hit.pick||hit
      originalText(panel,line,pos,hit.start)
      const b=node('button','')
      b.className='term'
      b.title=hit.omit?'원래 색 유지':value.gloss||hit.word
      b.dataset.spot=spot++
      b.onclick=()=>deckChoices(hit,b.dataset.spot)
      pos=hit.start
      if(!hit.omit)for(const [i,off] of hit.at.entries()){
        originalText(b,line,pos,off)
        const span=node('span',line.text[off]),paint=BichumPptx.ink(part(line.text[off],value.origin[i]),bg,style)
        if(paint){
          paintPptxGlyph(span,paint,style)
          if(style==='outline')Bichum.markGlyph(span,part(line.text[off],value.origin[i],value.origin))
        }
        b.append(span);pos=off+1
      }
      originalText(b,line,pos,hit.end);pos=hit.end
      panel.append(b)
    }
    originalText(panel,line,pos,line.text.length)
    body.append(panel)
  }
  if(!body.childElementCount)body.append(node('p','편집할 수 있는 본문이 없어요. 이 슬라이드는 원래대로 유지해요.'))
  for(const item of BichumPptx.descriptions(slide)){
    const row=node('div','')
    row.append(node('strong',item.word+' ['+item.origin+']'))
    if(item.provisional)row.append(node('small','추천'))
    if(item.gloss)row.append(node('p',item.gloss))
    for(const [i,info] of item.sounds.entries()){
      const sound=node('strong',info.ch)
      Bichum.sense(sound,info)
      row.append((i?' · ':'')+info.meaning+' ',sound,'('+info.rank+')')
    }
    notes.append(row)
  }
  if(!notes.childElementCount)notes.append(node('p','이 슬라이드에 추가할 풀이가 없어요.'))
  let count=0,empty=0
  for(const s of d.book.slides){
    if(!s.lines.some(l=>l.text.trim()))empty++
    for(const l of s.lines)for(const h of l.hits)if(!h.omit)count++
  }
  $('deck-stat').textContent='전체 한자어 '+count+'곳'+(empty?' · 편집할 본문이 없는 슬라이드 '+empty+'장':'')
  $('deck-export').disabled=!count
  if(!count)status('적용할 한자어가 없어요. 이미지로 만든 슬라이드는 글자색을 바꿀 수 없어요.')
  else status('')
}
$('deck-prev').onclick=()=>{if(doc.index>0){doc.index--;renderDeck()}}
$('deck-next').onclick=()=>{if(doc.index+1<doc.total){doc.index++;renderDeck()}}
$('deck-close').onclick=reset
$('deck-style').onchange=$('deck-mode').onchange=renderDeck
$('deck-export').onclick=async()=>{
  const d=doc
  if(!current(d)||d.running)return
  busy(d,'원본에서 복사본을 만들고 있어요…')
  $('deck').inert=true
  try{
    const blob=await BichumPptx.write(d.book,{style:$('deck-style').value,mode:$('deck-mode').value},step(d))
    if(!current(d))return
    const link=node('a','')
    link.href=URL.createObjectURL(blob)
    link.download=d.filename
    document.body.append(link);link.click();link.remove()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    busy(d,'')
    status('복사본을 만들었어요. 내려받은 파일에서 발표자 노트를 확인해 보세요.')
  }catch(e){
    if(current(d)){
      busy(d,'')
      status(/[가-힣]/.test(e.message)?e.message:'복사본을 만들지 못했어요. 파일 형식과 크기를 확인해 주세요.',true)
    }
  }finally{if(current(d)){$('reader').hidden=true;$('deck').inert=false}}
}
