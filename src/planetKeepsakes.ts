import { chapters } from './expedition';
import { make, btn, lesson } from './ui';
import { buddy, picked, starName, planets, unlocked, type PlanetBook } from './planetStory';
import { friend, planetSVG } from './planetArt';
import { at, dot, rect, path, line, star, gradient, repeat, cloud, twinkles, cream, gold } from './planetShapes';
import { bloom, drop, heart, letter, oval, text } from './planetLandscapes';
import { wordMark } from './planetSeasons';

export type Celebration = 200 | 300 | 365;
export const occasions = {100:'첫 친구의 편지',200:'구름 우체국',300:'운석 속 별자리',365:'내가 키운 행성'} as const;
export function isOccasion(n:number):n is keyof typeof occasions { return Object.hasOwn(occasions,n); }
const svg=(body:string)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 550" aria-hidden="true">${body}</svg>`;
const name=(b:PlanetBook)=>starName(b)||'우리 별';
const pal=(b:PlanetBook)=>picked(b,0)===undefined?'호수 친구':buddy(b);
const scene=(book:PlanetBook,i:number)=>planetSVG({...book,steps:book.steps.slice(0,i+1)},i);
const who=(b:PlanetBook)=>friend(picked(b,0)??0);

// A memory uses the actual selection. If the child didn't decorate that
// month, show a scene from the finished lesson without inventing a choice.
export function memory(book:PlanetBook,index:number) {
  const k=picked(book,index);
  const item=k===undefined?undefined:planets[index].choices[k];
  const key=item?.[0].slice(1,-1);
  const word=key?.split('/')[0]??'';
  return {index,ref:item?.[0],key,word,caption:item?.[2]??planets[index].title};
}
const favouriteDays=[30,58,89,114,149,177,209,239,266,299,329,364];
export function fruit(book:PlanetBook) {
  return chapters.map(({start,end},m)=>{
    const label=book.planetName?.day;
    const preferred=label!==undefined && start<=label && label<end ? label : favouriteDays[m];
    const valid=(i:number)=>unlocked(book,i) && picked(book,i)!==undefined;
    const recent=book.steps.slice(start,end).findLastIndex((_,j)=>valid(j+start));
    const day=valid(preferred)?preferred:recent>=0?start+recent:end-1;
    return memory(book,day);
  });
}
const tones=['#8ee7ff','#ffdf76','#ffa691','#fba5d9','#a8f2b5','#e6bbff'];
const fruitSpots=[[246,93],[371,93],[155,165],[265,168],[374,168],[474,165],
                  [120,242],[226,247],[391,247],[500,242],[175,322],[445,322]];
let treeSerial=0;
export function yearTree(book:PlanetBook) {
  const land='yearLand'+(++treeSerial);
  const month=fruit(book);
  const trunk=path('M266 422Q321 348 282 225Q331 269 348 420Z','#9e5749')+
    line('M308 404Q336 268 309 140','#ae6049',25);
  const branches=fruitSpots.map(([x,y],i)=>{
    const joint=y+99;
    return line(`M312 ${joint} Q${x} ${joint-32} ${x} ${y}`,i%2?'#8d484f':'#bb6d49',14);
  }).join('');
  const canopy=fruitSpots.map(([x,y],i)=>dot(x,y+3,64,['#21877e','#246692','#37669e','#318678'][i%4])).join('');
  const berries=fruitSpots.map(([x,y],i)=>{
    const title=month[i].word || (i+1)+'월';
    return `<g class="memory-fruit" style="animation-delay:${i*85}ms">${at(x,y,
      path('M-2-20Q1-44 22-38Q19-19-2-20','#b2ed71')+
      rect(-43,-22,86,45,tones[i%6],22)+text(0,8,title,title.length>2?21:25,'#202045'))}</g>`;
  }).join('');
  const lights=repeat(365,i=>{
    const angle=i*2.39996323;
    const r=244+(i*31%54);
    return dot(Math.round(310+Math.cos(angle)*r),Math.round(269+Math.sin(angle)*r*.9),i%7===0?2.5:1.35,tones[i%6]);
  });
  return svg(lights+gradient(land,'#87e4ab','#2972b3')+
    dot(310,259,227,'#344289')+dot(310,259,219,'#2d366d')+twinkles+
    oval(310,426,191,68,'#222b55')+oval(310,411,190,66,'url(#'+land+')')+
    dot(309,200,130,'#236a76')+canopy+branches+trunk+
    at(209,395,who(book),1.22,'drift')+at(393,410,wordMark('도서'),1.46)+
    at(454,385,bloom,.9)+at(148,409,bloom,.66)+berries+
    at(309,63,star(0,0,2.34))+star(65,320,1.35)+star(545,346,1.55)+
    rect(215,455,190,51,'#162954',25)+text(310,490,'365일',33,cream));
}
const clouds=[[160,156],[304,100],[466,163]];

