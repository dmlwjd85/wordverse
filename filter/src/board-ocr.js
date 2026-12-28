// This document has no page access. It holds only one transient board signature,
// a local OCR worker and the in-flight crop. No history or persistence.
'use strict'
let worker,reference,active,timeout,cancel,run=0
function dispose(){
  clearTimeout(timeout)
  cancel?.({paused:true})
  cancel=null
  reference=active=null
  run++
  worker?.terminate()
  worker=null
}
const asset=name=>chrome.runtime.getURL('local/'+name)
// Use the bundled Tesseract worker protocol directly. A worker that stalls
// during startup must be terminable even before the language model has loaded.
let job=0,portable=false
function startWorker(){
  const w=new Worker(asset('worker.js'))
  let pending
  const reject=()=>pending?.finish(false)
  w.onerror=reject
  w.onmessageerror=reject
  w.onmessage=({data:m})=>{
    if(m.jobId===pending?.jobId&&m.status!=='progress')pending?.finish(m.status==='resolve',m.data)
  }
  return {
    terminate(){reject();w.terminate()},
    request(action,payload,ms=6000){
      return new Promise((resolve,rejectJob)=>{
        const jobId=String(++job)
        const timer=setTimeout(()=>finish(false),ms)
        function finish(ok,value){
          if(pending?.jobId!==jobId)return
          clearTimeout(timer)
          pending=null
          if(ok)resolve(value)
          else rejectJob(Error(action))
        }
        pending={finish,jobId}
        try{w.postMessage({workerId:'bichum',jobId,action,payload})}catch{finish(false)}
      })
    }
  }
}
async function getWorker(turn,stage){
  if(worker)return worker
  stage.name='model'
  const response=await fetch(asset('kor.traineddata.gz'))
  if(!response.ok)throw Error('model')
  const data=new Uint8Array(await response.arrayBuffer())
  if(data.length<100000)throw Error('model')
  for(const compat of portable?[true]:[false,true]){
    if(turn!==run)throw Error('cancelled')
    stage.name='engine'
    const w=worker=startWorker()
    try{
      await w.request('load',{options:{lstmOnly:true,corePath:asset(compat?'core-portable.js':'core.js')}},compat?7000:4300)
      stage.name='model'
      await w.request('loadLanguage',{langs:[{code:'kor',data}],options:{cacheMethod:'none',gzip:true,lstmOnly:true}})
      await w.request('initialize',{langs:'kor',oem:1,config:{}})
      if(turn!==run)throw Error('cancelled')
      portable=compat
      return w
    }catch(e){
      w.terminate()
      if(worker===w)worker=null
      if(turn!==run||compat||stage.name!=='engine')throw e
    }
  }
}
// Hidden documents can throttle Image.decode or canvas.toBlob. Decode the
// incoming PNG bytes directly, and give the worker the encoded crop.
function png(value){
  if(!value.startsWith('data:image/png;base64,'))throw Error('png')
  const data=atob(value.slice(22))
  const bytes=new Uint8Array(data.length)
  for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i)
  return bytes
}
function draw(source,x,y,w,h,width,height){
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  const ctx=c.getContext('2d',{willReadFrequently:true,alpha:false})
  ctx.fillStyle='white';ctx.fillRect(0,0,width,height)
  ctx.drawImage(source,x,y,w,h,0,0,width,height)
  return ctx
}
function thumb(image,x,y,w,h){
  const scale=Math.min(1,590/w,410/h)
  const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale))
  const ctx=draw(image,x,y,w,h,W,H)
  const data=ctx.getImageData(0,0,W,H).data
  const bits=new Uint8Array(W*H)
  // Use ink / paper instead of RGB. Recolouring black on white or the reverse
  // should never by itself be treated as a slide change.
  for(let i=0,j=0;i<data.length;i+=4,j++){
    const lo=Math.min(data[i],data[i+1],data[i+2])
    const hi=Math.max(data[i],data[i+1],data[i+2])
    bits[j]=lo>162?2:hi<126?0:1
  }
  return {bits,W,H}
}
// Store only a coarse mask of previously read glyph boxes. Large dark type
// changing to coloured ink may otherwise trigger repeated OCR on a still slide.
function glyphMask(signature,lines){
  const {W,H}=signature
  const mask=new Uint8Array(W*H)
  for(const line of lines)for(const [,x,y,w,h] of line.boxes){
    const l=Math.max(0,Math.floor(x*W)-2),r=Math.min(W,Math.ceil((x+w)*W)+2)
    const t=Math.max(0,Math.floor(y*H)-2),b=Math.min(H,Math.ceil((y+h)*H)+2)
    for(let i=t;i<b;i++)mask.fill(1,i*W+l,i*W+r)
  }
  signature.mask=mask
}
function changed(a,b){
  if(!a||a.W!==b.W||a.H!==b.H)return true
  let n=0,full=0
  const cols=Math.ceil(b.W/16),tiles=new Uint16Array(cols*Math.ceil(b.H/16))
  for(let i=0;i<b.bits.length;i++){
    // The first probe sees the newly applied bright fill and dark rim. Keep
    // a separate sample for those cells and watch for later changes there.
    if(a.mask?.[i]&&!a.painted)continue
    const baseline=a.mask?.[i]?a.painted:a.bits
    const diff=Math.abs(baseline[i]-b.bits[i])
    if(!diff)continue
    n++
    if(diff===2)full++
    const tile=(Math.floor(i/b.W)>>4)*cols+((i%b.W)>>4)
    // A two-syllable answer is tiny compared to the whole projector.
    // Ignore the filter's own soft recolouring, but count new strokes locally.
    tiles[tile]+=diff===2?3:1
    if(tiles[tile]>=27)return true
  }
  return full>Math.max(18,b.bits.length*.00024)||n>Math.max(100,b.bits.length*.018)
}
// Korean OCR sometimes recognises the line perfectly, but assigns two syllables
// to a single bounding box. On uniform Hangul lines, use the actual ink valleys.
function align(line,text,lum,W,H){
  if(!/^[가-힣][가-힣 ,.?!]*$/.test(text)||line.confidence<55)return
  const {x0:left,y0:top,x1:right,y1:bottom}=line.bbox
  const height=bottom-top,width=right-left
  if(height<10||width*height>2100000||left<0||top<0||right>W||bottom>H)return
  const units=[...text].map(ch=>/[가-힣]/.test(ch)?1:ch===' '?.25:.28)
  const step=width/units.reduce((a,b)=>a+b,0)
  if(step<height*.62||step>height*1.45)return
  const samples=[]
  for(let x=left;x<right;x+=Math.ceil(width/32)){
    samples.push(lum(x,top-2),lum(x,bottom+2))
  }
  const bg=samples.sort((a,b)=>a-b)[samples.length>>1],dark=bg<127
  const ink=new Uint16Array(width+1)
  for(let x=left;x<right;x++){
    for(let y=top;y<bottom;y++)if((dark?1:-1)*(lum(x,y)-bg)>60)ink[x-left]++
  }
  function edge(center){
    let x=Math.round(center),score=Infinity
    for(let a=Math.max(0,Math.ceil(center-step*.19));a<=Math.min(width,center+step*.19);a++){
      const cost=ink[a]*4+(ink[a-1]||0)+(ink[a+1]||0)+Math.abs(center-a)*.28
      if(cost<score){score=cost;x=a}
    }
    return x
  }
  let cursor=0
  const boxes=[]
  for(let at=0;at<text.length;at++){
    const from=cursor
    cursor+=step*units[at]
    if(units[at]!==1)continue
    let a=edge(from),b=edge(cursor)
    while(a<b&&ink[a]<1)a++
    while(a<b&&ink[b-1]<1)b--
    if(b-a<step*.4||b-a>step*1.28)return
    boxes.push([at,(left+a)/W,top/H,(b-a)/W,height/H,dark])
  }
  return boxes
}
// Tesseract may attach several Hangul syllables (and even the opening
// parenthesis of a measurement) to one symbol. Estimate the script pitch from
// neighbouring starts, then split each Hangul run at local ink valleys. Digits,
// units and punctuation never take up a Hangul slot.
function alignRuns(line,text,lum,W,H){
  const {x0:left,y0:top,x1:right,y1:bottom}=line.bbox
  const height=bottom-top,width=right-left
  if(height<10||width<=0||width*height>2100000||left<0||top<0||right>W||bottom>H)return
  const positions=new Map(),pitches=[]
  let pos=0
  for(const word of line.words||[])for(const symbol of word.symbols||[]){
    if(!symbol.bbox||!symbol.text?.trim())continue
    const ch=symbol.text.trim(),at=text.indexOf(ch,pos)
    if(at<0)continue
    pos=at+ch.length
    if(!/^[가-힣]$/.test(ch))continue
    const {x0,x1}=symbol.bbox
    if(x1<=x0||x0<left-height||x1>right+height)continue
    positions.set(at,{x0,x1})
    const diff=x0-positions.get(at-1)?.x0
    if(diff>height*.59&&diff<height*1.98)pitches.push(diff)
  }
  if(!positions.size)return
  const median=a=>a.sort((a,b)=>a-b)[Math.floor((a.length-1)/2)]
  const pitch=median(pitches)||height*1.07
  const samples=[]
  for(let x=left;x<right;x+=Math.ceil(width/48))samples.push(lum(x,top-2),lum(x,bottom+2))
  const bg=median(samples),dark=bg<127
  const ink=new Uint16Array(width+1)
  for(let x=0;x<width;x++)for(let y=top;y<bottom;y++){
    if((dark?1:-1)*(lum(x+left,y)-bg)>58)ink[x]++
  }
  const aligned=[]
  for(const match of text.matchAll(/[가-힣]+/g)){
    const start=match.index,n=match[0].length
    if(n>90)continue
    const offsets=[]
    for(let j=0;j<n;j++){
      const spot=positions.get(start+j)
      if(spot)offsets.push(spot.x0-left-j*pitch)
    }
    if(!offsets.length)continue
    // Use the run's first leading edge for merged boxes. Ignore the right
    // edge of a merged symbol, which may lie beyond the following word.
    const base=median(offsets),first=positions.get(start),last=positions.get(start+n-1)
    let anchor=first?first.x0-left:base
    if(Math.abs(anchor-base)>pitch*.55&&offsets.length>2)anchor=base
    let step=pitch
    if(last&&n>1){
      const local=(last.x1-left-anchor)/(n-.09)
      if(Math.abs(local-pitch)<pitch*.13)step=local
    }
    let end=anchor+n*step
    if(start===0)anchor=0
    if(start+n===text.length)end=width
    if(end-anchor<step*.44)continue
    const split=[]
    for(let j=0;j<=n;j++){
      const predicted=j===n?end:anchor+j*step
      let target=predicted
      const sym=positions.get(start+j)
      if(j>0&&j<n&&sym&&Math.abs(sym.x0-left-predicted)<step*.29){
        target=.55*predicted+.45*(sym.x0-left)
      }
      const radius=(j===0||j===n ? .44 : .35)*step
      let best=Infinity,cut
      const low=Math.max(j?split[j-1]+Math.floor(step*.42):0,Math.round(target-radius))
      for(let x=low;x<=Math.min(width,target+radius);x++){
        // A cut lies between columns, not through the centre of either.
        const before=ink[x-1]||0,after=ink[x]||0
        const cost=3*Math.min(before,after)+.35*(before+after)+Math.abs(x-target)*.29
        if(cost<best){best=cost;cut=x}
      }
      if(cut==null)break
      split.push(cut)
    }
    if(split.length!==n+1)continue
    for(let j=0;j<n;j++){
      let a=split[j],b=split[j+1]
      while(a<b&&!ink[a])a++
      while(a<b&&!ink[b-1])b--
      if(b-a<step*.4||b-a>step*1.29)continue
      aligned.push([start+j,(left+a)/W,top/H,(b-a)/W,height/H,dark])
    }
  }
  return aligned.length?aligned:undefined
}
// Recognition can run at a different resolution from the projector. Extract
// the ink from the original crop and quantize both edges to its pixel grid.
// The overlay only needs alpha, never the background or other page content.
function stencilLine(boxes,frame){
  const {W,H,dx,dy,w,h,pixels}=frame
  const lum=(x,y)=>{
    const k=4*(y*W+x)
    return (pixels[k]*3+pixels[k+1]*6+pixels[k+2])/10
  }
  const coords=boxes.map(([,x,y,bw,bh])=>[dx+x*w,dy+y*h,dx+(x+bw)*w,dy+(y+bh)*h])
  for(const [i,box] of boxes.entries()){
    const [x,y,r,b]=coords[i]
    const px=Math.min(3,Math.max(1,(r-x)*.052)),py=Math.min(5,Math.max(1,(b-y)*.09))
    let l=Math.max(0,Math.floor(x-px)),u=Math.min(W,Math.ceil(r+px))
    const t=Math.max(0,Math.floor(y-py)),v=Math.min(H,Math.ceil(b+py))
    // Avoid adding a stroke from an adjacent particle to the coloured syllable.
    const prev=coords[i-1],next=coords[i+1]
    if(prev&&prev[0]<x)l=Math.max(l,Math.round((prev[2]+x)/2))
    if(next&&next[2]>r)u=Math.min(u,Math.round((r+next[0])/2))
    if(l>=u||t>=v){box[6]=[1,1,'AA=='];continue}
    const samples=[]
    for(let j=l;j<u;j+=Math.max(1,Math.floor((u-l)/20)))samples.push(lum(j,t),lum(j,v-1))
    samples.sort((a,b)=>a-b)
    const bg=samples[samples.length>>1],dark=bg<127
    const contrast=Math.max(65,dark?255-bg:bg)
    // Recheck the OCR cuts on the projector pixel grid, including boundaries
    // beside uncoloured syllables, punctuation and narrow units.
    const weights=new Map()
    function weight(xx){
      if(xx<0||xx>=W)return 0
      if(weights.has(xx))return weights.get(xx)
      let sum=0
      for(let yy=t;yy<v;yy++){
        if((dark?lum(xx,yy)-bg:bg-lum(xx,yy))>contrast*.25)sum++
      }
      weights.set(xx,sum)
      return sum
    }
    function edge(x0){
      let best=Infinity,cut=x0
      const radius=Math.min(12,Math.max(2,Math.round((r-x)*.14)))
      for(let xx=Math.max(0,x0-radius);xx<=Math.min(W,x0+radius);xx++){
        const a=weight(xx-1),b=weight(xx)
        const score=3*Math.min(a,b)+.24*(a+b)+Math.abs(xx-x0)*.25
        if(score<best){best=score;cut=xx}
      }
      return cut
    }
    const start=edge(l),end=edge(u)
    if(end-start>(r-x)*.56){l=start;u=end}
    const nx=Math.min(256,u-l),ny=Math.min(256,v-t)
    const alpha=new Uint8Array(nx*ny)
    for(let row=0,k=0;row<ny;row++){
      const sy=t+Math.floor((row+.5)*(v-t)/ny)
      for(let col=0;col<nx;col++){
        const sx=l+Math.floor((col+.5)*(u-l)/nx)
        const value=lum(sx,sy)
        const ink=(dark?value-bg:bg-value)/contrast
        // Solid strokes are opaque. Fractional edge pixels retain smoothing.
        alpha[k++]=Math.min(255,Math.max(0,Math.round((ink-.045)*470)))
      }
    }
    let encoded=''
    for(let j=0;j<alpha.length;j+=4096)encoded+=String.fromCharCode(...alpha.subarray(j,j+4096))
    box.splice(1,5,(l-dx)/w,(t-dy)/h,(u-l)/w,(v-t)/h,dark,[nx,ny,btoa(encoded)])
  }
}
function originalFrame(img,x,y,w,h,ctx){
  const ox=Math.floor(x),oy=Math.floor(y)
  const W=Math.min(img.width,Math.ceil(x+w))-ox,H=Math.min(img.height,Math.ceil(y+h))-oy
  if(W*H>9600000){
    const {width,height}=ctx.canvas
    return {W:width,H:height,dx:0,dy:0,w:width,h:height,pixels:ctx.getImageData(0,0,width,height).data}
  }
  const full=draw(img,ox,oy,W,H,W,H)
  const pixels=full.getImageData(0,0,W,H).data
  full.canvas.width=full.canvas.height=1
  return {W,H,dx:x-ox,dy:y-oy,w,h,pixels}
}
function rows(blocks,ctx){
  const W=ctx.canvas.width,H=ctx.canvas.height
  const pix=ctx.getImageData(0,0,W,H).data
  const luminance=(x,y)=>{
    const i=(Math.min(H-1,Math.max(0,y))*W+Math.min(W-1,Math.max(0,x)))*4
    return (pix[i]*3+pix[i+1]*6+pix[i+2])/10
  }
  const list=[]
  let chars=0
  for(const block of blocks||[])for(const para of block.paragraphs||[])for(const line of para.lines||[]){
    const text=line.text.trim()
    if(!/[가-힣]\s*[가-힣]/.test(text)||text.length>400||line.confidence<30)continue
    const boxes=[]
    let pos=0
    // Tesseract's Korean word boundaries can split a word into syllables.
    // Preserve line.text spacing for morphology, and align glyphs by UTF-16 offset.
    for(const word of line.words||[])for(const s of word.symbols||[]){
      if(!s?.bbox||!s.text)continue
      const ch=s.text.trim()
      if(!ch)continue
      const at=text.indexOf(ch,pos)
      if(at<0)continue
      pos=at+ch.length
      if(!/^[가-힣]$/.test(ch)||s.confidence<42)continue
      const {x0,y0,x1,y1}=s.bbox
      const width=x1-x0,height=y1-y0
      if(height<7||width<3||width>height*2.5||x0<0||x1>W||y0<0||y1>H)continue
      let dark=0
      for(const x of [x0,Math.floor((x0+x1)/2),x1]){
        if(luminance(x,y0-2)<126)dark++
        if(luminance(x,y1+2)<126)dark++
      }
      boxes.push([at,x0/W,y0/H,width/W,height/H,dark>=4])
    }
    const uniform=align(line,text,luminance,W,H)
    const refined=uniform||alignRuns(line,text,luminance,W,H)
    const mapping=new Map(boxes.map(box=>[box[0],box]))
    for(const box of refined||[])mapping.set(box[0],box)
    const aligned=[...mapping.values()].sort((a,b)=>a[0]-b[0])
    if(aligned.length>=2)list.push({text,boxes:aligned})
    chars+=text.length
    if(chars>=5000||list.length===140)return list
  }
  return list
}
// Look for newly visible dark strokes outside recognised text. Only retry
// compact answer regions, using the current clean frame, never old pixels.
function missingAnswer(before,now){
  const {W,H,bits,mask}=now
  if(before?.W!==W||before.H!==H)return
  let left=W,top=H,right=0,bottom=0,n=0
  for(let i=0;i<bits.length;i++){
    if(bits[i]!==0||before.bits[i]===0||mask[i])continue
    const x=i%W,y=Math.floor(i/W)
    left=Math.min(left,x);right=Math.max(right,x+1)
    top=Math.min(top,y);bottom=Math.max(bottom,y+1)
    n++
  }
  const w=right-left,h=bottom-top
  if(n<14||w<8||h<5||h>H*.36||w*h>W*H*.19||w/h<.65||n>w*h*.72)return
  // Ignore changed punctuation beside already read text or decoration.
  if(n<w*h*.055)return
  const margin=Math.min(9,Math.max(3,Math.round(h*.32)))
  return [Math.max(0,left-margin)/W,Math.max(0,top-margin)/H,
          Math.min(W,right+margin)/W,Math.min(H,bottom+margin)/H]
}
async function recoverAnswer(engine,source,region,lines){
  const [l,t,r,b]=region,w=r-l,h=b-t
  const width=w*source.width,height=h*source.height
  const scale=Math.min(3,132/height,1024/width)
  const tile=draw(source,l*source.width,t*source.height,width,height,
                  Math.ceil(width*scale),Math.ceil(height*scale))
  const image=png(tile.canvas.toDataURL('image/png'))
  const data=await engine.request('recognize',{image,options:{tessedit_pageseg_mode:width/height>1.35?'7':'6'},output:{text:true,blocks:true}},2300)
  const existing=lines.flatMap(line=>line.boxes)
  for(const extra of rows(data.blocks,tile)){
    if(lines.length>=140)break
    let duplicate=false
    for(const box of extra.boxes){
      box[1]=l+box[1]*w;box[2]=t+box[2]*h
      box[3]*=w;box[4]*=h
      const cx=box[1]+box[3]/2,cy=box[2]+box[4]/2
      if(existing.some(([,x,y,bw,bh])=>cx>=x&&cx<x+bw&&cy>=y&&cy<y+bh))duplicate=true
    }
    if(!duplicate)lines.push(extra)
  }
}
async function read(m,turn,stage){
  const img=await createImageBitmap(new Blob([png(m.image)],{type:'image/png'}))
  try{return await scan(img,m,turn,stage)}finally{img.close()}
}
// Live text in the lesson frame is already coloured there. Cover it with its
// own background so that only pictures are read, and so that our colours are
// never mistaken for a new page.
function withoutText(img,[left,top,right,bottom],skip){
  const W=img.width,H=img.height
  const g=draw(img,0,0,W,H,W,H)
  const x=left*W,y=top*H,w=(right-left)*W,h=(bottom-top)*H
  const pad=Math.max(3,Math.round(H*.005))
  const boxes=skip.filter(v=>Array.isArray(v)&&v.length===4&&v.every(Number.isFinite)).map(([a,b,c,d])=>{
    const l=Math.max(0,Math.floor(x+a*w)-pad),t=Math.max(0,Math.floor(y+b*h)-pad)
    const r=Math.min(W,Math.ceil(x+c*w)+pad),u=Math.min(H,Math.ceil(y+d*h)+pad)
    const [red,green,blue]=g.getImageData(Math.min(W-1,l),Math.min(H-1,t),1,1).data
    return {l,t,w:r-l,h:u-t,fill:'rgb('+red+','+green+','+blue+')'}
  })
  for(const b of boxes){g.fillStyle=b.fill;g.fillRect(b.l,b.t,b.w,b.h)}
  return g.canvas
}
async function scan(img,m,turn,stage){
  stage.name='bounds'
  const [left,top,right,bottom]=m.area
  if(!(left>=0&&top>=0&&right<=1&&bottom<=1&&right>left&&bottom>top))throw Error('Invalid bounds')
  const x=left*img.width,y=top*img.height,w=(right-left)*img.width,h=(bottom-top)*img.height
  if(turn!==run)return {paused:true}
  if(m.skip?.length)img=withoutText(img,m.area,m.skip)
  const signature=thumb(img,x,y,w,h)
  if(m.probe && reference){
    if(changed(reference,signature))return {refresh:true}
    reference.painted??=signature.bits
    return {same:true}
  }
  if(m.probe)return {refresh:true}
  // Projectors and high-DPI displays can provide huge screenshots. Limit the
  // first scan, then handle panels and widely spaced headings on the retry.
  const cap=m.viewer?(m.enhance?1360:1680):2304
  const factor=Math.min(2.4,cap/w,1800/h,Math.sqrt((m.viewer?1900000:3100000)/(w*h)),Math.max(1,1660/w))
  const ctx=draw(img,x,y,w,h,Math.ceil(w*factor),Math.ceil(h*factor))
  const started=performance.now()
  const engine=await getWorker(turn,stage)
  if(turn!==run)return {paused:true}
  stage.name='pixels'
  let source=ctx.canvas
  if(m.viewer&&m.enhance){
    // Remove pastel boxes and coloured decorations for the recognition pass.
    // The colour masks below still come from the original glyphs.
    const W=source.width,H=source.height
    const mono=draw(source,0,0,W,H,W,H)
    const frame=mono.getImageData(0,0,W,H),pixels=frame.data
    let bright=0
    for(let i=0;i<pixels.length;i+=64)if(pixels[i+1]>140)bright++
    const invert=bright<pixels.length/128
    for(let i=0;i<pixels.length;i+=4){
      const lum=(pixels[i]*3+pixels[i+1]*6+pixels[i+2])/10
      pixels[i]=pixels[i+1]=pixels[i+2]=((invert?255-lum:lum)-74)*3.5
    }
    mono.putImageData(frame,0,0)
    source=mono.canvas
  }
  const image=png(source.toDataURL('image/png'))
  stage.name='recognize'
  const data=await engine.request('recognize',{image,options:m.enhance?{tessedit_pageseg_mode:'11'}:{},output:{text:true,blocks:true}},m.viewer?19500:16000)
  stage.name='glyphs'
  if(turn!==run)return {paused:true}
  const lines=rows(data.blocks,ctx)
  if(m.viewer&&reference&&performance.now()-started<18800){
    glyphMask(signature,lines)
    const region=missingAnswer(reference,signature)
    if(region){
      try{await recoverAnswer(engine,ctx.canvas,region,lines)}
      catch{
        // This optional pass can time out. Keep the successful main read.
        if(worker===engine){engine.terminate();worker=null}
      }
      if(turn!==run)return {paused:true}
    }
  }
  if(m.stencil){
    const frame=originalFrame(img,x,y,w,h,ctx)
    for(const line of lines)stencilLine(line.boxes,frame)
  }
  glyphMask(signature,lines)
  reference=signature
  return {lines}
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(m?.to!=='bichum-ocr'||sender.id!==chrome.runtime.id||sender.tab)return
  if(m.forget){
    if(active===m.key)dispose()
    reply({paused:true});return
  }
  if(m.key!==active){dispose();active=m.key}
  const turn=++run
  clearTimeout(timeout)
  const stage={name:'decode'}
  const reasons={
    decode:'화면 이미지 열기 실패',bounds:'수업 영역 확인 실패',engine:'한글 인식 도구 시작 실패',
    model:'한글 자료 로드 실패 · 확장 새로고침 필요',pixels:'그림 변환 실패',recognize:'본문 인식 지연 · 다시 읽기',glyphs:'글자 위치 분석 실패'
  }
  let timer
  const limit=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Recognition timeout')),m.viewer?25000:20000)})
  const stopped=new Promise(resolve=>{cancel=resolve})
  Promise.race([read(m,turn,stage),limit,stopped]).then(r=>reply(turn===run?r:{paused:true}),()=>{
    if(turn===run){
      if(stage.name==='engine'||stage.name==='recognize')portable=true
      dispose()
      reply({error:reasons[stage.name],stage:stage.name})
    }
    else reply({paused:true})
  }).finally(()=>{
    clearTimeout(timer)
    if(turn===run){cancel=null;timeout=setTimeout(dispose,16000)}
  })
  return true
})
