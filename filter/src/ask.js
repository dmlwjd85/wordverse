// 화면 안에서 비춤 방에 묻는다. 사전은 여기에 올리지 않는다.
;(() => {
  'use strict'
  if(globalThis.__bichumAsk)return
  const send=m=>{try{return chrome.runtime.sendMessage(m).catch(()=>{})}catch{return Promise.resolve()}}
  const limit=(task,ms)=>Promise.race([task,new Promise(done=>setTimeout(done,ms))])
  let ready
  function pack(blocks){
    const maps=[],index=new Map(),groups=new Map()
    let notes
    const rows=blocks.map(b=>{
      const c=b.context||{}
      const levels=(c.levels||[]).map(v=>{
        let i=index.get(v)
        if(i===undefined){index.set(v,i=maps.length);maps.push([...v])}
        return i
      })
      let g=groups.get(b.group);if(g===undefined)groups.set(b.group,g=groups.size)
      if(c.annotations)notes??=[...c.annotations]
      return [b.text,g,levels,(c.school?1:0)|(c.lesson?2:0)|(c.encyclopedia?4:0)|(c.headline?8:0)|(c.annotations?16:0)|(c.article?32:0)]
    })
    return {blocks:rows,maps,notes}
  }
  // 방이 없거나 응답이 없으면 사전을 이 화면에 직접 올린다.
  async function local(blocks,options){
    if(!globalThis.Bichum.page){
      const done=await limit(send({to:'bichum-frame-local'}),15000)
      if(!done?.loaded||!globalThis.Bichum.page)return
    }
    const hits=globalThis.Bichum.page(blocks,{lesson:!!options.lesson,around:options.around||[]})
    return {hits:hits.map(l=>l.filter(h=>h.origin)),words:(options.words||[]).map(w=>globalThis.Bichum.word(w)||null)}
  }
  /** 덩어리마다 찾은 낱말. 답을 얻지 못하면 undefined */
  globalThis.__bichumAsk=async(blocks,options={})=>{
    if(!blocks.length)return {hits:[],words:[]}
    if(globalThis.Bichum.page)return local(blocks,options)
    const m={to:'bichum-room',lesson:!!options.lesson,trail:!!options.trail,around:options.around,words:options.words,...pack(blocks)}
    for(let n=0;n<2;n++){
      ready??=limit(send({to:'bichum-wake'}),12000)
      if(!(await ready)?.ready){ready=undefined;break}
      const r=await limit(send(m),12000)
      if(r?.hits)return {
        hits:r.hits.map(list=>list.map(([word,at,origin,gloss,guess,basis,clue])=>({word,at,start:at[0],end:at.at(-1)+1,origin,gloss,provisional:!!guess,basis,clue}))),
        words:r.words.map(v=>v&&{origin:v[0],gloss:v[1]})
      }
      ready=undefined
    }
    return local(blocks,options)
  }
  globalThis.__bichumForget=()=>{send({to:'bichum-room',forget:true})}
})()
