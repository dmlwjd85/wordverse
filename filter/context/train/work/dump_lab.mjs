// 뜻이 확인된 예문 → 특징
import fs from 'node:fs';import readline from 'node:readline'
import {W,J,tok,V,Rows,tails,inv,one,verb1,alias,VB,lesk,nearDoc} from './rt.mjs'
import {loadBichum} from './lib_engine.mjs'
const B=loadBichum()
let eKey='',eHits=[]
// 지금 엔진의 답 (같은 문장, 글 전체를 문맥으로)
function eng(x,l,r,a,word,prof){
  if(word.length<2)return ''
  const st=x.slice(l,r),k=l+':'+st;if(k!==eKey){eKey=k;eHits=B.analyze(st,false,{levels:prof?[B.profile(st),prof]:[B.profile(st)],article:true,lesson:true,school:true})}
  const h=eHits.find(h=>h.start===a-l&&h.word===word);return h?(h.origin||'')+'|'+(h.basis||'')+(h.provisional?'~':''):'-'
}
const VAR={'敎':'教','絕':'絶','眞':'真','牀':'床','隷':'隸','箇':'個','强':'強','淸':'清','靑':'青','旣':'既','黃':'黄','衞':'衛','産':'産','硏':'研','尙':'尚','卽':'即','峯':'峰','裏':'裡','眾':'衆','畵':'畫','祕':'秘','鄰':'隣'}
const R=new Rows('lab')
const senses=w=>w.length===1?one[w]:inv[w]
const want=w=>{const s=senses(w);return s&&(w.length===1||Object.keys(s).length>1)}
const fitH=(w,h)=>{const s=senses(w);if(!s)return;if(s[h])return h;const v=[...h].map(c=>VAR[c]||c).join('');if(s[v])return v;const al=alias[w]?.[h]||alias[w]?.[v];if(al&&s[al])return al;return Object.keys(s).find(k=>k&&k.length===h.length&&[...k].every((c,i)=>c===h[i]||c==='·'||VAR[h[i]]===c||VAR[c]===h[i]))}
const runs=/[가-힣]+/gu,Hh=/[\u3400-\u9fff\uf900-\ufaff]/,SUF=/(하다|되다|시키다|스럽다|롭다)$/
// 여러 글의 벡터를 조금 모아 둔다 (딴 이야기가 섞인 글을 흉내 낸다)
const pool=[];let rot=7
{const fd=fs.readFileSync(W+'docs_misc.jsonl','utf8').split('\n');for(let i=300;i<fd.length&&pool.length<900;i+=151){const d=JSON.parse(fd[i]||'{"x":""}');if(d.x.length>200)pool.push(V.docVector([[tok(d.x.slice(0,3000)),1]]))}}
let gloss='',tp=0
const jo=(w,a,b)=>(w.charCodeAt(w.length-1)-0xac00)%28?a:b
const PLAIN=[w=>[w+jo(w,'을','를')+' 알아봅시다.',jo(w,'을','를')],w=>[w+jo(w,'은','는')+' 무엇일까요?',jo(w,'은','는')],w=>[w,''],w=>[w+'에 대해 이야기해 봅시다.','에'],w=>[w+'의 뜻을 써 보세요.','의'],w=>[w+jo(w,'이','가')+' 무엇인지 말해 봅시다.',jo(w,'이','가')],w=>[w+jo(w,'과','와')+' 관계있는 것을 찾아보세요.',jo(w,'과','와')],w=>['다음 '+w+jo(w,'을','를')+' 살펴보세요.',jo(w,'을','를')]]
const DER={하다:[w=>[w+'한 것을 찾아봅시다.','한'],w=>[w+'하다','하다'],w=>[w+'해요.','해요'],w=>[w+'하게 되었어요.','하게'],w=>['우리는 '+w+'했다.','했다'],w=>[w+'하는 까닭을 알아봅시다.','하는']],되다:[w=>[w+'된 것을 찾아봅시다.','된'],w=>[w+'되다','되다'],w=>[w+'되었어요.','되었어요'],w=>[w+'되는 까닭을 알아봅시다.','되는'],w=>[w+'됩니다.','됩니다']]}
const plainT=new Map()
function plain(key,sense,src,g,word,D,der){
  const P=DER[der]||PLAIN,[x,tail]=P[tp++%P.length](word),k=x
  let T=plainT.get(k);if(!T){T=tok(x);if(plainT.size>4000)plainT.clear();plainT.set(k,T)}
  const a=x.indexOf(word);V.features(x,T,a,a+word.length,tail,D,R.f);R.add([key,sense,src,g,tail,''])
}
function dict(src,examples,sense,key,word,verb,der){
  const same=V.docVector([[tok(gloss+'\n'+examples.slice(0,14).join('\n')),1]])
  if(!verb&&same){const ex=examples.filter(Boolean),n=ex.length,sets=[[gloss],[gloss,...ex.slice(0,12)],[gloss,...ex.filter((_,i)=>i%2)].slice(0,8)];for(let q=0;q<Math.min(n,8);q++)sets.push([ex[q]]);for(let q=0;q+2<Math.min(n,9);q+=3)sets.push(ex.slice(q,q+3));for(const v of sets){const t=v.filter(Boolean).join('\n');if(t)plain(key,sense,src+'4',-1,word,V.docVector([[tok(t),1]]),der)}}
  for(const x of examples){
    if(!x)continue
    let m;runs.lastIndex=0
    while((m=runs.exec(x))){
      const s=m[0];if(!s.startsWith(word))continue
      const tail=s.slice(word.length)
      if(verb?!VB.test(tail):(tail&&!tails.has(tail)))continue
      const T=tok(x),D=V.docVector([[T,1]]),a=m.index,b=a+word.length
      V.features(x,T,a,b,tail,D,R.f);R.add([key,sense,src,-1,tail,lesk(key,x,T,a,b),verb?'':eng(x,0,x.length,a,word)])
      // 같은 뜻을 다룬 글 속에 있을 때, 다른 이야기가 섞인 글 속에 있을 때
      if(same){V.features(x,T,a,b,tail,same,R.f);R.add([key,sense,src+'2',-1,tail,lesk(key,x,T,a,b)])}
      if(pool.length>50){const q=pool[(rot=rot*31+17&0xffff)%pool.length],M=new Float32Array(64),D1=V.without(D,T,a,b);for(let i=0;i<M.length;i++)M[i]=D1[i]*.9+q[i]*.7;V.features(x,T,a,b,tail,V.norm(M),R.f);R.add([key,sense,src+'3',-1,tail,lesk(key,x,T,a,b)])}
      break
    }
  }
}
function entry(w,o,exs,src){
  if(!w||!/^[가-힣]+$/.test(w))return
  const isH=Hh.test(o||'')
  const alts=isH?(o.normalize('NFKC').replace(/<[^>]+>/g,'').replace(/[\s▽]/g,'').split(/[\/,]/)):['']
  const pick=(word,list)=>{for(const a of list){const f=a===''?(senses(word)?.['']?'':undefined):fitH(word,[...a].map(c=>Hh.test(c)?c:'·').join(''));if(f!==undefined)return f}}
  if(want(w)){const f=pick(w,alts);if(f!==undefined)dict(src,exs,f,w,w,false)}
  const m=SUF.exec(w)
  if(m&&isH){
    const b=w.slice(0,m.index)
    if(b.length>1&&want(b)){const f=pick(b,alts.map(a=>a.slice(0,b.length)));if(f!==undefined)dict(src,exs,f,b,b,false,m[1])}
    if(b.length===1&&verb1[b]&&Object.keys(verb1[b]).length>1&&m[1]!=='스럽다'&&m[1]!=='롭다'){const f=alts.map(a=>a[0]).find(h=>verb1[b][h]||verb1[b][VAR[h]]);if(f)dict(src,exs,verb1[b][f]?f:VAR[f],b+'~',b,true)}
  }
}
for(const l of fs.readFileSync(W+'kr.jsonl','utf8').split('\n')){if(!l)continue;const e=JSON.parse(l);if(e.u==='단어'){gloss=e.s.map(s=>s.d).join(' ');entry(e.w,e.h,e.s.flatMap(s=>s.ex.flatMap(x=>x[1].split(' / '))),'k')}}
{const rl=readline.createInterface({input:fs.createReadStream(W+'st.jsonl')})
for await(const l of rl){const e=JSON.parse(l);const ex=e.s.flatMap(s=>s.ex.filter(x=>!x[1]).map(x=>x[0].replace(/<[^>]+>/g,'')));gloss=e.s.map(s=>s.d).join(' ');if(ex.length)entry(e.w.replace(/[-^ㆍ]/g,''),e.o.some(o=>o[1]==='한자')?e.o.map(o=>o[0]).join(''):'',ex,'s')}}
for(const l of fs.readFileSync(W+'school_ex.txt','utf8').split('\n')){
  if(!l||l[0]==='#')continue
  const [w,h,ex]=l.split('|'),xs=ex.split(' / '),v=w.endsWith('~'),word=v?w[0]:w
  if(h==='✗'){if(senses(word)||word.length>1)dict('h',xs,'✗',w,word,v);continue}
  if(!(v?verb1[word]:senses(word))||(h&&!(v?verb1[word]:senses(word))[h])||(!h&&!v&&!senses(word)['']))continue
  gloss='';dict('h',xs,h,w,word,v)
}
// 풀이를 예문처럼: 예문이 없는 뜻도 저울질할 수 있게
{const pairs=J('pairs.json'),hun={};for(const s in pairs)for(const [h,m] of pairs[s])hun[s+h]=m
 const add=(k,word,h,g)=>{const t=g+' '+[...word].map((s,i)=>h[i]&&hun[s+h[i]]?hun[s+h[i]]+'다':'').join(' ');const T=tok(t);if(!T.a.length)return;const D=V.docVector([[T,1]]);R.f.fill(0);for(let i=0;i<D.length;i++)R.f[i]=2.4*D[i];nearDoc(D);R.add([k,h,'g',-1,'','',''])}
 for(const w in inv)if(Object.keys(inv[w]).length>1)for(const h in inv[w])add(w,w,h,inv[w][h][0])
 for(const w in one)for(const h in one[w])add(w,w,h,one[w][h][0])
 for(const w in verb1)if(Object.keys(verb1[w]).length>1)for(const h in verb1[w])add(w+'~',w,h,verb1[w][h][0])}
