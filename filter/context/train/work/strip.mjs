// 괄호 안에 적힌 한자·원어를 걷어 낸다. at(p) 는 옮겨진 자리
const re=/\s?[(（][^()（）\n]{0,80}[\u3400-\u9fff\uf900-\ufaff][^()（）\n]{0,80}[)）]/g
export function strip(x){
  const cut=[];let out='',last=0
  for(const m of x.matchAll(re)){cut.push([m.index,m[0].length]);out+=x.slice(last,m.index);last=m.index+m[0].length}
  out+=x.slice(last)
  return {text:out,at:p=>{let k=0;for(const [i,n] of cut){if(i<p)k+=Math.min(n,p-i);else break}return p-k}}
}
