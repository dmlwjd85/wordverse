// 학습용 스크립트가 함께 쓰는 준비물
import fs from 'node:fs'
import {tokenizer,vectors,F,DIM} from '/home/claude/ctx/context.js'
export const W='/home/claude/eval/w10/',J=f=>JSON.parse(fs.readFileSync(W+f,'utf8'))
const em=J('emb.json'),surf=new Map(),verb=new Set()
for(const [s,i,v] of em.surf){surf.set(s,v?-i||0:i);if(v&&i)verb.add(i)}
export const stems=em.stems
export const tails=new Set(J('tails.json').slice(0,3010).map(t=>t[0]))
const Q=new Int8Array(fs.readFileSync(W+'emb.i8').buffer),SQ=fs.readFileSync(W+'sif.u8')
const n=SQ.length,E=new Float32Array((n+1)*DIM),sif=new Float32Array(n+1)
for(let i=0;i<n;i++){let s=0;for(let k=0;k<DIM;k++)s+=Q[i*DIM+k]**2;s=1/Math.sqrt(s);for(let k=0;k<DIM;k++)E[(i+1)*DIM+k]=Q[i*DIM+k]*s;sif[i+1]=(SQ[i]/255)**2}
export const tok=tokenizer({surf,verb:new Set(),tails}),V=vectors({E,sif})
export {F,DIM}
export const inv=J('inv.json'),one=J('one_inv.json'),verb1=J('verb1.json'),alias=J('alias.json')
export const VB=/^(하|해|했|한|할|합|함|되|된|될|됐|돼|됨|됩|시키|시켜|시켰|시킨|시킬|시킵)/
// 둘레 낱말: 같은 문장의 낱말 | 글 전체에서 뜻이 뚜렷한 낱말 150개 (글 번호)
export const TOP=150
export function topOf(D){if(!D||!D.tf)return '';if(D.top)return D.top;const ids=[...D.tf.keys()].filter(i=>i).sort((a,b)=>sif[b]-sif[a]||a-b).slice(0,TOP);return D.top=ids.join(' ')}
let last=null
{const f0=V.features
V.features=(x,T,a,b,tail,D,out)=>{
  const [l,r]=V.sentence(x,a,b),word=x.slice(a,b),s=new Set()
  for(let i=0;i<T.id.length;i++){const t=T.id[i];if(!t||T.a[i]<l||T.b[i]>r||(T.a[i]<b&&T.b[i]>a)||x.slice(T.a[i],T.b[i])===word)continue;s.add(t)}
  last={s,D};return f0(x,T,a,b,tail,D,out)
}}
export const nearDoc=D=>{last={s:new Set(),D}}
export class Rows{
  near(){const n=last;last=null;if(!n)return '|';let d='';if(n.D?.tf&&n.D.tf.size>n.s.size+1){d=this.ix.get(n.D);if(d===undefined){d=this.dn++;this.ix.set(n.D,d);this.d.write(topOf(n.D)+'\n')}}return [...n.s].join(' ')+'|'+d}
  constructor(name){this.ix=new WeakMap();this.dn=0;this.d=fs.createWriteStream(W+name+'.docs',{highWaterMark:1<<22});this.x=fs.openSync(W+name+'.i8','w');this.m=fs.createWriteStream(W+name+'.tsv',{highWaterMark:1<<22});this.buf=new Int8Array(F*4096);this.n=0;this.k=0;this.f=new Float32Array(F)}
  add(meta){const o=this.k*F;for(let i=0;i<F;i++)this.buf[o+i]=Math.max(-127,Math.min(127,Math.round(this.f[i]*42)));this.k++;this.n++;if(this.k===4096)this.flush();this.m.write(meta.join('\t')+'\t'+this.near()+'\n')}
  flush(){fs.writeSync(this.x,Buffer.from(this.buf.buffer,0,this.k*F));this.k=0}
  end(){this.flush();fs.closeSync(this.x);this.m.end();this.d.end()}
}

// 뜻풀이·훈에 나온 말이 글에 있는지: 뜻마다 점수
let KEYS
export function lesk(key,x,T,a,b){
  KEYS??=J('keys.json');const ks=KEYS[key];if(!ks)return ''
  const word=x.slice(a,b),[l,r]=V.sentence(x,a,b),near=new Map()
  for(let i=0;i<T.id.length;i++){const t=T.id[i];if(!t||(T.a[i]<b&&T.b[i]>a)||x.slice(T.a[i],T.b[i])===word)continue;const w=T.a[i]>=l&&T.b[i]<=r?1:.3;if((near.get(t)||0)<w)near.set(t,w)}
  const out=[]
  for(const h in ks){let s=0;for(const [i,v] of ks[h]){const w=near.get(i);if(w)s+=w*v*sif[i]}if(s)out.push(h+':'+s.toFixed(2))}
  return out.join(',')
}
export {sif}
