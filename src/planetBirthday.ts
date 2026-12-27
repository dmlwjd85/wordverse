import { buddy, picked, starName, type PlanetBook } from './planetStory';
import { planetSVG } from './planetArt';
import { make, btn } from './ui';

// Exactly one point per lesson. Even spacing along the outline keeps the
// cleft and tip readable. These are decorations, never dictionary credits.
function heartPoints() {
  const samples = Array.from({length:1001},(_,j)=>{
    const t=j*Math.PI/500;
    return [260+14.6*16*Math.sin(t)**3,181-12.2*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))];
  });
  let length=0;
  const distances=samples.map(([x,y],j)=>length+=j===0?0:Math.hypot(x-samples[j-1][0],y-samples[j-1][1]));
  return Array.from({length:100},(_,i)=>samples[distances.findIndex(v=>v>=i*length/100)].map(Math.round));
}
const outline=heartPoints();
export function hundredSky(book:PlanetBook) {
  const focus=book.planetName?.day??6;
  const keepsake=book.planetName;
  const story=keepsake ? {...book,planetV1:{...book.planetV1,[focus]:keepsake}} : book;
  const globe=planetSVG(story,focus,'letter');
  const lights=outline.map(([x,y],i)=>`<g class="hundred-star" transform="translate(${x} ${y})">
    <path style="animation-delay:${i*16}ms" transform="scale(${i%5===0?1.22:.77})"
     fill="${i%5===0?'#fffbe4':i%2?'#ffcb65':'#ffa8c6'}" d="M0-8Q1-1 7 0Q1 1 0 8Q-1 1-7 0Q-1-1 0-8"/></g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 408" aria-hidden="true">
    <polygon points="${outline.join(' ')}" fill="#e573ae16" stroke="#eb8dca66" stroke-width="3"/>
    <g transform="translate(117 98) scale(.55)">${globe.replace('viewBox=', 'width="520" height="408" viewBox=')}</g>
    ${lights}<text x="260" y="341" font-size="29" fill="#ffea9d" text-anchor="middle" font-family="sans-serif" font-weight="bold">100</text></svg>`;
}
export function messages(book:PlanetBook) {
  const who=picked(book,0)===undefined?'호수 친구':buddy(book);
  const sky=starName(book)||'우리 별';
  const first=picked(book,1)===1?'구름을 안아 본 날을 기억해?':picked(book,1)===0?'호수에서 보글보글 숨 쉬던 날을 기억해?':'처음 별빛 호수에서 만난 날을 기억해?';
  const flower=picked(book,57)===1?'네가 노란 꽃을 그려 준 날,':picked(book,57)===0?'네가 물에 노란 꽃을 비춰 준 날,':'노란 꽃이 활짝 피어난 날,';
  const ride=picked(book,84)===0?'네가 그린 파란 길을 따라':picked(book,84)===1?'네가 펼친 초원을 지나':'숲을 떠나';
  const ears=picked(book,99)===1?'토끼가 어떤 기분인지 떠올려 봤지?':'토끼의 두 귀가 축 처진 걸 봤지?';
  return {who,sky,first,flower,ride,ears};
}

async function printGift(book:PlanetBook) {
  const {who,sky,first,flower,ride,ears}=messages(book);
  const img=new Image();
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(hundredSky(book));
  await img.decode();
  const c=document.createElement('canvas');
  c.width=1200; c.height=1800;
  const ctx=c.getContext('2d')!;
  const g=ctx.createLinearGradient(0,0,400,1800);
  g.addColorStop(0,'#212659');g.addColorStop(.44,'#4d367a');g.addColorStop(1,'#111638');
  ctx.fillStyle=g; ctx.fillRect(0,0,1200,1800);
  const print=(s:string,y:number,size=40,color='#fff6ec')=>{
    ctx.font='700 '+size+'px "Malgun Gothic",sans-serif';
    ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(s,600,y,1050);
  };
  print('워드버스   ✦   함께한 100일',110,36,'#ffd686');
  print(sky+'에 보낸 편지',213,70);
  ctx.drawImage(img,80,230,1040,816);
  print(first,1110);
  print(flower+' 눈사람도 봄을 봤어.',1186);
  print('빨간 갈기 목마는 '+ride+' 달렸고.',1262);
  print(ears,1380);
  print('넌 이제 말없이 처진 두 귀에서도 마음을 읽는구나.',1456,44,'#ffdfa1');
  print('네가 돌아올 때마다 나는 여기가 더 좋아졌어.',1540);
  print('첫날부터 네 친구였던 '+who+'가',1680,39,'#b4e9ff');
  const link=document.createElement('a');
  link.download='워드버스-100일-친구의-편지.png';link.href=c.toDataURL('image/png');link.click();
}

export function birthday(board:HTMLElement,book:PlanetBook,close:()=>void) {
  const {who,sky,first,flower,ride,ears}=messages(book);
  const pages=[
    ['별 백 개가 마음이 됐어',sky+'에서 하루를 마칠 때마다 별을 하나씩 모아 뒀어. 오늘이 딱 백 개째야! 우리 처음 만난 날부터 같이 볼래?'],
    ['첫날의 너와 나',first+' 그때는 이렇게 멀리까지 함께 올 줄 몰랐어.'],
    ['눈사람에게 온 봄',flower+' 눈사람도 봄을 봤어. 꽃을 꺾지 않고도 약속을 지켰지.'],
    ['숲 밖을 달린 나무','눈사람의 목도리가 빨간 갈기가 됐지. 목마는 '+ride+' 신나게 달렸어.'],
    ['이제 마음도 읽는 너에게',ears+' 넌 이제 말없이 처진 두 귀에서도 마음을 읽는구나. 네가 돌아올 때마다 나는 여기가 더 좋아졌어.'],
  ];
  const box=make(board,'div','planet-board birthday');
  const view=make(box,'div','planet-view');
  view.setAttribute('role','img');
  const card=make(box,'section','planet-tools');
  make(card,'div','planet-label','100일 ✦ '+who+'의 편지');
  const title=make(card,'h2'); title.tabIndex=-1;
  const words=make(card,'p','letter-words');
  const index=make(card,'div','letter-index');
  const spots=pages.map(([label],i)=>btn(index,'',label,()=>page(i),['✦','호수','봄','목마','마음'][i]));
  const advance=btn(card,'launch','다음 장',()=>page(active+1));
  const footer=make(card,'div','letter-footer');
  const print=btn(footer,'chip','100일 편지 저장',async()=>{
    print.disabled=true;
    try {await printGift(book);}
    catch {words.textContent='편지를 저장할 수 없었어. 한 번 더 눌러 줘.';}
    finally {print.disabled=false;}
  },'편지 저장 ↓');
  btn(footer,'chip','행성으로 돌아가기',()=>{box.remove();close();},'돌아가기');
  let active=0;
  function page(i:number) {
    active=i;
    const focus=[-1,6,58,89,-1][i];
    view.innerHTML=focus<0 ? hundredSky(book) : planetSVG({...book,steps:book.steps.slice(0,focus+1)},focus);
    view.setAttribute('aria-label',focus<0?'별 백 개로 그린 마음과 '+sky:pages[i][0]);
    title.textContent=pages[i][0];words.textContent=pages[i][1];
    advance.hidden=i===pages.length-1;
    advance.textContent=i===0?'우리 이야기 펼치기 →':'다음 장 →';
    advance.setAttribute('aria-label',advance.textContent);
    spots.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    title.focus({preventScroll:true});
    if(i===0) view.scrollIntoView({block:'nearest'});
  }
  page(0);
}
