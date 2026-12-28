// 한자어와 소리가 같은 우리말(고장, 조각, 사과…)의 예문을 모은다.
// 나란한 일본어·중국어 문장에 그 낱말의 한자가 하나도 없으면 우리말일 가능성이 크다. 뒤에 지금 모델로 한 번 더 거른다.
//   node parnat.mjs ja|zh 파일묶음…  → par/nat_<언어>.jsonl
import fs from 'node:fs';import readline from 'node:readline'
const W='/home/claude/eval/w10/',P='/home/claude/eval/par/',J=f=>JSON.parse(fs.readFileSync(f,'utf8')),lang=process.argv[2],CAP=700
const inv=J(W+'inv.json'),one=J(W+'one_inv.json'),tails=new Set(J(W+'tails.json').slice(0,3010).map(t=>t[0]))
const lines=f=>fs.readFileSync(P+f,'utf8').split('\n').filter(Boolean).map(l=>l.split('\t'))
const src=fs.readFileSync('/home/claude/eval/ten/parcheck.mjs','utf8'),bl=/for\(const p of '([^']+)'\.split/.exec(src)[1]
const base=new Map();for(const p of bl.split(' '))if(p.length===2)base.set(p[0],p[1])
const map=new Map();if(lang==='zh'){for(const [t,s] of lines('TSCharacters.txt'))map.set(t,s.split(' ')[0])}else for(const [t,j] of lines('JPVariants.txt'))map.set(t,j.split(' ')[0])
const one1=c=>{const b=base.get(c)||c;return map.get(b)||map.get(c)||b},canon=s=>{let o='';for(const c of s.normalize('NFKC'))o+=one1(c);return o},HJ=/[\u3400-\u9fff\uf900-\ufaff]/
const forms=new Map()
for(const w in one)if(one[w]['']&&Object.keys(one[w]).length>1)forms.set(w,Object.keys(one[w]).filter(Boolean).map(canon))
console.log('살필 낱말',forms.size)
const bag=new Map(),seen=new Map(),dup=new Set(),hash=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),0x01000193);return h>>>0};let rnd=9;const R=()=>(rnd=(rnd*1103515245+12345)&0x7fffffff)/0x7fffffff
const runs=/[가-힣]+/gu,has=w=>Object.prototype.hasOwnProperty.call(inv,w);let n=0
async function pair(name){
  const a=readline.createInterface({input:fs.createReadStream(name+'.ko',{highWaterMark:1<<22}),crlfDelay:Infinity})[Symbol.asyncIterator](),b=readline.createInterface({input:fs.createReadStream(name+'.'+lang,{highWaterMark:1<<22}),crlfDelay:Infinity})[Symbol.asyncIterator]()
  for(;;){
    const [x,y]=await Promise.all([a.next(),b.next()]);if(x.done||y.done)break
    const ko=x.value,other=y.value;n++;if(ko.length<8||ko.length>200)continue
    let c,m;runs.lastIndex=0
    while((m=runs.exec(ko))){const s=m[0];let hit=false;for(let k=Math.min(s.length,8);k>1;k--){const w=s.slice(0,k),t=s.slice(k);if((!t||tails.has(t))&&has(w)){hit=true;break}}
      if(hit)continue
      const w=s[0],t=s.slice(1),f=forms.get(w);if(!f||t&&!tails.has(t))continue
      c??=canon(other);if(f.some(h=>c.includes(h)))continue
      const d=hash(w+ko.slice(Math.max(0,m.index-7),m.index+9));if(dup.has(d))continue;dup.add(d);const q=(seen.get(w)||0)+1;seen.set(w,q);let g=bag.get(w);if(!g)bag.set(w,g=[]);const v=[w,'',m.index,t,Buffer.from(ko,'utf16le').toString('utf16le')];if(g.length<CAP)g.push(v);else{const j=Math.floor(R()*q);if(j<CAP)g[j]=v}
    }
  }
}
for(const f of process.argv.slice(3))await pair(P+f)
const o=fs.createWriteStream(P+'nat1_'+lang+'.jsonl');let k=0;for(const g of bag.values())for(const v of g){o.write(JSON.stringify(v)+'\n');k++}
o.end();console.log('짝',n,'낱말',bag.size,'문장',k)