export function rainScene(book:PlanetBook,count:number) {
  const cloudSet=clouds.map(([x,y],i)=>cloud(x,y,1.54,i<count?'#fff3c2':'#d8eaff')+
    at(x,y-26,i<count?heart:letter,1.1)+(i<count?repeat(4,j=>at(x-38+j*26,y+40+(j%2)*29,drop,.65,'shower')):'')).join('');
  return svg(gradient('postSky','#594782','#64c5ec')+dot(310,263,252,'url(#postSky)')+
    twinkles+cloudSet+oval(310,396,202,71,'#a6f8ef')+oval(310,393,190,62,'#2599db')+
    (count===3?line('M137 358 Q305 75 482 358','#ff9582',21)+line('M137 370 Q305 87 482 370',gold,12)+line('M137 382 Q305 99 482 382','#95f6c4',12):'')+
    at(239,362,who(book),1.45,'drift')+at(383,325,drop+at(0,4,eyes(),.7),2.1,'drift')+
    at(315,422,wordMark('수상'),1.46)+star(123,312,1.63)+star(476,305,1.55)+
    text(310,499,count===3?'무지개 배달 완료':count+' / 3',26,cream));
}
function eyes(){return dot(-6,0,1.8,'#29405d')+dot(6,0,1.8,'#29405d')+line('M-3 4Q0 7 3 4','#29405d',1.7);}
const points=[[124,220],[205,122],[330,160],[430,86],[512,221],[403,309],[276,258],[158,356]];
const trailDays=[31,58,89,115,151,182,228,292];
export function stones(book:PlanetBook) {
  return trailDays.map((d,i)=>{
    const m=memory(book,d-1);
    const [a,b]=points[i];
    return {...m,x:a+(picked(book,d-1)===1?13:-13),y:b+(picked(book,d-1)===1?-12:12)};
  });
}
export function constellation(book:PlanetBook,total:number) {
  const stops=stones(book);
  const dots=stops.map(({x,y,word},i)=>
    dot(x,y,23,i<total?'#ffc19751':'#9792ff47')+star(x,y,i<total?1.91:1)+
    (i<total?text(x,y+45,word||trailDays[i]+'일',22,cream):'')).join('');
  const route=stops.slice(1,total).map((p,i)=>line(`M${stops[i].x} ${stops[i].y} L${p.x} ${p.y}`,tones[i%6],5)).join('');
  return svg(gradient('gemSky','#242158','#803e91')+
    path('M46 185L171 49 401 16 552 128 569 299 427 442 215 462 50 384Z','url(#gemSky)','#957aca',5)+
    path('M46 185L171 49 148 167 50 384ZM569 299L427 442 508 272 552 128Z','#b993fb26')+
    twinkles+route+dots+at(319,408,who(book),1.09,'drift')+
    text(310,507,total===8?name(book)+'의 별자리':total+' / 8',30,cream));
}
const closing=(b:PlanetBook)=>picked(b,364)===1?'나는 이 별에서 다음 이야기를 쓰기로 했다.':
  picked(b,364)===0?'이 책을 펼친 너에게, 내 별의 다음 이야기를 부탁해.':'내가 읽은 낱말이 모여 나만의 별이 되었다.';
function firstLetter(book:PlanetBook) {
  const hello=[
    '“우리 같이 날자!” 내가 처음 한 말, 기억나? 우리 정말 여기까지 날아왔어.',
    '처음엔 구름을 안아 보고 싶었어. 오늘은 여덟 팔로 널 꼭 안아 주고 싶어.',
    '“나, 날 수 있을까?” 하고 물었던 거 기억나? 네 덕분에 이만큼 멀리 날아왔어.'
  ];
  return hello[picked(book,0)??-1]??'네가 처음 만난 호수를 봐. 그때 네가 읽은 낱말 하나가 이렇게 큰 나무가 됐어.';
}
const memories200=(book:PlanetBook)=>{
  return [
    '구름에 편지가 세 통이나 걸렸어. 한 통씩 열어서 누가 보냈는지 맞혀 볼래?',
    ['“네 손등에 앉아 [수도/물]까지 태워 달랬지. 부엌에도 있다고 하니까 금방 알아챘잖아!”',
     '“서울에 가고 싶냐고 물었지? 네가 말한 [수도/머리]랑 내가 찾던 [수도/물]는 달랐어.”'][picked(book,181)??-1]
      ??'“네 손등에 살짝 앉았던 날을 기억하니?”',
    ['“네가 고른 [수차/물]를 돌리느라 나도 빙글빙글 돌았어!”',
     '“네가 고른 [풍차/바람]는 바람이 돌리지. 그럼 댐에서 [수차/물]를 돌린 건 누구게?”'][picked(book,190)??-1]
      ??'“커다란 댐에서 물레바퀴가 돌던 날을 기억해?”',
    '“나야, 물방울! 바다에서 사라진 줄 알았지? 구름이 되어 돌아왔어.” 빗방울이 첫 호수로 내려오자 무지개가 떴어!'
  ];
};

