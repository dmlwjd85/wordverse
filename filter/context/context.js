// 비춤 문맥 엔진: 글 전체의 낱말로 한자어의 뜻을 고른다.
// 학습과 실행이 이 파일의 같은 계산을 쓴다. 글은 기기 밖으로 나가지 않고 저장하지 않는다.
export const DIM=64
const HAN=/[가-힣]+/gu
export const TAILS=['','을','의','를','에','이','는','가','은','에서','으로','로','과','와','도','만','까지','부터','보다','처럼','에게','에는','에서는','에도','마다','이나','나','이며','이고','이다','입니다','인','이라고','라고','이라는','라는','밖에','들','들이','들은','들을','이에요','예요','이야','야','번째','씩','쯤','끼리','적','적인','적으로','짜리']
const TIX=new Map(TAILS.map((t,i)=>[t,i]))
const TC=[/^[하해했한할합함]/,/^[되된돼됐될됩됨]/,/^시[키켜켰킨킬킵킴]/,/^(?:이|입|였|예|인|일|임)/]
export const PREV=['한','두','세','네','다섯','여섯','일곱','여덟','아홉','열','스무','몇','여러','첫','이','그','저','매','각','모든','어떤','다른','같은','무슨','전','총','약','제','양','반','수','서너','두세','새','온','옛','어느','또','더','안','못']
const PIX=new Map(PREV.map((t,i)=>[t,i]))
export const LAST='는은을를이가의에로한할된될고서도와과인적던며면지게나들년월일명개번던간'
export const NEXT='있없하되개이등명번년월일만위때것수중간후전동안및또를않못어그가나사대정시지'
export const F=DIM*3+TAILS.length+TC.length+1+PREV.length+LAST.length+NEXT.length+4+4+3
// 글 → 낱말 줄기 (조사·어미는 버린다)
export function tokenizer({surf,verb,tails}){
  return function tokens(text){
    const id=[],a=[],b=[]
    HAN.lastIndex=0
    let m
    while((m=HAN.exec(text))){
      const s=m[0],n=s.length
      let p=0
      while(p<n){
        let k=n-p<6?n-p:6,v
        for(;k>0;k--){v=surf.get(p||k<n?s.substr(p,k):s);if(v!==undefined)break}
        if(!k)break
        const rest=s.slice(p+k),done=!rest||tails.has(rest),vb=v<0||verb.has(v)
        if(k>1||done||vb){id.push(v<0?-v:v);a.push(m.index+p);b.push(m.index+p+k)}
        else if(!p)break
        p+=k
        if(done||vb)break
      }
    }
    return {id,a,b}
  }
}
export function vectors({E,sif}){
  const norm=v=>{let s=0;for(let i=0;i<v.length;i++)s+=v[i]*v[i];if(s>0){s=1/Math.sqrt(s);for(let i=0;i<v.length;i++)v[i]*=s}return v}
  /** 글 전체를 한 벡터로. 같은 낱말이 되풀이돼도 조금씩만 더한다. */
  function docVector(list){
    const tf=new Map(),raw=new Float32Array(DIM)
    for(const [T,w] of list)for(const i of T.id)if(i)tf.set(i,(tf.get(i)||0)+w)
    for(const [i,n] of tf){const w=sif[i]*Math.sqrt(n),o=i*DIM;for(let k=0;k<DIM;k++)raw[k]+=w*E[o+k]}
    const v=norm(raw.slice())
    v.raw=raw;v.tf=tf
    return v
  }
  /** 글 전체에서 지금 보는 낱말 자신은 뺀다. 스스로가 스스로의 근거가 되지 않게 한다. */
  const own=new Float32Array(DIM)
  function without(D,T,a,b){
    if(!D.raw)return D
    own.set(D.raw)
    let cut=0
    for(let i=0;i<T.a.length&&T.a[i]<b;i++){
      const t=T.id[i]
      if(!t||T.a[i]<a||T.b[i]>b)continue
      const n=D.tf.get(t)
      if(!n)continue
      const w=sif[t]*Math.sqrt(n),o=t*DIM
      for(let k=0;k<DIM;k++)own[k]-=w*E[o+k]
      cut++
    }
    return cut?norm(own):D
  }
  const END=/[.!?。\n]/
  const stop=(x,p)=>END.test(x[p])&&!(x[p]==='.'&&/[0-9]/.test(x[p-1]||'')&&/[0-9]/.test(x[p+1]||''))
  function sentence(x,a,b){
    let l=a,r=b
    while(l>0&&a-l<260&&!stop(x,l-1))l--
    while(r<x.length&&r-b<260&&!stop(x,r))r++
    return [l,r]
  }
  const S=new Float32Array(DIM)
  /** 낱말 [a,b)의 둘레를 숫자로. D는 글 전체 벡터(없으면 null) */
  function features(x,T,a,b,tail,D,out=new Float32Array(F)){
    out.fill(0);S.fill(0)
    const [l,r]=sentence(x,a,b),word=x.slice(a,b),n=T.a.length
    let lo=0,hi=n
    while(lo<hi){const q=(lo+hi)>>1;if(T.a[q]<a)lo=q+1;else hi=q}
    let d=0,mass=0
    for(let i=lo-1;i>=0&&T.a[i]>=l&&d<14;i--){
      if(T.b[i]>a||x.slice(T.a[i],T.b[i])===word)continue
      d++
      const t=T.id[i],o=t*DIM;if(!t)continue
      const w=sif[t]/(1+.18*(d-1));mass+=w
      for(let k=0;k<DIM;k++)S[k]+=w*E[o+k]
      if(d===1)for(let k=0;k<DIM;k++)out[DIM+k]=E[o+k]
    }
    d=0
    for(let i=lo;i<n&&T.a[i]<r&&d<14;i++){
      if(T.a[i]<b||x.slice(T.a[i],T.b[i])===word)continue
      d++
      const t=T.id[i],o=t*DIM;if(!t)continue
      const w=sif[t]/(1+.18*(d-1));mass+=w
      for(let k=0;k<DIM;k++)S[k]+=w*E[o+k]
      if(d===1)for(let k=0;k<DIM;k++)out[DIM*2+k]=E[o+k]
    }
    // 문장에 뜻 있는 말이 적으면 문장보다 글 전체를 더 믿는다
    const g=1.5*mass/(mass+.25),Q=D?without(D,T,a,b):null
    norm(S)
    for(let k=0;k<DIM;k++)out[k]=g*S[k]+(Q?1.5*Q[k]:0)
    let p=DIM*3
    const ti=TIX.get(tail);if(ti!==undefined)out[p+ti]=1
    p+=TAILS.length
    let c=TC.findIndex(re=>re.test(tail));if(tail)out[p+(c<0?TC.length:c)]=1
    p+=TC.length+1
    // 앞 말마디
    let i=a-1
    const gap=a===0?0:x[i]===' '||x[i]==='\u00a0'?1:/[0-9]/.test(x[i])?2:3
    out[p+PREV.length+LAST.length+NEXT.length+gap]=1
    while(i>=0&&/\s/.test(x[i])&&x[i]!=='\n')i--
    let j=i;while(j>=0&&x[j]>='가'&&x[j]<='힣')j--
    const prev=x.slice(j+1,i+1)
    if(prev){
      const q=PIX.get(prev);if(q!==undefined)out[p+q]=1
      const e=LAST.indexOf(prev[prev.length-1]);if(e>=0)out[p+PREV.length+e]=1
    }
    const jong=prev?(prev.charCodeAt(prev.length-1)-0xac00)%28:0
    // 꾸미는 말(-ㄴ, -ㄹ) 뒤인지, 숫자 뒤인지
    const z=p+PREV.length+LAST.length+NEXT.length+8
    if(jong===8)out[z]=1;else if(jong===4)out[z+1]=1
    if(!prev&&i>=0&&/[0-9]/.test(x[i]))out[z+2]=1
    // 뒤 말마디
    let e=b+tail.length
    const g2=e>=x.length||x[e]==='\n'?0:/\s/.test(x[e])?1:/[)\]」』’”"'.,!?]/.test(x[e])?2:3
    out[p+PREV.length+LAST.length+NEXT.length+4+g2]=1
    while(e<x.length&&/\s/.test(x[e])&&x[e]!=='\n')e++
    const ne=NEXT.indexOf(x[e]);if(x[e]&&ne>=0)out[p+PREV.length+LAST.length+ne]=1
    return out
  }
  return {docVector,without,features,sentence,norm}
}
