// Isolated world. No page reads until the user chooses a selection or colour mode.
;(() => {
  'use strict'
  if(globalThis.__bichumCollect)return
  const skip='script,style,noscript,template,code,pre,kbd,samp,svg,math,canvas,video,audio,object,embed,iframe,input,textarea,select,option,[role="textbox"],[role="searchbox"],[hidden],[inert],[aria-hidden="true"],[contenteditable]'
  const maxChars=80000,maxNodes=30000
  function profile(text){
    const terms=new Map()
    for(const t of text.slice(0,24000).match(/[가-힣]{2,}/gu)??[]){
      const k=t.slice(0,2)
      terms.set(k,Math.min(3,(terms.get(k)??0)+1))
    }
    return terms
  }
  // Reuse only the readable text already collected for colouring. Independent
  // articles, menus, recommendations, and editable content cannot vote together.
  function collect(){
    let chars=0,nodes=0,partial=false,text='',chunks=[]
    const blocks=[],groups=new Map()
    const frame=!!globalThis.__bichumFrame
    const school=frame||/(^|\.)i-scream\.co\.kr$/i.test(location.hostname)
    const lesson=frame||!!globalThis.__bichumBoard?.('status')?.board
    const article=document.querySelector('#mw-content-text .mw-parser-output')
    const wiki=!!article
    const omit='.mw-editsection,.navbox,.vertical-navbox,.infobox .navbar,.mw-references-wrap,.reflist,.reference,.mw-cite-backlink,.metadata,.catlinks,.toc,.mw-empty-elt,.noprint,.ambox,.hatnote,.sistersitebox,.mw-authority-control'
    const annotations=new Map()
    const isolated='article,[role="article"],[itemprop="articleBody"],aside,nav,footer,[role="navigation"],[role="complementary"],[role="menu"],[role="listitem"],li'
    const title=document.title.slice(0,220)
    const flush=()=>{
      if(!chunks.length)return
      if(/[가-힣]{2}/u.test(text)){
        const parent=chunks[0].node.parentElement
        const root=parent.closest(isolated)||document.body
        let group=groups.get(root)
        if(!group)groups.set(root,group={root,parts:[],headings:[],body:[]})
        const heading=parent.closest('h1,h2,h3,h4,h5,h6,[role="heading"]')
        const section=parent.closest('section,[role="region"]')
        if(heading)group.headings.push(text)
        const block={chunks,text,group,section,heading}
        group.parts.push(block)
        group.body.push(text)
        blocks.push(block)
      }
      text=''
      chunks=[]
    }
    function scan(node,depth) {
      if(partial)return
      if (++nodes>maxNodes || depth>160){partial=true;return}
      if(node.nodeType===Node.TEXT_NODE){
        if(!node.data)return
        if(chars+node.length>maxChars){
          const cut=node.data.slice(0,maxChars-chars).search(/\s+\S*$/u)
          if(cut>0){chunks.push({node,start:text.length});text+=node.data.slice(0,cut)}
          partial=true;return
        }
        chunks.push({node,start:text.length})
        text+=node.data
        chars+=node.length
        return
      }
      if(node.nodeType!==Node.ELEMENT_NODE)return
      if(wiki && node.matches(omit)){if(!node.matches('.reference'))flush();return}
      if (node.matches(skip)||node.isContentEditable||node.tagName==='BR'){flush();return}
      const style=getComputedStyle(node)
      if(style.display==='none'||style.visibility!=='visible'||style.opacity==='0'){flush();return}
      // Keep independent menu labels separate, but preserve prose such as
      // 수<em>상</em> and <a>수상</a>했어요 across inline nodes.
      const menu=node.matches('button,[role="tab"],[role="button"],[role="menuitem"]') ||
        (node.tagName==='A' && (node.previousElementSibling?.tagName==='A' || node.nextElementSibling?.tagName==='A'))
      const block=menu || (style.display!=='inline' && style.display!=='contents')
      if(block)flush()
      for(const child of node.childNodes){
        scan(child,depth+1)
        if(partial)break
      }
      if(block)flush()
    }
    const head=wiki && document.getElementById('firstHeading')
    if(head && !article.contains(head)){scan(head,0);flush()}
    scan(article||document.body,0)
    flush()

    const articleCount=[...groups.keys()].filter(el=>el.matches('article,[role="article"],[itemprop="articleBody"]')).length
    const titleOnly=profile(title)
    for(const group of groups.values()){
      const {root,parts,body,headings}=group
      const primary=root===document.body || root.matches('article,[role="article"],[itemprop="articleBody"]')
      const independent=!primary || articleCount>1
      const page=profile(body.join(' '))
      const lead=profile(headings.slice(0,2).join(' '))
      // Do not propagate a form across disambiguation lists, or if another form
      // occurs anywhere in the article. Local evidence still takes precedence.
      if(wiki && primary && !/동음이의/.test(title) && !article.querySelector('#disambigbox,.dmbox')){
        for(const row of body)for(const m of row.matchAll(/(?<![가-힣])([가-힣]{2,6})\s*[（(]\s*(?:한자\s*[:：]\s*)?([㐀-鿿豈-﫿]{2,6})\s*(?=[)）,，、;；])/gu)){
          const w=m[1],h=m[2].normalize('NFC')
          if(h.length===w.length)annotations.set(w,annotations.has(w)&&annotations.get(w)!==h?'':h)
        }
      }
      const sections=new Map(),nearest=new Map()
      for(const b of parts){
        if(b.section){
          if(!sections.has(b.section))sections.set(b.section,[])
          sections.get(b.section).push(b.text)
        }
      }
      for(const [k,arr] of sections)sections.set(k,profile(arr.join(' ')))
      for(let i=0;i<parts.length;i++){
        const b=parts[i]
        if(b.heading)nearest.set(b.section,profile(b.text))
        const prev=parts[i-1],next=parts[i+1]
        const same=other=>other && !other.heading && other.section===b.section
        const para=[same(prev)&&!b.heading?prev.text.slice(-240):'',b.text.slice(0,1000),same(next)?next.text.slice(0,240):''].join(' ')
        const link=b.chunks[0].node.parentElement.closest('a')
        const heading=!!b.heading || !!(link && b.text.length>=12 && !/[.?!]$/.test(b.text.trim()) && (link.closest('li')||link.nextElementSibling?.tagName==='A'||link.previousElementSibling?.tagName==='A'))
        const levels=[nearest.get(b.section),profile(para),sections.get(b.section)]
        if(!independent && !b.section && headings.length<=1)levels.push(titleOnly)
        if(headings.length<=1 && !heading)levels.push(lead,page)
        if(wiki && primary)levels.push(titleOnly,lead,page)
        b.context={school,lesson:lesson&&primary,encyclopedia:wiki,annotations:wiki&&primary?annotations:undefined,headline:heading,article:primary && !heading && b.text.trim().length>=10,levels:levels.filter(v=>v?.size)}
      }
    }
    return {blocks,chars,nodes,partial,school}
  }
  // Return compact term counts for only the selected passage, never page text.
  globalThis.__bichumSelection=()=>{
    const sel=getSelection()
    if(!sel?.rangeCount||sel.isCollapsed||document.designMode==='on')return
    const n=sel.getRangeAt(0).startContainer
    const b=collect().blocks.find(b=>b.chunks.some(c=>c.node===n))
    if(b)return {school:b.context.school,lesson:b.context.lesson,encyclopedia:b.context.encyclopedia,annotations:[...(b.context.annotations||[])].filter(([w])=>sel.toString().includes(w)).slice(0,30),headline:b.context.headline,article:b.context.article,levels:b.context.levels.map(m=>[...m].slice(0,128))}
  }
  globalThis.__bichumCollect=collect
})()
