// Model scores only order candidates. They are not calibrated probabilities.
type Profile = [center:number, frequency:number, sources:number, direct:number, codes:number[]]
export type RankData = {
  vocab:string[], vectors:string, idf:number[], centers:string,
  profiles:Record<string,Record<string,Profile>>,
  trees:number[][][], bias:number, stats:Record<string,number>
}
function unpack(s:string) {
  const raw=atob(s),out=new Int8Array(raw.length)
  for(let i=0;i<out.length;i++)out[i]=raw.charCodeAt(i)
  return out
}
// Local particle/verb and compound patterns complement two-character features.
// Only change suggestion order, never add a meaning to the dictionary.
function phraseBoost(word:string,origin:string,left:string,right:string) {
  let sense=''
  if(word==='시장') {
    if(/(?:전통|재래|수산|도매|농산물|부동산|벼룩|주식|채권|금융|자유|해외|중고차)\s*$/u.test(left))sense='市場'
    else if(/(?:서울|부산|대구|인천|대전|수원|광주|울산|제주|세종|신임|신임된|역대|민선)\s*$/u.test(left)||/^님|^\s*(?:후보|선거|당선인)/u.test(right))sense='市長'
  }
  if(word==='사과') {
    if(/^(?:하|한|해|했|드리|드렸|드립니다|받|를?\s+(?:하|한|해|했|드리|드렸|요구|받아들|받았|거절))/u.test(right))sense='謝過'
    else if(/(?:빨간|새콤한|달콤한|싱싱한|잘 익은)\s*$/u.test(left)||/^(?:를|는|도)?\s*(?:깎|쪼개|먹|씻|한 알|한 개|한 상자)/u.test(right))sense='沙果'
  }
  return origin===sense?6:0
}

export function prepareRanker(model:RankData) {
  const vocab=new Map(model.vocab.map((k,i)=>[k,i]))
  const x=unpack(model.vectors), y=unpack(model.centers)
  const cache=new Map<number,Map<number,number>>()
  function related(k:number,j:number) {
    let a=0
    for(let i=0;i<96;i++) a+=x[96*k+i]*y[96*j+i]
    return a/36864
  }
  function features(word:string,left:string,right:string) {
    const entries=model.profiles[word]
    if(!entries)return []
    const after=right.replace(/^[가-힣]+/u,'')
    const words=[(left.match(/[가-힣]+/gu)??[]).reverse(),after.match(/[가-힣]+/gu)??[]]
    const tokens=new Map<number,number>()
    for(const side of words) for(const [dist,token] of side.slice(0,7).entries()){
      if(token.length<2 || token.startsWith(word)) continue
      const k=vocab.get(token.slice(0,2))
      if(k!==undefined) tokens.set(k,Math.min(tokens.get(k)??20,dist))
    }
    const rows=Object.entries(entries).map(([origin,[j,f,n,seen,codes]])=>{
      let cues=cache.get(j)
      if(!cues){
        cues=new Map(codes.map(v=>[v>>>8,v&255]))
        cache.set(j,cues)
      }
      const a=[Math.log1p(f),Math.log1p(n),Math.log1p(seen),Math.log1p(codes.length),0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
      let best=0,clue=''
      for(const [k,d] of tokens){
        const code=cues.get(k)??0, e=code>>>4,g=code&15
        const weight=model.idf[k]/(10*(1+.24*d))
        const r=related(k,j),s=related(k,j+1)
        a[4]+=r*weight; a[5]+=s*weight
        a[6]=Math.max(a[6],r);a[7]=Math.max(a[7],s)
        a[8]+=e*weight;a[9]+=g*weight
        a[10]=Math.max(a[10],e);a[11]=Math.max(a[11],g)
        a[12]+=+(e>0);a[13]+=+(g>0)
        if(!d){a[14]+=e;a[15]+=g;a[16]+=r;a[17]+=s}
        a[18]+=Math.max(r,s)*weight
        const importance=(e+g)*weight
        if(importance>best){clue=model.vocab[k];best=importance}
      }
      return {origin,a,clue}
    })
    return rows.map(row=>{
      const other=rows.filter(r=>r!==row)
      const delta=row.a.map((v,i)=>v-Math.max(...other.map(o=>o.a[i]),0))
      return {...row,values:[...row.a,...delta,tokens.size,rows.length]}
    })
  }
  function rank(word:string,left:string,right:string){
    return features(word,left,right).map(({origin,clue,values})=>{
      let score=model.bias
      for(const tree of model.trees){
        let node=tree[0]
        while(node[0]>=0)node=tree[values[node[0]]<=node[1]?node[2]:node[3]]
        score+=node[1]
      }
      // Very short inputs often have no usable context at all. Use the corpus prior.
      if(values[38]===0) score=values[0]+.55*values[2]+.12*values[1]
      // Senses are unevenly represented in dictionary examples. Temper that
      // prior when actual context is available. Preserve the raw margin for QA.
      const scale=values[38]===0 ? 0 : values[38]<3 ? .85 : 1.5
      const adjusted=score-scale*values[2]+phraseBoost(word,origin,left,right)
      return {origin,clue,score:adjusted,raw:score,exampleHits:values[12]}
    }).sort((a,b)=>b.score-a.score)
  }
  return {features,rank}
}