// The print uses the same renderers as the child saw. Capture the scene
// before decoding so a mid-save edit never changes half an album.
async function saveSky(book:PlanetBook,n:Celebration) {
  const snapshot={...book,steps:[...book.steps],planetV1:{...book.planetV1}};
  const load=async(body:string)=>{
    const img=new Image();
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(body);
    await img.decode();
    return img;
  };
  const drawing=n===365?yearTree(snapshot):n===300?constellation(snapshot,8):rainScene(snapshot,3);
  const months=n===365?fruit(snapshot):[];
  const [cover,...photos]=await Promise.all([load(drawing),...months.map(m=>load(scene(snapshot,m.index)))]);
  const canvas=document.createElement('canvas');
  canvas.width=1440;canvas.height=n===365?2650:1770;
  const ctx=canvas.getContext('2d')!;
  const bg=ctx.createLinearGradient(0,0,520,canvas.height);
  bg.addColorStop(0,'#1b2154');bg.addColorStop(.42,n===200?'#315782':'#372762');bg.addColorStop(1,'#0e1537');
  ctx.fillStyle=bg;ctx.fillRect(0,0,1440,canvas.height);
  const print=(s:string,y:number,size:number,c=cream,x=720,max=1300)=>{
    ctx.fillStyle=c;ctx.font='700 '+size+'px "Malgun Gothic", sans-serif';ctx.textAlign='center';
    ctx.fillText(s,x,y,max);
  };
  print('워드버스   ✦   '+n+'일 탐험',108,39,'#ffc978');
  print(name(snapshot)+'  ·  '+occasions[n],222,74);
  ctx.drawImage(cover,115,240,1210,1074);
  if(n===365) {
    print(pal(snapshot)+'의 답장',1330,38,'#a6ebfa');
    print(firstLetter(snapshot),1396,42);
    print('365일   ·   2,190문제   ·   열두 달의 그림 편지',1520,46,'#ffce86');
    photos.forEach((img,i)=>{
      const x=225+i%4*330,y=1569+Math.floor(i/4)*284;
      ctx.beginPath();ctx.roundRect(x-152,y,304,264,30);ctx.fillStyle='#ffffff0c';ctx.fill();
      ctx.drawImage(img,x-126,y,252,198);
      print((i+1)+'월  '+(months[i].word||'그림 편지'),y+238,35,tones[i%6],x,271);
    });
    print(closing(snapshot),2510,45);
    print(pal(snapshot)+'와 함께 만든 나의 첫 책',2582,32,'#acdbff');
  } else {
    print(n===200?'한 방울의 물이 구름이 되어 돌아왔어.':'내가 고른 낱말들이 멀리서 서로를 알아봤어.',1420,52,'#ffe1aa');
    print(n===200?'처음 만난 호수 위로 무지개가 떴어!':'점들을 이으니 내 별만의 길이 생겼어.',1510,43);
    print(pal(snapshot)+'와 함께한 '+n+'일',1650,38,'#9cf0fd');
  }
  const link=document.createElement('a');
  link.download='워드버스-'+n+'일-'+occasions[n]+'.png';
  link.href=canvas.toDataURL('image/png');link.click();
}

