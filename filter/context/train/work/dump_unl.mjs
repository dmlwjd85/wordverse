// 뜻 표시가 없는 글 → 특징. u 는 선생님 자료(전부), 나머지는 낱말마다 고르게
import fs from 'node:fs';import readline from 'node:readline'
import {W,J,tok,V,Rows,tails,inv,one,verb1,VB,F,lesk} from './rt.mjs'
import {strip} from './strip.mjs'
import {loadBichum} from './lib_engine.mjs'
const B=loadBichum()
let CAP=150
const multi=new Set(Object.keys(inv).filter(w=>Object.keys(inv[w]).length>1)),V1=new Set(Object.keys(verb1).filter(w=>Object.keys(verb1[w]).length>1))
const R=new Rows('unl'),U=new Rows('usr')
const runs=/[가-힣]+/gu,got={},freq={}
let nd=0
function doc(x,src){
  const T=tok(x);if(T.a.length<4)return
  let D;const inDoc={},u=src==='u'
  runs.lastIndex=0;let m
  const put=(key,word,tail,a)=>{
    freq[key]=(freq[key]||0)+1
    if(!u){if((inDoc[key]=(inDoc[key]||0)+1)>1||(got[key]||0)>=CAP)return;got[key]=(got[key]||0)+1}
    D??=V.docVector([[T,1]])
    const Q=u?U:R
    V.features(x,T,a,a+word.length,tail,D,Q.f)
    const [l,r]=V.sentence(x,a,a+word.length)
    let eng=''
    if(u){const st=x.slice(l,r);const h=B.analyze(st,false,{levels:[B.profile(st),B.profile(x)],article:true,lesson:true,school:true}).find(h=>h.start<=a-l&&h.end>a-l);eng=h?h.word+':'+(h.origin||'')+(h.provisional?'~':''):'-'}
    Q.add([key,'?',src,nd,tail,x.slice(Math.max(l,a-38),a).replace(/\t/g,' ')+'⟦'+word+'⟧'+x.slice(a+word.length,Math.min(r,a+word.length+38)).replace(/\t/g,' '),eng,lesk(key,x,T,a,a+word.length)])
  }
  while((m=runs.exec(x))){
    const s=m[0]
    for(let k=Math.min(s.length,8);k>1;k--){const w=s.slice(0,k);if(inv[w]&&tails.has(s.slice(k))){if(multi.has(w))put(w,w,s.slice(k),m.index);break}}
    if(one[s[0]]&&tails.has(s.slice(1)))put(s[0],s[0],s.slice(1),m.index)
    if(V1.has(s[0])&&VB.test(s.slice(1)))put(s[0]+'~',s[0],s.slice(1),m.index)
  }
  nd++
}
{const c=JSON.parse(fs.readFileSync('/home/claude/eval/corpus.json'));let buf=[],last='';const flush=()=>{if(buf.length)doc(buf.join('\n'),'u');buf=[]};c.forEach(([g,s])=>{if(g!==last||buf.length>=14){flush();last=g}buf.push(s)});flush()}
let i=0
for(const f of ['docs_misc.jsonl','docs_wiki.jsonl']){
  const rl=readline.createInterface({input:fs.createReadStream(W+f,{highWaterMark:1<<22})})
  for await(const l of rl){if((i++)%3)continue;const d=JSON.parse(l);if(d.id.startsWith('user'))continue;doc((d.t?d.t+'\n':'')+strip(d.x).text,f==='docs_wiki.jsonl'?'w':d.id.slice(0,2))}
}
CAP=500;i=0
{const rl=readline.createInterface({input:fs.createReadStream('/home/claude/eval/big/docs_fw4.jsonl',{highWaterMark:1<<22})})
for await(const l of rl){if((i++)%4)continue;const x=JSON.parse(l).x;doc(x.length>5000?x.slice(0,5000):x,'b')}}
R.end();U.end();fs.writeFileSync(W+'freq.json',JSON.stringify(freq));console.log('모음',R.n,'선생님 자료',U.n)
