// 비춤 방: 사전과 문맥 엔진을 한 번만 올려 두고 모든 화면의 물음에 답한다.
// 쪽을 넘길 때마다 사전을 다시 읽지 않으므로 바로 색이 나온다.
// 받은 글은 색을 정하는 동안만 메모리에 두고, 저장하거나 밖으로 보내지 않는다.
;(() => {
  'use strict'
  const {Bichum}=globalThis
  const idle=20*60*1000
  // 같은 수업에서 앞서 본 쪽들. 이어지는 글의 문맥으로만 쓰고, 끄면 지운다.
  const past=new Map()
  let rest
  function awake(){
    clearTimeout(rest)
    // 오래 쓰지 않으면 메모리를 돌려준다. 다음에 켜면 다시 올라온다.
    rest=setTimeout(()=>window.close(),idle)
  }
  const map=list=>new Map(list)
  function answer(m,tab){
    const maps=m.maps.map(map),notes=m.notes?map(m.notes):undefined
    const blocks=m.blocks.map(([text,group,levels,flags])=>({text,group,context:{
      levels:levels.map(i=>maps[i]),annotations:flags&16?notes:undefined,
      school:!!(flags&1),lesson:!!(flags&2),encyclopedia:!!(flags&4),headline:!!(flags&8),article:!!(flags&32)
    }}))
    const around=(m.around||[]).map(([text,w])=>[String(text).slice(0,4000),w])
    let trail
    if(m.lesson&&m.trail){
      trail=past.get(tab)
      if(!trail)past.set(tab,trail=[])
      const now=m.blocks.map(b=>b[0]).join('\n').slice(0,4000)
      for(const t of trail)if(t!==now)around.push([t,.3])
      if(now.length>20&&!trail.includes(now)){trail.push(now);if(trail.length>4)trail.shift()}
    }
    const hits=Bichum.page(blocks,{lesson:!!m.lesson,around})
    const words=(m.words||[]).map(w=>{const v=Bichum.word(w);return v?[v.origin,v.gloss]:null})
    return {
      hits:hits.map(list=>list.filter(h=>h.origin).map(h=>[h.word,h.at,h.origin,h.gloss||'',h.provisional?1:0,h.basis||'',h.clue||''])),
      words
    }
  }
  chrome.runtime.onMessage.addListener((m,sender,reply)=>{
    if(m?.to!=='bichum-room'||sender.id!==chrome.runtime.id||!sender.tab)return
    awake()
    if(m.forget){past.delete(sender.tab.id);reply({done:true});return}
    if(!Array.isArray(m.blocks)||!Array.isArray(m.maps))return
    try{reply(answer(m,sender.tab.id))}catch{reply({error:true})}
  })
  awake()
})()