export function openCelebration(parent:HTMLElement,book:PlanetBook,n:Celebration,exit:()=>void,sound:()=>void) {
  const box=make(parent,'div','planet-board birthday festival');
  const view=make(box,'div','planet-view');
  const picture=make(view,'div','souvenir-picture');
  picture.setAttribute('role','img');
  const tools=make(box,'section','planet-tools');
  make(tools,'div','planet-label',name(book)+'  ✦  '+n+'일');
  const h=make(tools,'h2');
  h.tabIndex=-1;
  const copy=make(tools,'p','letter-words');
  copy.setAttribute('aria-live','polite');
  const actions=make(tools,'div','festival-actions');
  const extra=make(tools,'div','festival-extra');
  const footer=make(tools,'div','letter-footer');
  const save=btn(footer,'chip',n+'일 기념 그림 저장',async()=>{
    save.disabled=true;
    try{await saveSky(book,n);}
    catch{make(tools,'p','letter-words','그림을 저장하지 못했어. 한 번 더 눌러 줘.');}
    finally{save.disabled=false;}
  },n===365?'첫 책 그림 저장 ↓':'기념 그림 저장 ↓');
  btn(footer,'chip','행성으로 돌아가기',()=>{box.remove();exit();},'돌아가기');
  function paint(title:string,words:string,body:string) {
    h.textContent=title;
    picture.innerHTML=body;
    picture.setAttribute('aria-label',title);
    lesson(copy,words);
  }
  if(n===365) {
    const months=fruit(book);
    const dates=make(extra,'div','fruit-index');
    const count=Object.keys(book.planetV1??{}).length;
    const record=make(extra,'div','year-record');
    record.textContent='365일  ·  2,190문제'+(count?'  ·  직접 꾸민 날 '+count+'일':'');
    const select=(page:number)=>{
      view.querySelectorAll('.fruit-target').forEach(b=>b.remove());
      picture.classList.toggle('then-now',page===-2);
      if(page===-2) {
        paint(pal(book)+'의 답장',firstLetter(book),
          '<div>'+scene(book,0)+'첫날의 호수</div><div>'+yearTree(book)+'오늘의 '+name(book)+'</div>');
        picture.setAttribute('aria-label','첫날의 호수와 오늘의 낱말 나무가 나란히 있어요.');
      } else if(page===-1) {
        paint('내가 키운 '+name(book),'네가 읽은 말들이 열매가 됐어. 열매를 눌러 그날로 돌아가 볼까?',yearTree(book));
        fruitSpots.forEach(([x,y],i)=>{
          const tab=dates.children[i] as HTMLButtonElement;
          const b=btn(view,'fruit-target',tab.textContent!,()=>tab.click());
          b.tabIndex=-1;
          b.style.left=(x*100/620)+'%';
          b.style.top=(y*100/550)+'%';
        });
      } else {
        const m=months[page];
        paint((page+1)+'월 · '+(m.index+1)+'일 차',m.ref ? m.ref+'   '+m.caption : m.caption+' 수업을 마쳤어. 이때의 풍경도 꾸밀 수 있어!',scene(book,m.index));
      }
      Array.from(tools.querySelectorAll('[data-frame]')).forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute('data-frame')===String(page))));
    };
    function frame(el:HTMLElement,i:number,label:string){
      const b=btn(el,'chip',label,()=>{
        sound();select(i);
        view.scrollIntoView({block:'nearest'});
      },label);
      b.dataset.frame=String(i);
    }
    frame(actions,-2,'첫날과 오늘');frame(actions,-1,'365일의 나무');
    months.forEach((m,i)=>frame(dates,i,(i+1)+'월 '+(m.word||'기억')));
    make(extra,'p','book-ending',closing(book));
    select(-1);
  } else {
    const count=n===200?3:8;
    let step=0;
    const notes=memories200(book);
    const stars=stones(book);
    const advance=btn(actions,'launch','다음',()=>{
      if(step===count) step=0;
      else step++;
      sound(); update();
    });
    const status=make(extra,'div','festival-track');
    for(let i=0;i<count;i++)make(status,'span');
    function update(){
      const done=step===count;
      save.hidden=!done;
      Array.from(status.children).forEach((el,i)=>el.classList.toggle('lit',i<step));
      if(n===200) {
        paint(['구름 우체국','손등 위의 편지','빙글빙글 돌아서','다시 만난 물방울'][step],notes[step],rainScene(book,step));
      } else {
        const m=stars[step-1];
        const clue=step===0?'조개 화석을 보던 돋보기를 대니 운석 속에서 여덟 점이 반짝여. 점을 이어 그날의 낱말을 찾아보자.':
           (m.ref?m.ref+'  ':'')+m.caption+(done?' 점을 다 이었어! 내일은 여기서 어떤 글자가 나타날까?':'');
        paint(done?'내 별자리가 태어났어':step?m.index+1+'일 차의 빛':'운석 속 작은 우주',clue,constellation(book,step));
      }
      advance.textContent=done?'다시 보기':n===200?['첫 편지 열기 →','두 번째 편지 열기 →','마지막 편지 열기 →'][step]:'별 잇기  '+(step+1)+' / 8  ✦';
      advance.setAttribute('aria-label',advance.textContent);
      view.querySelector('.sky-target')?.remove();
      if(!done) {
        const [x,y]=n===200?clouds[step]:[stars[step].x,stars[step].y];
        const target=btn(view,'sky-target',advance.textContent,()=>advance.click());
        target.style.left=(x*100/620)+'%';target.style.top=((n===200?y-24:y)*100/550)+'%';
      }
    }
    update();
  }
  h.focus({preventScroll:true});
  view.scrollIntoView({block:'nearest'});
}
