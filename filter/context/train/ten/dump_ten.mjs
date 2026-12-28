// 새로 모은 예문 → 특징. o: 우리말샘 예문, f: 한자가 함께 적힌 누리집 글, j·c: 일본어·중국어와 나란한 문장
//   lab2.i8 / lab2.tsv: 낱말, 뜻, 출처, 글 번호, 꼬리, 풀이 점수, 둘레 낱말 번호
import fs from 'node:fs';import readline from 'node:readline'
import {W,J,tok,V,Rows,tails,inv,one,verb1,alias,lesk,F} from '/home/claude/eval/work/rt.mjs'
import {strip} from '/home/claude/eval/work/strip.mjs'
const VAR={'敎':'教','絕':'絶','眞':'真','牀':'床','隷':'隸','箇':'個','强':'強','淸':'清','靑':'青','旣':'既','黃':'黄','衞':'衛','産':'産','硏':'研','尙':'尚','卽':'即','峯':'峰','裏':'裡','眾':'衆'}
const senses=w=>w.length===1?one[w]:inv[w]
const want=w=>{const s=senses(w);return s&&(w.length===1||Object.keys(s).length>1)}
const fitH=(w,h)=>{const s=senses(w);if(!s)return;if(s[h])return h;const v=[...h].map(c=>VAR[c]||c).join('');if(s[v])return v;const al=alias[w]?.[h]||alias[w]?.[v];if(al&&s[al])return al;return Object.keys(s).find(k=>k&&k.length===h.length&&[...k].every((c,i)=>c===h[i]||c==='·'||VAR[h[i]]===c||VAR[c]===h[i]))}
const name=process.argv[2]||'lab2',which=(process.argv[3]||'o,f,j,c').split(','),TEST=name==='hold'
const R=new Rows(name);const runs=/[가-힣]+/gu
const near=(x,T,a,b)=>{const [l,r]=V.sentence(x,a,b),word=x.slice(a,b),m=new Map();for(let i=0;i<T.id.length;i++){const t=T.id[i];if(!t||(T.a[i]<b&&T.b[i]>a)||x.slice(T.a[i],T.b[i])===word)continue;const q=T.a[i]>=l&&T.b[i]<=r?1:0;if(!m.has(t)||q>m.get(t))m.set(t,q)}
  const s=[],o=[];for(const [t,q] of m)(q?s:o).push(t);return s.join(' ')+'|'+o.slice(0,120).join(' ')}
const got={},cap={o:1e9,f:500,j:900,c:500}
const add=(w,h,src,g,tail,x,T,a,D)=>{V.features(x,T,a,a+w.length,tail,D,R.f);R.add([w,h,src,g,tail,lesk(w,x,T,a,a+w.length),near(x,T,a,a+w.length)])}
if(which.includes('o')){
  const rl=readline.createInterface({input:fs.createReadStream(W+'op.jsonl')}),HJ=/[\u3400-\u9fff\uf900-\ufaff]/
  let g=0
  for await(const l of rl){
    const e=JSON.parse(l);if(!e.ex.length)continue
    const w=e.w.replace(/[-^ㆍ]/g,''),raw=e.o.map(o=>o[0]).join('').normalize('NFKC').replace(/[\s▽]/g,''),isH=HJ.test(raw)
    const cand=[[w,isH?raw.split(/[\/,]/)[0]:'']],m=/(하다|되다|시키다|스럽다|롭다)$/.exec(w);if(m&&isH)cand.push([w.slice(0,m.index),raw.split(/[\/,]/)[0].slice(0,m.index)])
    for(const [b,h0] of cand){
      if(b.length<2||!want(b))continue
      const h=h0===''?(senses(b)['']?'':undefined):fitH(b,[...h0].map(c=>HJ.test(c)?c:'·').join(''));if(h===undefined)continue
      g++
      const D=V.docVector([[tok((e.d+' '+e.ex.slice(0,6).join('\n')).replace(/<[^>]+>|[{}]/g,'')),1]])
      for(const x0 of e.ex){
        const p=x0.indexOf('{');if(p<0)continue
        const x=x0.replace(/[{}]|<[^>]+>/g,'');if(!x.startsWith(b,p))continue
        const s=/^[가-힣]+/.exec(x.slice(p))[0],tail=s.slice(b.length);if(tail&&!tails.has(tail))continue
        const T=tok(x);add(b,h,'o',g,tail,x,T,p,V.docVector([[T,1]]));add(b,h,'o2',g,tail,x,T,p,D)
      }
      break
    }
  }
  console.log('우리말샘',R.n)
}
if(which.includes('f'))for(const f of TEST?['ann_fw2']:['ann_fw4','ann_fw3']){
  const rl=readline.createInterface({input:fs.createReadStream('/home/claude/eval/big/'+f+'.jsonl',{highWaterMark:1<<22})});let nd=0
  for await(const l of rl){
    if(!l)continue;const d=JSON.parse(l);nd++
    const map=new Map();for(const [,w,h0] of d.a){if(!want(w))continue;const h=fitH(w,h0),v=map.get(w),s=h===undefined?'?':h;if(v===undefined)map.set(w,s);else if(v!==s)map.set(w,null)}
    for(const [w,s] of map)if(s===null||s==='?'||(got['f'+w+s]||0)>=cap.f*(TEST?.2:1))map.delete(w);if(!map.size)continue
    const p0=Math.max(0,d.a[0][0]-2000),{text:x,at}=strip(d.x.slice(p0,p0+6000)),T=tok(x),D=V.docVector([[T,1]]),seen={},ann=new Set(d.a.map(v=>at(v[0]-p0)))
    runs.lastIndex=0;let m
    while((m=runs.exec(x))){
      const s=m[0]
      for(let k=Math.min(s.length,8);k>0;k--){
        const w=s.slice(0,k);if(!map.has(w))continue
        const tail=s.slice(k);if(tail&&!tails.has(tail))continue
        if((k===1||TEST)&&!ann.has(m.index))continue
        const n=seen[w]=(seen[w]||0)+1;if(n>3&&!ann.has(m.index))break
        const h=map.get(w);got['f'+w+h]=(got['f'+w+h]||0)+1
        add(w,h,'f',f.slice(-1)+nd,tail,x,T,m.index,D)
        {const [l,r]=V.sentence(x,m.index,m.index+k),st=x.slice(l,r),T2=tok(st);if(T2.a.length>3)add(w,h,'v',f.slice(-1)+nd,tail,st,T2,m.index-l,V.docVector([[T2,1]]))}
        break
      }
    }
  }
  console.log(f,R.n)
}
for(const [c,f] of [['j','ja'],['c','zh']])if(which.includes(c)){
  // 순서를 섞어 고르게 뽑는다
  const L=fs.readFileSync('/home/claude/eval/par/'+(TEST?'hold_':'lab_')+f+'.jsonl','utf8').split('\n').filter(Boolean);let r=5;const rn=()=>(r=(r*1103515245+12345)&0x7fffffff)/0x7fffffff
  for(let i=L.length-1;i>0;i--){const j=Math.floor(rn()*(i+1));[L[i],L[j]]=[L[j],L[i]]}
  let g=0;for(const l of L){const [w,h,p,t,s]=JSON.parse(l);if(w.length<2||!senses(w)?.[h])continue;const k=c+w+'|'+h;if((got[k]||0)>=cap[c]*(TEST?.1:1))continue;got[k]=(got[k]||0)+1;const T=tok(s);add(w,h,c,g++,t,s,T,p,V.docVector([[T,1]]))}
  console.log(f,R.n)
}
R.end()