console.log('사전',R.n)
import {strip} from './strip.mjs'
let nd=0
{const rl=readline.createInterface({input:fs.createReadStream(W+'docs_wiki.jsonl',{highWaterMark:1<<22})})
for await(const l of rl){
  const d=JSON.parse(l);if(!d.a.length||/동음이의/.test(d.t))continue
  const map=new Map()
  for(const [at,w,h0] of d.a){if(!want(w))continue;const h=fitH(w,h0),v=map.get(w),s=h===undefined?'?'+h0:h;if(v===undefined)map.set(w,s);else if(v!==s)map.set(w,null)}
  for(const [w,s] of map)if(s===null||s[0]==='?')map.delete(w)
  if(!map.size)continue
  const {text,at}=strip(d.x),off=d.t.length+1
  const x=d.t+'\n'+text,T=tok(x),D=V.docVector([[T,1]]),seen={},ann=new Set(d.a.map(v=>at(v[0])+off))
  let prof
  runs.lastIndex=0;let m
  while((m=runs.exec(x))){
    const s=m[0]
    for(let k=Math.min(s.length,8);k>0;k--){
      const w=s.slice(0,k);if(!map.has(w))continue
      const tail=s.slice(k);if(tail&&!tails.has(tail))continue
      if(k===1&&!ann.has(m.index))continue
      const n=seen[w]=(seen[w]||0)+1;if(n>5&&!ann.has(m.index))break
      V.features(x,T,m.index,m.index+k,tail,D,R.f);{const [l,r]=V.sentence(x,m.index,m.index+k);R.add([w,map.get(w),'w',nd,tail,lesk(w,x,T,m.index,m.index+k),eng(x,l,r,m.index,w,prof??=B.profile(x))])}
      // 한 문장만 보일 때
      {const [l,r]=V.sentence(x,m.index,m.index+k),st=x.slice(l,r),T2=tok(st);V.features(st,T2,m.index-l,m.index-l+k,tail,V.docVector([[T2,1]]),R.f);R.add([w,map.get(w),'v',nd,tail,lesk(w,st,T2,m.index-l,m.index-l+k)])}
      if(n===1&&k>1){plain(w,map.get(w),'w4',nd,w,D);const [l,r]=V.sentence(x,m.index,m.index+k);plain(w,map.get(w),'w5',nd,w,V.docVector([[tok(x.slice(l,r)),1]]))}
      break
    }
  }
  nd++
}}
R.end();console.log('위키까지',R.n,nd)
