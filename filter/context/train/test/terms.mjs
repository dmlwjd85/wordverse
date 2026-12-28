import fs from 'node:fs'
import {sameHanja} from './sheet.mjs'
import {loadBichum} from '/home/claude/eval/work/lib_engine.mjs'
import {createReader} from '/home/claude/ctx/reader.js'
const B=loadBichum(),d=JSON.parse(fs.readFileSync('/home/claude/ctx/data.json','utf8'))
const lookup=w=>{const h=B.analyze(w,false,{levels:[],article:true,lesson:true,school:true}).find(h=>h.start===0&&h.word===w);return h&&h.origin?{origin:h.origin,gloss:h.gloss}:null}
const R=createReader(d,{part:B.part,senses:w=>B.choicesFor(w),lookup})
const jo=(w,a,b)=>(w.charCodeAt(w.length-1)-0xac00)%28?a:b
let n=0,ok=0,ok0=0;const bad=[],seen=new Set()
const paintOf=(t,hits)=>{const p=new Array(t.length).fill('');for(const h of hits)[...(h.origin||'')].forEach((c,i)=>{const at=h.at?h.at[i]:h.start+i;if(c&&c!=='·'&&B.part(t[at],c,h.origin))p[at]=c});return p}
for(const l of fs.readFileSync('terms.txt','utf8').split('\n')){
  if(!l||l[0]==='#')continue
  const [sub,...ts]=l.trim().split(/\s+/)
  // 같은 교과 낱말 몇 개를 글의 문맥으로 준다
  const words=ts.map(t=>t.split(':')).filter(t=>/^[가-힣]+$/.test(t[0]))
  words.forEach(([w,h],k)=>{
    if(!h||[...h].length!==w.length){console.log('형식',w,h);return}
    if(seen.has(sub+w))return;seen.add(sub+w)
    const near=words.slice(Math.max(0,k-3),k).concat(words.slice(k+1,k+4)).map(v=>v[0]).join(', ')
    const t=w+jo(w,'을','를')+' 알아봅시다.',page=t+'\n'+near
    const o=B.analyze(t,false,{levels:[B.profile(t),B.profile(page)],article:true,lesson:true,school:true}),v=R.view([[page,1]],true)
    const on=B.analyze(near,false,{levels:[B.profile(page)],article:true,lesson:true,school:true});v.agree=R.agree([R.read(near,on,v)]);const hs=R.read(t,o,v),p=paintOf(t,hs),q=paintOf(t,o)
    const good=p=>[...h].every((c,i)=>/[가-힣·]/.test(c)?!p[i]:sameHanja(p[i]||'',c))
    n++;if(good(q))ok0++
    if(good(p))ok++;else bad.push(w+':'+h+'→'+p.slice(0,w.length).map(c=>c||'·').join(''))
  })
}
console.log('교과 낱말',n,'지금 엔진',ok0,(ok0/n*100).toFixed(1)+'%','새 엔진',ok,(ok/n*100).toFixed(1)+'%');console.log(bad.join(' '))
