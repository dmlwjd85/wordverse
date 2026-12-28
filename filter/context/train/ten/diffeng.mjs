// 두 엔진이 같은 글을 어떻게 다르게 칠하는지: node diffeng.mjs 옛폴더 새폴더 글수 [건너뛸 글]
import fs from 'node:fs';import readline from 'node:readline';import vm from 'node:vm'
const [,,da,db,N='1500',skip='0',src='/home/claude/eval/big/docs_fw2.jsonl']=process.argv
function open(dir){const c=vm.createContext({console,atob,performance,TextDecoder,TextEncoder,setTimeout});c.globalThis=c;for(const [f,x] of [['engine.js',';globalThis.Bichum=Bichum;'],['context-data.js',''],['context.js','']])vm.runInContext(fs.readFileSync(dir+'/'+f,'utf8')+x,c);return c.Bichum}
const A=open(da),B=open(db),lv={levels:[],article:true,lesson:false,school:false}
const paint=(E,x)=>{const o=[];for(const h of E.page([{text:x,group:0,context:{...lv,levels:[E.profile(x.slice(0,2000))]}}],{lesson:false})[0])h.at.forEach((k,i)=>{if(h.origin?.[i]&&h.origin[i]!=='·')o[k]=h.origin[i]});return o}
const D=new Map(),ex=new Map();let n=0,k=0,ca=0,cb=0,same=0,runsN=0
const VAR=Object.fromEntries('畵畫 祕秘 鄰隣'.split(' ').map(p=>[p[0],p[1]])),nv=c=>VAR[c]||c
for await(const l of readline.createInterface({input:fs.createReadStream(src)})){
  if(k++<+skip)continue
  if(n++>=+N)break
  const x=JSON.parse(l).x.slice(0,2500),a=paint(A,x),b=paint(B,x)
  for(const m of x.matchAll(/[가-힣]+/g)){
    runsN++;let p='',q='',d=false
    for(let i=0;i<m[0].length;i++){const u=a[m.index+i],v=b[m.index+i];if(u)ca++;if(v)cb++;if((u?nv(u):'')!==(v?nv(v):''))d=true;p+=u||'·';q+=v||'·'}
    if(!d)continue
    const key=m[0]+'\t'+p+'\t'+q;D.set(key,(D.get(key)||0)+1);if(!ex.has(key))ex.set(key,x.slice(Math.max(0,m.index-16),m.index+m[0].length+14).replace(/\s+/g,' '))
  }
}
console.log('글',n,'말마디',runsN,'칠한 글자',ca,'→',cb,'다른 말마디',[...D.values()].reduce((a,b)=>a+b,0),'가지',D.size)
fs.writeFileSync('diff.tsv',[...D].sort((a,b)=>b[1]-a[1]).map(([k,v])=>v+'\t'+k+'\t'+ex.get(k)).join('\n'))
