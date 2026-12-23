import resolved from './data/meanings24.json?raw'
export const meanings:Record<string,Record<string,[string,string]>>=JSON.parse(resolved)
// A dash redirects an invalid or duplicate spelling to an existing reading.
// Retain the old key only in the change list, never as a prediction.
export function effectiveOrigins(word:string,origins:string[]){
  return origins.map(h=>meanings[word]?.[h]?.[0]??h).filter(h=>h!=='-')
}
// A versioned overlay on the recommendation layer. Input from the live feed
// controls all colour grades. Each supplement has exactly one validated origin.
import raw from './data/edition24.json?raw'
import type {terms as Inventory} from './index'
type Supplement=[origin:string,gloss:string,topic:string,senseCode:string,refs:number[],lookupOnly:boolean]
export const edition=JSON.parse(raw) as {
 add:Record<string,Supplement>
 fill:Record<string,Record<string,[string,string]>>
 repair:Record<string,[string,string,string]>
}
export function enrich(copy:typeof Inventory){
 for(const [w,roots] of Object.entries(edition.fill)){
   if(!copy[w])continue
   copy[w][1]=copy[w][1].map(([h,t,g])=>[h,t,g||roots[h]?.[0]||''])
 }
 for(const [w,[from,to,gloss]] of Object.entries(edition.repair)){
   const prev=copy[w]?.[1]
   if(prev?.length!==1||prev[0][0]!==from||prev[0][2])throw Error('Review changed sense '+w)
   copy[w][1]=[[to,prev[0][1],gloss]]
 }
 for(const [w,[h,g,t,,refs]] of Object.entries(edition.add)){
   if(copy[w])throw Error('Duplicate entry '+w)
   copy[w]=[refs,[[h,[t],g]],0]
 }
}

// Some of the target readings arrive with the trained model. Finalize
// after installModel so both lookup and sentence mode use the same rows.
export function finalizeReadings(copy:typeof Inventory){
 for(const [w,updates] of Object.entries(meanings)){
   const row=copy[w]
   if(!row)throw Error('Missing source '+w)
   row[1]=row[1].filter(([h])=>updates[h]?.[0]!=='-').map(([h,topics,gloss])=>{
     const change=updates[h]
     return change?[change[0],topics,change[1]]:[h,topics,gloss]
   })
   if(row[1].length===0)throw Error('Missing corrected reading '+w)
 }
}
