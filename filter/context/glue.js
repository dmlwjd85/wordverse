// 비춤 문맥 엔진 · 사전 엔진과 잇기
// Bichum.analyze / choicesFor 를 같은 모양 그대로 두고, 속을 글 전체의 문맥으로 바꾼다.
// Bichum.page 는 화면 하나의 글을 한꺼번에 읽는다.
import {createReader} from './reader.js'

export function connect(B,data){
  const analyze=B.analyze,choices=B.choicesFor
  const plain={levels:[],article:true,lesson:true,school:true}
  const rows=w=>{try{return choices(w).map(v=>[v.origin,v.topics,v.gloss])}catch{return undefined}}
  const lookup=w=>{
    const h=analyze(w,false,plain).find(h=>h.start===0&&h.word===w)
    return h?.origin?{origin:h.origin,gloss:h.gloss}:null
  }
  const R=createReader(data,{part:B.part,senses:rows,lookup})
  // 뜻 고르는 창: 새로 배운 뜻도 보여 준다
  B.choicesFor=w=>{
    let list
    try{list=choices(w)}catch{list=[]}
    const extra=(R.extraOf(w)||[]).filter(([h])=>h&&!list.some(v=>v.origin===h)).map(([origin,gloss])=>({origin,topics:[],gloss}))
    return extra.length?[...list,...extra]:list
  }
  const old=(text,direct,context)=>analyze(text,direct,context)
  /** 한 덩어리만 볼 때 */
  B.analyze=(text,direct=false,context)=>{
    const hits=old(text,direct,context)
    // 낱말 하나만 적어 넣으면 문맥이 없다. 후보를 그대로 보여 준다.
    if(direct&&/^\s*[가-힣]{1,8}\s*$/.test(text)){
      for(const h of hits){
        const o=R.usual(h.word),row=o&&o!==h.origin&&B.choicesFor(h.word).find(v=>v.origin===o)
        if(row)Object.assign(h,{origin:o,gloss:row.gloss,provisional:true,basis:'가장 흔한 뜻'})
      }
      return hits
    }
    const view=R.view([[text,1],...(context?.around||[])],!!(context?.lesson||context?.school))
    view.told=R.told(text)
    let out=R.read(text,hits,view)
    if(R.doubt){view.agree=R.agree([out]);out=R.read(text,hits,view)}
    return out
  }
  /**
   * 화면 하나의 글을 함께 읽는다.
   * blocks: [{text, context, group}] — 같은 group 끼리 서로의 문맥이 된다.
   * around: [[글, 무게], …] — 제목, 앞서 본 쪽처럼 화면에 없지만 이어지는 글
   */
  B.page=(blocks,{lesson=false,around=[]}={})=>{
    const groups=new Map()
    for(const b of blocks){
      let g=groups.get(b.group);if(!g)groups.set(b.group,g={text:[],items:[]})
      g.text.push(b.text);g.items.push(b)
    }
    const result=new Map(),side=around.filter(([t])=>t).map(([t,w])=>[typeof t==='string'?R.tokens(t):t,w])
    for(const g of groups.values())g.tokens=R.tokens(g.text.join('\n'))
    const main=[...groups.values()].reduce((a,b)=>b.tokens.id.length>a.tokens.id.length?b:a,{tokens:{id:[]}})
    for(const g of groups.values()){
      // 차림표나 짧은 상자처럼 글이 적으면 그 화면의 본문도 조금 참고한다
      const small=g!==main&&g.tokens.id.length<40
      const view=R.view([[g.tokens,1],...(small?[[main.tokens,.3]]:[]),...side],lesson)
      view.told=R.told(g.text.join('\n'))
      const olds=g.items.map(b=>old(b.text,false,b.context)),again=[]
      const first=g.items.map((b,i)=>{const h=R.read(b.text,olds[i],view);if(R.doubt)again.push(i);return h})
      if(again.length&&(g.items.length>1||again.length)){
        view.agree=R.agree(first)
        for(const i of again)first[i]=R.read(g.items[i].text,olds[i],view)
      }
      g.items.forEach((b,i)=>result.set(b,first[i]))
    }
    return blocks.map(b=>result.get(b))
  }
  /** 여러 번 쓸 긴 글은 한 번만 나눈다 (page 의 around 에 그대로 넣는다) */
  B.tokens=R.tokens
  B.word=w=>R.known(w)||lookup(w)
  return R
}
