import {inv,one,alias} from './rt.mjs'
const VAR={'敎':'教','絕':'絶','眞':'真','牀':'床','隷':'隸','箇':'個','强':'強','淸':'清','靑':'青','旣':'既','黃':'黄','衞':'衛','産':'産','硏':'研','尙':'尚','卽':'即','峯':'峰','裏':'裡','眾':'衆','畵':'畫','祕':'秘','鄰':'隣'}
const senses=w=>w.length===1?one[w]:inv[w]
const want=w=>{const s=senses(w);return s&&(w.length===1||Object.keys(s).length>1)}
const fitH=(w,h)=>{const s=senses(w);if(!s)return;if(s[h])return h;const v=[...h].map(c=>VAR[c]||c).join('');if(s[v])return v;const al=alias[w]?.[h]||alias[w]?.[v];if(al&&s[al])return al;return Object.keys(s).find(k=>k&&k.length===h.length&&[...k].every((c,i)=>c===h[i]||c==='·'||VAR[h[i]]===c||VAR[c]===h[i]))}
export function fitWant(d){
  const map=new Map()
  for(const [at,w,h0] of d.a){if(!want(w))continue;const h=fitH(w,h0),v=map.get(w),s=h===undefined?'?'+h0:h;if(v===undefined)map.set(w,s);else if(v!==s)map.set(w,null)}
  for(const [w,s] of map)if(s===null||s[0]==='?')map.delete(w)
  return map.size
}
