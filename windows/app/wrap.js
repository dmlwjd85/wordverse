// 줄이 바뀐 자리가 띄어 쓴 곳인지, 낱말이 갈라진 곳인지 앞뒤 글자로 가린다.
// 웹페이지는 한글을 글자마다 접으므로 "나누/면"이 갈라져 '면(面)'처럼 보일 수 있다.
const HAN=/[가-힣]/,SEED=0x9E3779B1,PAIRS=[[1,1],[2,1],[1,2],[2,2],[3,1],[1,3],[3,3]],SCALE=32;
const code=c=>/[0-9]/.test(c)?48:/[A-Za-z]/.test(c)?97:c.charCodeAt(0);
const near=t=>Array.from({length:6},(_,i)=>i<t.length?code(t[i]):10);

/** weights: train/wrap.c 로 배운 무게(int8). 되돌리는 함수는 빈칸일 확률을 준다. */
export function createWrap(weights){
  const mask=weights.length-1,mix=(h,c)=>Math.imul(h^c,0x01000193);
  const end=h=>{h^=h>>>15;h=Math.imul(h,0x85ebca6b);h^=h>>>13;return (h>>>0)&mask};
  return (left,right)=>{
    const l=[...left.slice(-6)].reverse().join(''),r=right.slice(0,6),L=near(l),R=near(r);
    let s=weights[0];
    const add=(kind,f)=>{let h=Math.imul(kind,SEED);h=f(h);s+=weights[end(h)]},run=(h,list,from,to)=>{for(let i=from;i<to;i++)h=mix(h,list[i]);return h};
    for(let k=1;k<=5;k++)add(k,h=>run(h,L,0,k));
    for(let k=1;k<=5;k++)add(8+k,h=>run(h,R,0,k));
    PAIRS.forEach(([a,b],j)=>add(16+j,h=>run(mix(run(h,L,0,a),1),R,0,b)));
    let a=0,b=0;while(a<6&&a<l.length&&HAN.test(l[a]))a++;while(b<6&&b<r.length&&HAN.test(r[b]))b++;
    const A=L.slice(0,a).reverse();
    add(32,h=>{h=run(h,A,0,a);return a===6?mix(h,2):h});
    add(33,h=>{h=run(h,R,0,b);return b===6?mix(h,2):h});
    add(34,h=>{h=run(run(h,A,0,a),R,0,b);return a===6||b===6?mix(h,2):h});
    add(35,h=>mix(mix(h,a),b));
    return 1/(1+Math.exp(-s/SCALE));
  };
}

/**
 * 한 문단에서 줄이 바뀐 자리들의 판단을 모은다. 글자마다 접은 글인지, 말마디마다 접은 글인지도 함께 가린다.
 * list: 자리마다의 확률(빈칸), plain: 말마디마다 접은 글일 처음 확률
 */
export function settle(list,plain=.5){
  const usual=.36;let odds=Math.log(plain/(1-plain));
  for(const q of list)odds+=Math.log(Math.max(q,.004)/usual);
  const word=1/(1+Math.exp(-odds));
  return list.map(q=>word+(1-word)*q);
}
