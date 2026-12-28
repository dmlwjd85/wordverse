// Offline OOXML editor. Unchanged package parts retain their original bytes.
// Work with drawing runs, never a flattened image or an imported slide model.
;(()=>{
'use strict'
const {part,palette,profile,finish:{ink,colour,stops}}=globalThis.Bichum
const P='http://schemas.openxmlformats.org/presentationml/2006/main'
const A='http://schemas.openxmlformats.org/drawingml/2006/main'
const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const REL='http://schemas.openxmlformats.org/package/2006/relationships'
const CT='http://schemas.openxmlformats.org/package/2006/content-types'
const NS='urn:bichum:presenter:1'
const main='ppt/presentation.xml'
const fail=message=>{throw new Error(message)}
const MB=1024*1024
const malformed=()=>fail('PowerPoint 문서 구조를 확인할 수 없어요. 원본을 PowerPoint에서 열어 새 PPTX로 저장해 주세요.')
const children=(n,ns,name)=>n?[...n.children].filter(v=>v.namespaceURI===ns&&v.localName===name):[]
const child=(n,ns,name)=>n&&[...n.children].find(v=>v.namespaceURI===ns&&v.localName===name)
const first=(n,ns,name)=>n?.getElementsByTagNameNS(ns,name)[0]
const xml=(s)=>{
  if(/<!DOCTYPE|<!ENTITY/i.test(s))malformed()
  const d=new DOMParser().parseFromString(s,'application/xml')
  if(!d.documentElement||d.getElementsByTagName('parsererror').length)malformed()
  return d
}
function add(parent,ns,name,attrs={}){
  const n=parent.ownerDocument.createElementNS(ns,(ns===A?'a:':ns===P?'p:':'')+name)
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v))
  parent.append(n)
  return n
}
function parse(bytes){
  if(bytes.length>16*MB)fail('한 슬라이드의 XML이 너무 큽니다. 자료를 나누어 저장해 주세요.')
  const type=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':'utf-8'
  return xml(new TextDecoder(type,{fatal:true}).decode(bytes))
}
const encoder=new TextEncoder()
const serialize=d=>encoder.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+new XMLSerializer().serializeToString(d.documentElement))
const folder=file=>file.slice(0,file.lastIndexOf('/')+1)
const rels=file=>folder(file)+'_rels/'+file.slice(folder(file).length)+'.rels'
function absolute(file,target){
  if(!target||/^[a-z][a-z0-9+.-]*:|[?#\\]/i.test(target))malformed()
  const path=target.startsWith('/')?[]:folder(file).split('/').filter(Boolean)
  for(const piece of target.split('/')){
    if(piece==='..'){if(!path.length)malformed();path.pop()}
    else if(piece&&piece!=='.')path.push(piece)
  }
  return path.join('/')
}
function relative(file,to){
  const path=folder(file).split('/').filter(Boolean),rest=to.split('/')
  while(path.length&&path[0]===rest[0]){path.shift();rest.shift()}
  return '../'.repeat(path.length)+rest.join('/')
}
function archive(data){
  const bytes=new Uint8Array(data)
  if(bytes[0]===208&&bytes[1]===207)fail('암호가 걸렸거나 이전 형식의 문서예요. 암호를 해제한 PPTX 파일을 선택하세요.')
  if(bytes[0]!==80||bytes[1]!==75)malformed()
  let size=0
  const seen=new Set()
  const files=fflate.unzipSync(bytes,{filter:e=>{
    const n=e.name
    if(!n||/^[\/\\]|\\|[\x00-\x1f]|(?:^|\/)(?:\.\.?|__proto__|constructor|prototype)(?:$|\/)/.test(n)||seen.has(n))malformed()
    seen.add(n)
    if(/(^|\/)(vbaProject\.bin|_xmlsignatures\/)/i.test(n))fail('매크로나 전자 서명이 포함된 파일은 변환하지 않아요. 일반 PPTX 복사본을 선택해 주세요.')
    size+=e.originalSize
    if(!Number.isSafeInteger(size)||size>240*MB||e.originalSize>96*MB||seen.size>18000)fail('압축을 풀었을 때 너무 큰 자료예요. 파일을 나눠 주세요.')
    return !n.endsWith('/')
  }})
  const parts=new Map(Object.entries(files)),cache=new Map(),dirty=new Set()
  function read(file){
    if(!cache.has(file)){
      if(!parts.has(file))malformed()
      cache.set(file,parse(parts.get(file)))
    }
    return cache.get(file)
  }
  function put(file,d){
    cache.set(file,d)
    dirty.add(file)
  }
  function relationships(file){
    const name=rels(file)
    if(cache.has(name)||parts.has(name))return read(name).documentElement
    return null
  }
  function find(file,kind,id){
    const root=relationships(file)
    const rel=children(root,REL,'Relationship').find(n=>n.getAttribute('Type')===R+'/'+kind&&(!id||n.getAttribute('Id')===id))
    if(rel){
      if(rel.getAttribute('TargetMode')==='External')malformed()
      return absolute(file,rel.getAttribute('Target'))
    }
  }
  function connect(file,kind,to){
    const key=rels(file)
    let root=relationships(file)
    if(!root)root=xml('<Relationships xmlns="'+REL+'"/>').documentElement
    if(root.namespaceURI!==REL)malformed()
    const used=new Set(children(root,REL,'Relationship').map(n=>n.getAttribute('Id')))
    let i=1
    while(used.has('rId'+i))i++
    const id='rId'+i
    add(root,REL,'Relationship',{Id:id,Type:R+'/'+kind,Target:relative(file,to)})
    put(key,root.ownerDocument)
    return id
  }
  function register(file,kind){
    const key='[Content_Types].xml',d=read(key)
    if(!children(d.documentElement,CT,'Override').some(e=>e.getAttribute('PartName')==='/'+file)){
      add(d.documentElement,CT,'Override',{PartName:'/'+file,ContentType:'application/vnd.openxmlformats-officedocument.presentationml.'+kind+'+xml'})
      put(key,d)
    }
  }
  function fresh(stem,number){
    let n=number
    while(parts.has(stem+n+'.xml')||cache.has(stem+n+'.xml')||parts.has(rels(stem+n+'.xml')))n++
    return stem+n+'.xml'
  }
  function pack(){
    for(const name of dirty)parts.set(name,serialize(cache.get(name)))
    const out=Object.create(null)
    let total=0
    for(const [name,bytes] of parts){
      total+=bytes.length
      if(total>300*MB)fail('변환한 문서의 크기가 너무 큽니다. 자료를 나누어 변환해 주세요.')
      out[name]=[bytes,{level:/\.(xml|rels|vml|svg)$/i.test(name)?4:0}]
    }
    return new Blob([fflate.zipSync(out)],{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'})
  }
  if(!parts.has(main)||!parts.has('[Content_Types].xml'))malformed()
  const pres=read(main).documentElement
  if(pres.namespaceURI!==P)fail('PowerPoint에서 일반 PowerPoint 프레젠테이션(.pptx)으로 다시 저장해 주세요.')
  const types=read('[Content_Types].xml').documentElement
  if(!children(types,CT,'Override').some(e=>e.getAttribute('PartName')==='/'+main&&e.getAttribute('ContentType')==='application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml'))malformed()
  return {parts,read,put,find,connect,register,fresh,pack,pres,cache}
}
const tags=['noFill','solidFill','gradFill','blipFill','pattFill','grpFill']
function fillOf(n){
  return n&&[...n.children].find(v=>v.namespaceURI===A&&tags.includes(v.localName))
}
function surface(page,file){
  const layout=page.find(file,'slideLayout'),master=layout&&page.find(layout,'slideMaster')
  const chain=[file,layout,master].filter(Boolean).map(k=>page.read(k).documentElement)
  const theme=master&&page.find(master,'theme')
  const map={bg1:'lt1',bg2:'lt2',tx1:'dk1',tx2:'dk2'}
  for(const el of chain.slice().reverse()){
    const n=child(el,P,'clrMap')||first(el,A,'overrideClrMapping')
    if(n)for(const attr of n.attributes)map[attr.name]=attr.value
  }
  const scheme={dk1:'000000',lt1:'FFFFFF',dk2:'1F3855',lt2:'EEEEEE'}
  if(theme){
    const cs=first(page.read(theme),A,'clrScheme')
    if(cs)for(const item of cs.children){
      const c=item.firstElementChild
      const rgb=c?.getAttribute('lastClr')||c?.getAttribute('val')
      if(/^[a-f0-9]{6}$/i.test(rgb))scheme[item.localName]=rgb
    }
  }
  function luminance(fill){
    if(!fill||fill.localName==='noFill'||fill.localName==='grpFill'||first(fill,A,'alpha')?.getAttribute('val')==='0')return
    if(fill.localName==='gradFill'){
      const list=[...fill.getElementsByTagNameNS(A,'gs')].map(luminance).filter(Number.isFinite)
      if(list.length)return list.reduce((a,b)=>a+b,0)/list.length
    }
    const c=fill.firstElementChild
    if(!c)return
    const val=c.getAttribute('val')
    const hex=c.localName==='schemeClr'?scheme[map[val]||val]:c.getAttribute('lastClr')||val
    if(!/^[0-9a-f]{6}$/i.test(hex))return
    const [r,g,b]=hex.match(/../g).map(x=>parseInt(x,16))
    let l=.2126*r+.7152*g+.0722*b
    for(const effect of c.children){
      const v=Number(effect.getAttribute('val'))/100000
      if(['lumMod','shade'].includes(effect.localName))l*=v
      if(effect.localName==='lumOff')l+=255*v
      if(effect.localName==='tint')l=l*v+255*(1-v)
    }
    return l
  }
  let bg
  for(const el of chain){
    const n=child(child(el,P,'cSld'),P,'bg')
    if(!n)continue
    bg=luminance(fillOf(child(n,P,'bgPr'))||child(n,P,'bgRef'))
    break
  }
  return p=>{
    let local
    for(let host=p.parentElement;host;host=host.parentElement){
      const shape=child(host,P,'spPr')||child(host,A,'tcPr')||child(host,P,'grpSpPr')
      const f=fillOf(shape)
      if(f&&f.localName!=='noFill'&&f.localName!=='grpFill'){local=luminance(f);break}
      const ref=child(child(host,P,'style'),A,'fillRef')
      if(ref&&Number(ref.getAttribute('idx'))>0){local=luminance(ref);break}
    }
    const fg=luminance(fillOf(first(p,A,'rPr'))||fillOf(first(p,A,'defRPr')))
    const v=local??(fg>209?25:bg??255)
    return v<132?'dark':v<192?'tinted':'light'
  }
}
function paragraphs(doc){
  return [...doc.getElementsByTagNameNS(A,'p')].filter(p=>p.parentElement.localName==='txBody'&&[P,A].includes(p.parentElement.namespaceURI))
}
// PowerPoint preserves these markers in its standard extension lists.
// They identify only the runs and notes created by this editor.
function marker(parent,tag){
  const ext=child(parent,A,'extLst')||add(parent,A,'extLst')
  const item=add(ext,A,'ext',{uri:'{88670590-814E-43B7-A07C-875BA3334420}'})
  item.append(parent.ownerDocument.createElementNS(NS,'bc:'+tag))
}
function runs(p){
  let text=''
  const spans=[]
  for(const e of p.children){
    if(e.namespaceURI!==A)continue
    if(e.localName==='br'||e.localName==='fld'){text+='\n';continue}
    if(e.localName!=='r')continue
    const t=child(e,A,'t')
    if(!t||first(e,NS,'grade'))continue
    spans.push({e,start:text.length,value:t.textContent})
    text+=t.textContent
  }
  return {text,spans}
}
function selected(h){return h.omit?null:h.pick||h}
// DrawingML angles are clockwise from the x axis, CSS angles from up.
function gradient(parent,colors,positions=stops,degrees=55){
  const fill=add(parent,A,'gradFill',{rotWithShape:'1'})
  const gs=add(fill,A,'gsLst')
  for(const [i,val] of colors.entries())add(add(gs,A,'gs',{pos:positions[i]*1000}),A,'srgbClr',{val})
  add(fill,A,'lin',{ang:degrees*60000,scaled:'0'})
  return fill
}
function appearance(p,c,shine){
  for(const el of [...p.children])if(el.namespaceURI===A&&tags.includes(el.localName))el.remove()
  const fill=shine?gradient(p,shine):add(p,A,'solidFill')
  if(!shine)add(fill,A,'srgbClr',{val:c})
  p.insertBefore(fill,[...p.children].find(e=>e!==fill&&!(e.namespaceURI===A&&e.localName==='ln'))||null)
}

function decorate(pr,paint,style){
  appearance(pr,paint.c,paint.shine)
  if(style==='outline'){
    let line=child(pr,A,'ln')
    if(line&&!child(line,A,'noFill'))return // Keep a teacher's original stroke.
    line?.remove()
    const sz=Number(pr.getAttribute('sz'))||1800
    const width=Math.min(20000,Math.max(2700,Math.round(sz*(paint.shine?4.7:4))))
    line=add(pr,A,'ln',{w:width})
    if(paint.edge)gradient(line,paint.edge,[0,31,65,100],100)
    else add(add(line,A,'solidFill'),A,'srgbClr',{val:paint.border})
    add(line,A,'round')
    pr.insertBefore(line,pr.firstChild)
  }
  if(style==='underline'&&(!pr.hasAttribute('u')||pr.getAttribute('u')==='none')){
    pr.setAttribute('u',paint.u)
  }
}
function tintParagraph(p,line,mode,style){
  const {text,spans}=runs(p)
  if(text!==line.text)malformed()
  for(const r of children(p,A,'r'))if(first(r,NS,'grade'))r.remove()
  const paints=new Map()
  for(const hit of line.hits){
    const v=selected(hit)
    if(!v)continue
    hit.at.forEach((offset,i)=>{
      const info=part(text[offset],v.origin[i],v.origin)
      const val=ink(info,mode==='auto'?line.mode:mode,style)
      if(val&&style==='outline')val.stars=globalThis.Bichum.star(info)?.symbol
      if(val)paints.set(offset,val)
    })
  }
  for(const {e,start,value} of spans){
    const pieces=[]
    for(let j=0;j<value.length;j++){
      const val=paints.get(start+j)
      if(!pieces.length||pieces.at(-1).val?.rank!==val?.rank||val?.shine||(val&&style==='number'))pieces.push({val,value:''})
      pieces.at(-1).value+=value[j]
    }
    if(!pieces.some(t=>t.val))continue
    const frag=p.ownerDocument.createDocumentFragment()
    for(const segment of pieces){
      const r=e.cloneNode(true),t=child(r,A,'t')
      t.textContent=segment.value
      frag.append(r)
      if(segment.val){
        let pr=child(r,A,'rPr')
        if(!pr){pr=add(r,A,'rPr');r.insertBefore(pr,t)}
        decorate(pr,segment.val,style)
        if(style==='number'||segment.val.stars){
          const num=add(frag,A,'r')
          const sz=Number(pr.getAttribute('sz'))||Number(first(p,A,'defRPr')?.getAttribute('sz'))||2200
          const np=add(num,A,'rPr',{lang:'en-US',baseline:segment.val.stars?61000:38000,sz:Math.max(400,Math.round(sz*(segment.val.stars?.32:.6))),b:'1'})
          appearance(np,segment.val.c)
          marker(np,'grade')
          add(num,A,'t').textContent=segment.val.stars||String(segment.val.rank)
        }
      }
    }
    e.replaceWith(frag)
  }
  if(runs(p).text!==text)malformed()
}
function descriptions(slide){
  const entries=new Map()
  for(const line of slide.lines)for(const hit of line.hits){
    const v=selected(hit)
    if(!v)continue
    const {origin,gloss}=v,word=hit.word
    const key=JSON.stringify([word,origin,gloss])
    const provisional=!hit.pick&&!!hit.provisional&&hit.basis!=='한자 병기'
    if(entries.has(key)){
      if(provisional)entries.get(key).provisional=true
      continue
    }
    const sounds=hit.at.map((off,i)=>{
      const info=part(line.text[off],origin[i],origin)
      return info&&{...info,rank:palette.indexOf(info.color)+1}
    }).filter(x=>x&&x.rank)
    if(sounds.length)entries.set(key,{word,origin,gloss,provisional,sounds})
  }
  return [...entries.values()]
}
function notesDoc(kind){
  const doc=xml('<p:'+kind+' xmlns:p="'+P+'" xmlns:a="'+A+'" xmlns:r="'+R+'"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld></p:'+kind+'>')
  const e=doc.documentElement
  if(kind==='notesMaster'){
    const attrs={bg1:'lt1',tx1:'dk1',bg2:'lt2',tx2:'dk2',hlink:'hlink',folHlink:'folHlink'}
    for(let i=1;i<=6;i++)attrs['accent'+i]='accent'+i
    add(e,P,'clrMap',attrs)
    add(add(add(e,P,'notesStyle'),A,'lvl1pPr'),A,'defRPr',{sz:'1200'})
  }else add(add(e,P,'clrMapOvr'),A,'masterClrMapping')
  return doc
}
function placeholder(doc,kind,idx,box){
  const tree=first(doc,P,'spTree')
  if(!tree)malformed()
  const id=1+Math.max(1,...[...tree.getElementsByTagNameNS(P,'cNvPr')].map(n=>Number(n.getAttribute('id'))||0))
  const sp=add(tree,P,'sp')
  const tail=child(tree,P,'extLst')
  if(tail)tree.insertBefore(sp,tail)
  const nv=add(sp,P,'nvSpPr')
  add(nv,P,'cNvPr',{id,name:kind==='body'?'발표자 노트':'슬라이드'})
  add(nv,P,'cNvSpPr')
  add(add(nv,P,'nvPr'),P,'ph',{type:kind,...(idx?{idx}:{})})
  const pr=add(sp,P,'spPr')
  if(box){
    const xf=add(pr,A,'xfrm')
    const [x,y,cx,cy]=box.map(Math.round)
    add(xf,A,'off',{x,y});add(xf,A,'ext',{cx,cy})
    add(add(pr,A,'prstGeom',{prst:'rect'}),A,'avLst')
  }
  return sp
}
function getMaster(pkg,slide){
  let key=pkg.find(main,'notesMaster')
  if(key)return pkg.read(key)
  key=pkg.fresh('ppt/notesMasters/notesMaster',1)
  const master=notesDoc('notesMaster')
  const size=child(pkg.pres,P,'notesSz')
  const w=Number(size?.getAttribute('cx'))||6858000,h=Number(size?.getAttribute('cy'))||9144000
  placeholder(master,'sldImg',null,[w*.08,h*.05,w*.84,h*.40])
  const body=placeholder(master,'body',1,[w*.08,h*.49,w*.84,h*.46])
  const tx=add(body,P,'txBody')
  add(tx,A,'bodyPr');add(tx,A,'lstStyle');add(tx,A,'p')
  const layout=pkg.find(slide,'slideLayout'),base=layout&&pkg.find(layout,'slideMaster')
  const theme=(base&&pkg.find(base,'theme'))||pkg.find(main,'theme')||'ppt/theme/theme1.xml'
  if(!pkg.parts.has(theme))malformed()
  pkg.connect(key,'theme',theme)
  pkg.put(key,master);pkg.register(key,'notesMaster')
  const id=pkg.connect(main,'notesMaster',key)
  const root=pkg.pres
  let lst=child(root,P,'notesMasterIdLst')
  if(!lst){
    lst=add(root,P,'notesMasterIdLst')
    root.insertBefore(lst,child(root,P,'handoutMasterIdLst')||child(root,P,'sldIdLst'))
  }
  add(lst,P,'notesMasterId').setAttributeNS(R,'r:id',id)
  pkg.put(main,root.ownerDocument)
  return master
}
function findPH(doc,type){
  return [...doc.getElementsByTagNameNS(P,'sp')].find(s=>first(s,P,'ph')?.getAttribute('type')===type)
}
function notes(pkg,slide,number,items,style){
  let key=pkg.find(slide,'notesSlide')
  if(!items.length&&(!key||!first(pkg.read(key),NS,'entry')))return
  const master=getMaster(pkg,slide)
  const idx=type=>first(findPH(master,type),P,'ph')?.getAttribute('idx')
  let doc
  if(key)doc=pkg.read(key)
  else{
    key=pkg.fresh('ppt/notesSlides/notesSlide',number)
    doc=notesDoc('notes')
    placeholder(doc,'sldImg',idx('sldImg'))
    pkg.connect(slide,'notesSlide',key)
    pkg.connect(key,'slide',slide)
    pkg.connect(key,'notesMaster',pkg.find(main,'notesMaster'))
    pkg.register(key,'notesSlide')
  }
  const sp=findPH(doc,'body')||placeholder(doc,'body',idx('body')||1)
  let tx=child(sp,P,'txBody')
  if(!tx){
    tx=add(sp,P,'txBody')
    if(child(sp,P,'extLst'))sp.insertBefore(tx,child(sp,P,'extLst'))
    add(tx,A,'bodyPr');add(tx,A,'lstStyle')
  }
  for(const p of children(tx,A,'p'))if(first(p,NS,'entry'))p.remove()
  function paragraph(){
    const p=add(tx,A,'p'),pr=add(p,A,'pPr')
    add(pr,A,'buNone');marker(pr,'entry')
    return (s,bold=false,info)=>{
      const r=add(p,A,'r')
      const rp=add(r,A,'rPr',{lang:'ko-KR',sz:'1200',b:bold?'1':'0'})
      if(info){
        if(style==='outline')decorate(rp,ink(info,'light'),style)
        else appearance(rp,colour(info,'light'))
      }
      add(r,A,'t').textContent=s
    }
  }
  if(items.length){
    paragraph()('비춤 한자어 풀이  ·  괄호는 십색 단계입니다. 9번 ✦, 10번 ★, 11번 ★★, 12번 이상 ★★★',true)
    for(const item of items){
      const run=paragraph()
      run(item.word+' ['+item.origin+']'+(item.provisional?'  (추천)':'')+'   ',true)
      if(item.gloss)run(item.gloss+'   ')
      for(const [i,info] of item.sounds.entries()){
        run((i?' · ':'')+info.meaning+' ')
        run(info.ch,true,info)
        run('('+info.rank+')'+(globalThis.Bichum.star(info)?.symbol||''))
      }
    }
  }
  if(!child(tx,A,'p'))add(tx,A,'p')
  pkg.put(key,doc)
}
const pause=()=>new Promise(r=>setTimeout(r,0))
async function prepare(data,progress=()=>{}){
  const pkg=archive(data)
  const ids=children(child(pkg.pres,P,'sldIdLst'),P,'sldId')
  if(!ids.length)fail('슬라이드가 없는 자료예요.')
  if(ids.length>800)fail('슬라이드가 800장을 넘습니다. 자료를 나눠 주세요.')
  const slides=[],seen=new Set()
  let chars=0,words=0
  for(const [i,id] of ids.entries()){
    const rid=id.getAttributeNS(R,'id')
    const file=rid&&pkg.find(main,'slide',rid)
    if(!file||seen.has(file))malformed()
    seen.add(file)
    const page=pkg.read(file)
    const mode=surface(pkg,file)
    const lines=paragraphs(page).map(p=>{
      const {text,spans}=runs(p)
      const colors=[]
      for(const {start,e,value} of spans){
        const fill=child(child(e,A,'rPr'),A,'solidFill')
        const rgb=child(fill,A,'srgbClr')?.getAttribute('val')
        if(/^[0-9a-f]{6}$/i.test(rgb))colors.push({start,end:start+value.length,rgb})
      }
      chars+=text.length
      if(chars>500000||text.length>40000)fail('본문이 너무 깁니다. 자료를 나누어 열어 주세요.')
      return {text,colors,mode:mode(p),hits:[]}
    })
    slides.push({file,lines})
    pkg.cache.delete(file)
    if(i%6===0){await pause();progress('슬라이드를 읽고 있어요',i+1,ids.length)}
  }
  const texts=slides.map(s=>s.lines.map(l=>l.text).join('\n')),all=texts.join('\n')
  const deck=profile(all),{page,tokens}=globalThis.Bichum,whole=tokens(all.slice(0,60000))
  for(const [i,slide] of slides.entries()){
    const local=profile(texts[i]),lines=slide.lines.filter(line=>/[가-힣]/.test(line.text))
    // 한 장의 글을 함께 읽고, 발표 자료 전체의 이야기도 참고한다
    const found=page(lines.map(line=>({text:line.text,group:0,context:{article:true,lesson:true,school:true,levels:[profile(line.text),local,deck]}})),{lesson:true,around:[[whole,.4]]})
    lines.forEach((line,k)=>{
      line.hits=found[k].filter(h=>h.origin&&h.at.some((off,j)=>part(line.text[off],h.origin[j])))
      words+=line.hits.length
    })
    if(words>30000)fail('한자어가 3만 곳을 넘습니다. 자료를 나누어 열어 주세요.')
    if(i%3===0){await pause();progress('문장에 맞는 뜻을 찾고 있어요',i+1,ids.length)}
  }
  return {data,slides}
}
async function write(book,{mode='auto',style='outline'}={},progress=()=>{}){
  const pkg=archive(book.data)
  if(!['auto','dark','light'].includes(mode)||!['plain','outline','underline','number'].includes(style))malformed()
  for(const [index,s] of book.slides.entries()){
    const doc=pkg.read(s.file),ps=paragraphs(doc)
    if(ps.length!==s.lines.length)malformed()
    const items=descriptions(s)
    if(items.length||first(doc,NS,'grade')){
      ps.forEach((p,i)=>tintParagraph(p,s.lines[i],mode,style))
      pkg.put(s.file,doc)
    }
    notes(pkg,s.file,index+1,items,style)
    if(index%4===0){await pause();progress('슬라이드와 발표자 노트를 만들고 있어요',index+1,book.slides.length)}
  }
  await pause()
  progress('PPTX 복사본을 저장하고 있어요',book.slides.length,book.slides.length)
  return pkg.pack()
}
globalThis.BichumPptx={prepare,write,descriptions,ink}
})()
