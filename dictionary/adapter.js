// CatchHunter 0.5.8. Runs between reader.js and shell.js in the same WebView.
// No network, image history, identity, entitlement or reward changes.
function installFilter252(reader,core,symbols){
  if (!reader||typeof reader.scan!=='function'||typeof reader.explain!=='function'||!symbols)
    throw Error('CatchHunter reader/seed missing')
  if (reader.filter252) return
  const scan0=reader.scan, explain0=reader.explain
  const {terms,recommend,profile,part,canRead}=core
  const valid=(w,h)=>w.length===h.length && /^[가-힣]+$/.test(w) &&
    [...w].every((c,i)=>symbols[c+h[i]]&&part(c,h[i]))
  // Use the game's existing verified extra-word channel. shell.js checks
  // D.symbols again and skips every word that already has a registered id.
  const known=new Set(reader.extraWords.map(x=>x.w+':'+x.h))
  const extra=reader.extraWords.slice()
  for(const w of Object.keys(terms)){
    if(!/^[가-힣]{2,10}$/.test(w)||!canRead(w,'',w,0,w.length))continue
    for(const [h,,g] of terms[w][1]){
      const key=w+':'+h
      if(!known.has(key)&&valid(w,h)){
        extra.push({w,h,g:g||''})
        known.add(key)
      }
    }
  }
  function bounds(boxes){
    const a=boxes.filter(Boolean)
    if(!a.length)return
    return {x0:Math.min(...a.map(p=>p.x0)),x1:Math.max(...a.map(p=>p.x1)),
            y0:Math.min(...a.map(p=>p.y0)),y1:Math.max(...a.map(p=>p.y1))}
  }
  const widthOf=c=>/[가-힣㐀-鿿]/.test(c)?1:/\s/.test(c)?.31:/[()[\]{}.,:;!?'"·]/.test(c)?.34:/[mwMW]/.test(c)?.86:/[0-9A-Za-z]/.test(c)?.57:.64
  function packLine(tokens,width,height){
    if(!Array.isArray(tokens)||tokens.length>200)return
    let text='',boxes=[]
    for(const piece of tokens){
      if(!Array.isArray(piece)||typeof piece[0]!=='string')continue
      const [raw,x0,y0,x1,y1,edges]=piece
      const s=raw.normalize('NFC').trim()
      if(!s||s.length>200||![x0,y0,x1,y1].every(Number.isFinite)||x0>=x1||y0>=y1||
        x1<=0||y1<=0||x0>=width||y0>=height)continue
      const accurate=Array.isArray(edges)&&edges.length===s.length+1&&edges.every((n,k)=>
          Number.isFinite(n)&&n>=x0-1&&n<=x1+1&&(!k||edges[k-1]<n))
      const prev=boxes[boxes.length-1]
      const gap=prev?(x0-prev.x1)/Math.max(1,Math.min(y1-y0,prev.y1-prev.y0)):1
      const left=text.match(/[가-힣]+$/)?.[0],right=s.match(/^[가-힣]+/)?.[0]
      const split=left&&right&&gap>=-.18&&gap<=.24&&
         (terms[left+right] || (left.length===1 && /^(?:유리|편리|불리|유용|일정|안전|충분)(?:한|할|하게|하면|하다|합니다|된|하게도|하고)$/.test(left+right)))&&
         !/^(?:할수|있을수|될수|볼수|갈수|나의)$/.test(left+right)
      if(text&&!/^[.,!?。！？)）]/u.test(s)&&!split){text+=' ';boxes.push(null)}
      const weights=s.split('').map(widthOf)
      const unit=(x1-x0)/weights.reduce((a,b)=>a+b,0)
      let x=x0
      for(let k=0;k<s.length;k++){
        const nx=accurate?edges[k+1]:x+unit*weights[k]
        text+=s[k]
        boxes.push(/\s/.test(s[k])?null:{x0:accurate?edges[k]:x,x1:nx,y0,y1})
        x=nx
      }
      if(text.length>200)return
    }
    if(!/[가-힣]/.test(text))return
    const b=bounds(boxes)
    if(!b)return
    const dy=Math.abs((b.y0+b.y1-height)/2)
    return {text,boxes,b,dy,distance:dy+.6*Math.max(0,b.x0-width/2,width/2-b.x1)}
  }
  function sense(hit){
    const parts=hit.at.map((_,k)=>{
      const sound=hit.word[k],hanja=hit.origin[k]
      const info=part(sound,hanja,hit.origin)
      return info?{sound,meaning:info.meaning,color:info.color}:null
    })
    if(parts.some(Boolean))return {word:hit.word,meaning:hit.gloss||'',parts}
  }
  function analyze(text,context){
    const hits=recommend(text,false,context).filter(h=>h.origin)
    // Restore a missing space between two classroom nouns only if both are
    // recognised independently and there is exactly one complete split.
    for(const m of text.matchAll(/[가-힣]+/gu)){
      const s=m[0],i=m.index
      if(s.length<4||s.length>10||terms[s]||hits.some(h=>h.start<i+s.length&&h.end>i))continue
      if(!/^(?:학습|수업|교육|교과|인구|기후|지역|사회|자연|경제|정답|문제|실험|과학|환경|세계|역사|체험|안전|교통|자료|산업|문화|출석|건강|금융|뉴스)/.test(s))continue
      const options=[]
      for(let j=2;j<=s.length-2;j++){
        const a=s.slice(0,j),b=s.slice(j)
        if(!terms[a]||!terms[b])continue
        const pair=recommend(a+' '+b,false,context)
        if(pair.length!==2||pair[0].word!==a||pair[1].word!==b||pair.some(h=>!h.origin))continue
        options.push(pair.map((h,k)=>({...h,start:i+h.start-k,end:i+h.end-k,at:h.at.map(n=>i+n-k)})))
      }
      if(options.length===1)hits.push(...options[0])
    }
    return hits.sort((a,b)=>a.start-b.start)
  }
  const plain={article:true,lesson:true,school:true,levels:[]}
  function explain(text){
    const hits=analyze(text,plain)
    if(hits.length)return hits.map(sense).filter(Boolean)
    return explain0(text).filter(h=>h.word!=='나의')
  }
  function marksOf(hits){
    const marks=[]
    for(const hit of hits)hit.at.forEach((i,k)=>{
      const info=part(hit.word[k],hit.origin[k])
      if(info)marks.push({i,c:info.color})
    })
    return marks
  }
  function solve(frame,allowed,photo){
    const {width:w,height:h,lines,radius:rad=Math.min(w,h)*.375}=frame
    if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||!Array.isArray(lines)||
       !Number.isFinite(rad)||rad<=0||lines.length>200)return null
    if(lines.some(line=>!Array.isArray(line)||line.length>200||line.some(p=>!Array.isArray(p)||typeof p[0]!=='string'||
        ![p[1],p[2],p[3],p[4]].every(Number.isFinite)||p[0].length>200)))return null
    const rows=lines.map(line=>packLine(line,w,h)).filter(Boolean).sort((a,b)=>a.b.y0-b.b.y0)
    if(!rows.length)return null
    const row=rows.reduce((a,b)=>a.distance<b.distance?a:b)
    if(!photo&&row.dy>h*.12)return null
    // Keep the native spacing model, sentence selection and in-app allowlist.
    const previous=scan0(frame,allowed,photo)
    const oldText=photo?previous?.text:scan0(frame,()=>false,true)?.text
    const compact=s=>s.replace(/\s/g,'')
    if(photo){
      const text=oldText&&compact(oldText)!==compact(row.text)?oldText:row.text
      const hits=analyze(text,plain)
      if(!hits.length&&previous&&!/나의/.test(text))return previous
      return {text,marks:marksOf(hits)}
    }
    const j=rows.indexOf(row)
    const near=[rows[j-1]?.text,rows[j+1]?.text].filter(Boolean).join(' ')
    const context={...plain,levels:[profile(near),profile(rows.slice(0,24).map(x=>x.text).join(' ').slice(0,1600))]}
    const candidates=[]
    const cx=w/2,cy=h/2
    let preciseRejection=false,conflict=false
    function consider(text,boxes){
      for(const hit of analyze(text,context)){
        if(hit.word.length<2||!valid(hit.word,hit.origin))continue
        const id=hit.word+':'+hit.origin
        if(previous?.text===hit.word && previous.id!==id &&
           (hit.basis==='낱말의 쓰임'||hit.basis==='한자 병기'))conflict=true
        if(!allowed(id)||hit.at.some(i=>!boxes[i]))continue
        if(previous?.text===hit.word)preciseRejection=true
        const rect=bounds(hit.at.map(i=>boxes[i]))
        const {x0,x1,y0,y1}=rect
        if(Math.hypot(Math.max(cx-x0,x1-cx),Math.max(cy-y0,y1-cy))>rad)continue
        const dx=Math.max(0,x0-cx,cx-x1),dy=Math.max(0,y0-cy,cy-y1)
        if(dx>Math.min(rad*.12,(y1-y0)*.35)||dy>Math.min(rad*.10,(y1-y0)*.4))continue
        const score=Math.hypot(dx,dy)*10+Math.hypot((x0+x1)/2-cx,(y0+y1)/2-cy)
        const marks=marksOf([hit]).map((v,i)=>({i,c:v.c}))
        if(marks.length!==hit.word.length)continue
        candidates.push({score,hit,value:{text:hit.word,marks,id,at:0,length:hit.word.length,rect}})
      }
    }
    consider(row.text,row.boxes)
    if(!candidates.length&&oldText&&compact(oldText)===compact(row.text)&&oldText!==row.text){
      const active=row.boxes.filter(Boolean)
      let n=0
      consider(oldText,oldText.split('').map(c=>/\s/.test(c)?null:active[n++]))
    }
    const best=candidates.sort((a,b)=>a.score-b.score)[0]
    if(best){
      if(previous?.text===best.value.text&&previous.id!==best.value.id&&
         (best.hit.basis==='용례와 사용 빈도'||best.hit.basis==='사전 후보')&&
         row.text===best.value.text&&rows.length===1)return previous
      return best.value
    }
    if(previous?.text==='나의'&&!/나의\s*[（(]儺儀[）)]/.test(row.text))return null
    if(conflict)return null
    if(preciseRejection&&lines.some(line=>line.some(p=>Array.isArray(p[5]))))return null
    return previous
  }
  function scan(frame,allowed,photo=false){
    if(!frame||typeof allowed!=='function')return null
    const first=solve(frame,allowed,photo)
    if(!Array.isArray(frame.retryLines)||(photo?first?.marks?.length:first))return first
    const retry=solve({...frame,lines:frame.retryLines,retryLines:undefined},allowed,photo)
    return (photo?retry?.marks?.length:retry)?retry:first
  }
  reader.extraWords=extra
  reader.scan=scan
  reader.explain=explain
  reader.filter252=true
}
