// 시험지를 읽고 채점하는 도구
import fs from 'node:fs'
const J=/^(은|는|이|가|을|를|의|에|에서|으로|로|과|와|도|만|까지|부터|보다|처럼|에게|마다|들|이나|나)/
export function load(f='/home/claude/eval/test/lessons.txt'){
  const pages=[];let p
  for(const l of fs.readFileSync(f,'utf8').split('\n')){
    if(!l||l[0]==='#')continue
    if(l[0]==='@'){pages.push(p={title:l.slice(2),lines:[]});continue}
    let text='';const gold=[]
    const re=/([가-힣]+)\(([^가-힣A-Za-z0-9)\s]*)\)|./gsu
    let m
    while((m=re.exec(l))){
      if(m[2]===undefined){text+=m[0];continue}
      const h=[...m[2]],w=m[1]
      if(!h.length){gold.push({a:text.length,w,h:''});text+=w;continue}
      const k=h.length,word=w.slice(-k)
      text+=w.slice(0,-k);gold.push({a:text.length,w:word,h:h.join('')});text+=word
    }
    p.lines.push({text,gold})
  }
  return pages
}
const VAR={'敎':'教','眞':'真','産':'産','强':'強','淸':'清','靑':'青','旣':'既','衆':'眾','隊':'隊','頹':'頽','巖':'岩','沙':'砂','瓷':'磁','硏':'研','卽':'即','爲':'為','戶':'户','祕':'秘','敘':'敍','畵':'畫','內':'內','歲':'歳','臺':'台','値':'值','緖':'緒','册':'冊','群':'羣'}
const N=c=>VAR[c]||c
export const sameHanja=(a,b)=>a===b||N(a)===N(b)
/** 한 줄 채점: 글자마다 칠한 한자와 정답을 견준다 */
export function grade(line,hits,part,S,log){
  const paint=new Array(line.text.length).fill('')
  for(const h of hits){const o=[...(h.origin||'')];o.forEach((c,i)=>{const at=h.at?h.at[i]:h.start+i;if(c&&c!=='·'&&at!==undefined&&(!part||part(line.text[at],c,h.origin)))paint[at]=c})}
  const used=new Array(line.text.length).fill(false)
  for(const g of line.gold){
    const h=[...g.h]
    if(!h.length){for(let i=0;i<g.w.length;i++){used[g.a+i]=true}
      const bad=[...g.w].some((_,i)=>paint[g.a+i]);S.neg++;if(bad){S.negBad++;log?.('칠하면 안 됨',g,line,paint)}continue}
    let ok=0,miss=0,bad=0,n=0
    h.forEach((c,i)=>{used[g.a+i]=true;if(c==='·'){if(paint[g.a+i])bad++;return}n++;const p=paint[g.a+i];if(!p)miss++;else if(sameHanja(p,c))ok++;else bad++})
    S.words++;S.syl+=n;S.sylOk+=ok
    if(bad){S.wrong++;log?.('틀림',g,line,paint)}else if(miss===n){S.miss++;log?.('못 찾음',g,line,paint)}else if(miss){S.part++;log?.('일부만',g,line,paint)}else S.ok++
  }
  for(let i=0;i<paint.length;i++)if(paint[i]&&!used[i]){let j=i;while(j<paint.length&&paint[j]&&!used[j])j++;S.extra++;log?.('엉뚱함',{a:i,w:line.text.slice(i,j),h:''},line,paint);i=j}
}
export const blank=()=>({words:0,ok:0,part:0,miss:0,wrong:0,neg:0,negBad:0,extra:0,syl:0,sylOk:0})
export const show=(n,S)=>console.log(`${n}: 한자어 ${S.words}개 중 맞음 ${S.ok} (${(S.ok/S.words*100).toFixed(1)}%), 일부 ${S.part}, 못 찾음 ${S.miss}, 틀림 ${S.wrong} | 안 칠할 말 ${S.neg}개 중 잘못 칠함 ${S.negBad} | 그 밖의 엉뚱한 칠 ${S.extra} | 글자 ${(S.sylOk/S.syl*100).toFixed(1)}%`)
