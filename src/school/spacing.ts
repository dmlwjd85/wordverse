// Repair only known lesson boundaries or a complete fragmented term.
// Keep newlines and punctuation as sentence boundaries. Offsets are UTF-16.
import type {Hit} from './index'
const fragments=['인구밀도','인구분포','자연환경','기후변화','이산화탄소','면적','인구수','인구','밀도','평야','유리','주식','수상','교과서','세계','지역','개인정보','환경','기후','정보보호']
const joined=fragments.map(w=>w.split('').join('[ \\t]*')).join('|')
const repair=new RegExp('(?<![가-힣])(?:'+joined+')(?=(?:에서|으로|에는|으로는|이|가|을|를|의|에|와|과|은|는|로|도|란|한|하게|된)?(?:[^가-힣]|$))','gu')
export function reflow(text:string){
 // One original index per retained code unit. A synthetic space has no source.
 let line='',indexes:number[]=[]
 for(let i=0;i<text.length;i++){
   if(/[\u200B\u2060\uFEFF\u00AD]/u.test(text[i])&&/[가-힣]/u.test(text[i-1])&&/[가-힣]/u.test(text[i+1]))continue
   line+=/[\u00A0\u2009\u202f\u3000]/u.test(text[i])?' ':text[i]
   indexes.push(i)
 }
 if(/[가-힣][ \t]+[가-힣]/u.test(line)){
   const drop=new Set<number>()
   for(const m of line.matchAll(repair)){
     if(!/[ \t]/u.test(m[0]))continue
     const pieces=m[0].split(/[ \t]+/u)
     // Standalone full constituent nouns remain for the normal longest-match pass.
     if(pieces.every(p=>p.length>=2)||/^(?:수 상|주 식|지 역|세 계)$/u.test(m[0]))continue
     for(let i=0;i<m[0].length;i++)if(/[ \t]/u.test(m[0][i]))drop.add(m.index+i)
   }
   if(drop.size){
     indexes=indexes.filter((_,i)=>!drop.has(i))
     line=line.split('').filter((_,i)=>!drop.has(i)).join('')
   }
 }
 if(line.includes('유리한')||line.includes('인구밀도')||line.includes('세계여러나라')){
   const spaced=line.replace(/((?:자연환경|환경|조건|기후|지형|입지|교통|위치|쪽|편|지역)(?:이|가|은|는|에|에서|보다))(?=유리한)/gu,'$1 ')
     .replace(/유리한(?=지역|환경|조건|상황|위치|곳|기후|지형|전략|방법|입장|경우|선택|방향|쪽|분야)/gu,'유리한 ')
     .replace(/인구밀도(가|는|를)(?=높은|낮은|높다|낮다|계산|비교|조사|알아)/gu,'인구밀도$1 ')
     .replace(/(높은|낮은)(?=지역|나라|곳)/gu,'$1 ')
     .replace(/세계여러나라의(?=인구|기후|환경|문화|역사)/gu,'세계 여러 나라의 ')
   if(spaced!==line){
     const positions:number[]=[]
     for(let i=0,j=0;i<spaced.length;i++)positions.push(spaced[i]===line[j]?indexes[j++]:-1)
     line=spaced
     indexes=positions
   }
 }
 return {line,restore(hit:Hit){
   hit.at=hit.at.map(i=>indexes[i])
   hit.start=hit.at[0]
   hit.end=hit.at[hit.at.length-1]+1
   if(hit.prev!==undefined)hit.prev=indexes[hit.prev-1]+1
   if(hit.next!==undefined)hit.next=indexes[hit.next]
   return hit
 }}
}
