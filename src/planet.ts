import { make, btn, lesson } from './ui';
import { openCelebration, isOccasion, occasions, yearTree } from './planetKeepsakes';
import { birthday } from './planetBirthday';
import { namePlanet, starLabel, starName } from './planetStory';
import { moving } from './motion';
import { planetSVG, portrait } from './planetArt';
import { buddy, choose, districtOf, districts, finishedPlanet, friends, picked, planets, regionProgress, teaser, unlocked, type PlanetBook } from './planetStory';
import { greeting } from './planetGreeting';
import { morning, tale } from './planetMorning';
import { koreaDay } from './studyVisits';
import './planet.css';

export function lastIsland(book: PlanetBook) {
  return planets.findLastIndex((_, i) => unlocked(book, i));
}

export function invite(book: PlanetBook, index: number) {
  const name = picked(book, 0) === undefined ? '호수 친구' : buddy(book);
  if (index >= 7) return teaser(book,index-1);
  return [
    '별 여섯 개를 모으면 내 행성에 친구를 초대할 수 있어!',
    name + '의 소원은 하늘을 나는 거야!',
    name + '와 산에서 바다까지 배를 띄워 보자.',
    '우리 행성에 따뜻한 샘을 만들어 볼까?',
    '콩별이가 수상 소감을 말하러 구명조끼를 입고 왔어!',
    '금빛 ‘수’를 찾아 우리 행성에 나무를 심자.',
    '우리 행성을 한 장의 엽서에 담아 보자!',
  ][index];
}

export function friendNote(parent: HTMLElement, book: PlanetBook, open: (index: number) => void) {
  const note = greeting(book);
  if (!note) return;
  const event = morning(book);
  const card = btn(parent, 'planet-hello', '', () => open(event?.index ?? note.index));
  card.classList.toggle('new-morning', !!event);
  card.removeAttribute('aria-label');
  if (event && parent.classList.contains('question')) {
    lesson(make(card,'span'), note.speaker + (event.previous ? ' · 네 답장 덕분에 생긴 일 ›' : ' · 어제 고른 ' + event.ref + '에 생긴 일 ›'));
    return card;
  }
  if (note.who !== undefined) make(card, 'span', 'hello-friend').innerHTML = portrait(note.who);
  const text = make(card, 'span', 'hello-text');
  const head = make(text, 'span', 'hello-head', note.speaker + ' · ' + (event?.previous ? '답장이 왔어' : event ? '어젯밤' : note.when));
  make(head, 'span', '', event?.extra ? '소식 두 개 보기 ›' : event ? '오늘 생긴 일 보기 ›' : (note.index + 1) + '일 차 다시 보기 ›');
  lesson(make(text, 'span', 'hello-message'), event?.hook ?? note.message);
  return card;
}

export function planetWelcome(stage: HTMLElement, book: PlanetBook, open: (day?: number) => void) {
  const latest = lastIsland(book);
  if (latest < 0) return;
  const day=latest+1;
  const yearDone=finishedPlanet(book,365);
  const caption=yearDone?'나의 첫 책 · 내 행성 꾸미기':
    isOccasion(day) && finishedPlanet(book,day)?'내 행성 · '+occasions[day]:'내 행성 꾸미기';
  const art = btn(stage, 'planet-return', caption, () => open());
  art.innerHTML = yearDone?yearTree(book):planetSVG(book);
  make(art, 'span', '', caption);
  stage.querySelector('.wish')?.replaceWith(art);
  const h = stage.querySelector('h1');
  if (h) {
    h.textContent = picked(book, 0) === undefined ? '내 행성에 놀러 갈까?' : buddy(book) + '의 행성에 온 걸 환영해!';
    const name=starName(book);
    if(name) h.textContent=name+'에 돌아왔구나!';
    const card = friendNote(stage, book, open);
    if (card) {
      h.textContent = name ? name + '에 돌아왔구나!' : '다시 만나서 반가워!';
      h.after(card);
    } else if (latest<planets.length-1 && !book.steps[latest+1]) h.after(make(stage, 'p', 'planet-reminder', invite(book, latest + 1)));
  }
  stage.classList.add('has-planet');
}

function wordName(ref: string) {
  return ref.slice(1).split(/[/\]]/)[0];
}
function selected(book: PlanetBook, region: number, gloss = false) {
  return regionProgress(book,region).indices.flatMap(i=>{
    const k = picked(book,i);
    if (k === undefined || !unlocked(book,i)) return [];
    const [word,hint] = planets[i].choices[k];
    if (gloss || i===0) return [hint];
    const name = wordName(word);
    const ambiguous = planets[i].choices.some(([other])=>other!==word && wordName(other)===name);
    return [ambiguous ? name+'('+hint+')' : name];
  });
}

async function postcard(book: PlanetBook, region: number, album:0|30|100=0) {
  // Snapshot before decoding. No account data, pasted text or external images.
  const frames = (album ? districts.flatMap((d,i)=>d.end<=album?[i]:[]) : [region]).map(i=>{
    const art = new Image();
    const district = districts[i];
    const end = district.end;
    const svg = planetSVG(book,end-1,'postcard');
    art.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return {art,district,words:selected(book,i)};
  });
  await Promise.all(frames.map(f=>f.art.decode()));
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = album ? 365+frames.length*383 : 1440;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createLinearGradient(0,0,1200,canvas.height);
  gradient.addColorStop(0,'#233e8c');
  gradient.addColorStop(.6,'#101b48');
  gradient.addColorStop(1,'#090e2e');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,1200,canvas.height);
  const text = (str:string,y:number,size:number,color='#fff6dc',x=600,max=1100) => {
    ctx.font = '700 ' + size + 'px "Malgun Gothic", sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(str,x,y,max);
  };
  const {district,art,words} = frames[0];
  const caption = album ? album+'일 탐험' : (district.start+1)+'~'+district.end+'일 차';
  text('워드버스   ✦   '+caption,104,36,'#ffda8a');
  text(album?(starName(book)?starName(book)+' 여행 지도':'낱말로 만든 나의 여행 지도'):'내가 낱말로 만든 '+district.name,205,71);
  if (album) {
    frames.forEach((frame,i)=>{
      const y = 262+i*383, color=frame.district.tint;
      ctx.fillStyle='#ffffff0c';
      ctx.beginPath();
      ctx.roundRect(44,y,1112,356,38);
      ctx.fill();
      ctx.drawImage(frame.art,50,y+3,450,350);
      text((frame.district.start+1)+'~'+frame.district.end+'일 차',y+86,30,color,800);
      text(frame.district.name,y+162,58,'#fff6dc',800);
      const mid=frame.words.length>7?5:3;
      text(frame.words.slice(0,mid).join('  ·  '),y+234,38,'#ffffff',800,628);
      text(frame.words.slice(mid).join('  ·  '),y+293,38,'#ffffff',800,628);
    });
  } else {
    ctx.drawImage(art,0,217,1200,942);
    const split = Math.ceil(words.length/2);
    text(words.slice(0,split).join('    ·    '),1190,45);
    text(words.slice(split).join('    ·    '),1260,45);
    text('이 낱말들을 따라 내 행성을 여행해 봐!',1370,33,'#b8dfff');
  }
  const link = document.createElement('a');
  link.download = '워드버스-'+(album?album+'일-여행지도':region===0?'나의-첫-행성':district.name)+'.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function decorate(area: HTMLElement, book: PlanetBook, day: number, save: () => void, sound: () => void) {
  if (!unlocked(book,day)) return;
  const wrapper = make(area,'div','planet-wrap');
  const display = make(wrapper,'div','planet-board');
  const view = make(display,'div','planet-view');
  view.setAttribute('role','img');
  const tools = make(display,'div','planet-tools');
  const catchup=make(tools,'div','planet-catchup');
  const earned=planets.flatMap((_,i)=>unlocked(book,i)?[i]:[]);
  const surprise=btn(tools,'planet-surprise','100일 편지 열기',()=>{
    const n=active+1;
    if(!isOccasion(n) || !finishedPlanet(book,n)) return;
    display.hidden=true;
    sound();
    const close=()=>{
      display.hidden=false;
      draw(active);
      surprise.focus({preventScroll:true});
      surprise.scrollIntoView({block:'nearest'});
    };
    if(n===100) birthday(wrapper,book,close);
    else openCelebration(wrapper,book,n,close,sound);
  });
  const locations = make(tools,'div','planet-areas');
  locations.setAttribute('role','group');
  locations.setAttribute('aria-label','행성에서 둘러볼 곳');
  const routes=make(tools,'div','planet-routes');
  const prev=btn(routes,'chip','이전 지역',()=>move(-1),'‹');
  const picker=make(routes,'select') as HTMLSelectElement;
  picker.setAttribute('aria-label','다른 지역으로 이동');
  const forward=btn(routes,'chip','다음 지역',()=>move(1),'›');
  const tabs = make(tools,'div','planet-days');
  tabs.setAttribute('role','group');
  tabs.setAttribute('aria-label','꾸밀 날 고르기');
  const copy = make(tools,'div','planet-copy');
  const subhead=make(copy,'div','planet-subhead');
  const label = make(subhead,'div','planet-label');
  const pin=btn(subhead,'planet-pin','행성 이름 정하기',()=>{
    if(!namePlanet(book,active)) return;
    save(); sound(); draw(active);
    reaction.textContent='우리 행성의 이름은 이제 '+starName(book)+'! 다른 날의 낱말로도 바꿀 수 있어.';
  });
  const title = make(copy,'h2');
  const ask = make(copy,'p');
  const options = make(tools,'div','planet-options');
  const reaction = make(tools,'p','planet-reaction');
  reaction.setAttribute('role','status');
  const next = make(tools,'div','planet-next');
  const promise = make(tools,'p','dawn-promise');
  const gift = make(tools,'div','planet-gift');
  let active = day;
  const visited = districts.map((_,i)=>regionProgress(book,i).latest);
  const areas = districts.map((district,r)=>{
    const openDay = visited[r];
    const name = district.name+' · '+(district.start+1)+'~'+district.end+'일 차';
    const b = btn(locations,'',name,()=>{ if (openDay!==undefined) show(openDay); },district.short);
    b.disabled = openDay===undefined;
    b.title = name;
    b.style.setProperty('--district',district.tint);
    return b;
  });
  const extended=visited.slice(5).some(i=>i!==undefined);
  locations.hidden=extended || visited.slice(1).every(i=>i===undefined);
  routes.hidden=!extended;
  const stops=visited.flatMap((day,r)=>day===undefined?[]:[r]);
  const entries=districts.map((_,r)=>{
    const opt=make(picker,'option') as HTMLOptionElement;
    opt.value=String(r);
    opt.disabled=visited[r]===undefined;
    return opt;
  });
  function move(delta:number) {
    const day=visited[stops[stops.indexOf(districtOf(active))+delta]];
    if(day!==undefined) show(day);
  }
  picker.onchange=()=>{const day=visited[Number(picker.value)];if(day!==undefined) show(day);};
  function download(caption:string, album:0|30|100=0) {
    const button = btn(gift,'chip',caption,async()=>{
      button.disabled=true;
      try { await postcard(book,districtOf(active),album); }
      catch { reaction.textContent='그림을 저장하지 못했어. 잠시 뒤 다시 시도해 줘.'; }
      finally { button.disabled=false; }
    },caption+' ↓');
    return button;
  }
  const saveCard = download('엽서 저장');
  const saveAlbum = download('30일 여행 지도',30);
  const saveFull = download('100일 여행 지도',100);
  const note=make(gift,'p','planet-note');
  const family = make(gift,'details');
  make(family,'summary','','가족에게 문제 내기');
  const quiz = make(family,'p');
  const answer = make(family,'details');
  make(answer,'summary','','정답 보기');
  const solution = make(answer,'p');
  const buttons = planets.map((item,i) => {
    const open = unlocked(book,i);
    const b = btn(tabs,'', (i+1)+'일 차 · '+item.title+(open?'':' · 탐험을 마치면 열려'),()=>show(i),String(i+1));
    b.disabled = !open;
    b.title = b.getAttribute('aria-label')!;
    return b;
  });
  function draw(i: number, changed = false, previous?: number) {
    const p = planets[i];
    const k = picked(book,i);
    catchup.replaceChildren();
    const open=earned.filter(day=>picked(book,day)===undefined);
    catchup.hidden=earned.length<2 || !open.length;
    if(!catchup.hidden){
      const count=earned.length-open.length;
      make(catchup,'span','',count ? '마친 '+earned.length+'일 중 '+count+'일 꾸몄어!' :
        '벌써 '+earned.length+'일을 공부했어! 다시 풀지 않고 꾸밀 수 있어.');
      const gap=open[0];
      if(gap!==i)btn(catchup,'chip','아직 꾸미지 않은 '+(gap+1)+'일 차로',()=>show(gap),
        gap===0?'첫 친구 고르기':(gap+1)+'일 꾸미기');
    }
    const region = districtOf(i);
    const district = districts[region];
    const state = regionProgress(book,region);
    const back = i===29 && k===1;
    view.innerHTML = planetSVG(book,i);
    view.setAttribute('aria-label', (back?'별빛 호수로 귀환':district.name)+' · '+
      selected(book,region,true).join(', '));
    const occasion=i+1;
    surprise.hidden=!isOccasion(occasion) || !finishedPlanet(book,occasion);
    const friend=picked(book,0)===undefined?'호수 친구':buddy(book);
    surprise.textContent=occasion===100?'✦ '+friend+'의 100일 편지 열기':
      isOccasion(occasion)?'✦ '+occasion+'일 · '+occasions[occasion]+' 열기':'';
    surprise.setAttribute('aria-label',surprise.textContent);
    const hasName=starName(book);
    label.textContent = (extended?(hasName||'내 행성'):district.name)+'  ✦  '+(i+1)+'일 차';
    pin.hidden=!extended || k===undefined;
    if(k!==undefined) {
      const mine=book.planetName?.day===i && book.planetName.pick===k;
      pin.textContent=mine?'♥ '+hasName:'♡ '+starLabel(i,k)+'로 부르기';
      pin.setAttribute('aria-label',mine?'내 행성 이름 '+hasName:starLabel(i,k)+'로 이름 짓기');
      pin.setAttribute('aria-pressed',String(mine));
    }
    picker.value=String(region);
    prev.disabled=stops[0]===region;
    forward.disabled=stops.at(-1)===region;
    areas.forEach((b,r)=>{
      b.setAttribute('aria-pressed',String(r===region));
      const ready = regionProgress(book,r).ready;
      entries[r].textContent=b.title+(ready?'  ✦':'');
      b.classList.toggle('complete',ready);
      b.setAttribute('aria-label',b.title+(ready?' · 엽서 완성':''));
    });
    if (changed && moving()) {
      const pal = view.querySelector('.focused-world .pal > g');
      if (i===1 && pal && (previous??0)!==k) {
        const dir = k===1 ? 1 : -1;
        pal.animate([{transform:'translate('+(-44*dir)+'px,'+(195*dir)+'px) rotate(-16deg)'},{transform:'translate(0,0)'}],
          {duration:850,easing:'cubic-bezier(.3,0,.2,1.22)'});
      } else if (i===5) {
        view.querySelectorAll<SVGGElement>('.focused-world .seed > g').forEach((tree,n)=>{
          tree.animate([{scale:'0.1',opacity:0},{scale:'1.1',opacity:1,offset:.76},{scale:'1',opacity:1}],
            {duration:550,delay:n*105,easing:'ease-out',fill:'backwards'});
        });
      } else {
        view.animate([{transform:'scale(.95)',filter:'brightness(1.35)'},{transform:'scale(1)',filter:'brightness(1)'}],{duration:440});
      }
    }
    for (const [j,b] of buttons.entries()) {
      b.hidden=districtOf(j)!==region;
      b.setAttribute('aria-pressed',String(j===i));
      b.classList.toggle('decorated',picked(book,j)!==undefined);
    }
    Array.from(options.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===k)));
    reaction.textContent = k===undefined ? '마음에 드는 걸 골라 봐. 언제든 바꿀 수 있어!' : p.choices[k][2];
    if(i>=100 && k===undefined) reaction.textContent='낱말을 고르면 친구 옆에 오늘의 그림이 생겨!';
    if(i===30 && k===undefined) reaction.textContent='낱말을 고르고 ♡를 누르면 우리 행성에 이름이 생겨!';
    if (i===0 && k!==undefined) {
      reaction.replaceChildren();
      lesson(make(reaction,'span'), '[수중/물] · '+p.choices[k][2]);
    }
    const edit = book.planetV1?.[i];
    promise.hidden = !edit || koreaDay(edit.at) !== koreaDay();
    if (edit && !promise.hidden)
      promise.textContent = '☾  ' + tale(i,edit.pick).clue + ' 내일 만나면 보여 줄게!';
    const end=i===district.end-1;
    gift.hidden=!state.complete || !end;
    const memories:Record<number,string>={
      39: picked(book,36)===0?'네가 둘러 준 목도리 덕분에 겨울이 따뜻했어.':'눈사람이 봄을 볼 수 있게 우리 같이 도와주자.',
      49: picked(book,41)===1?'네가 돌린 물레바퀴, 아직도 빙글빙글 돌아.':'새싹에게 물이 닿았어. 이제 꽃이 필까?',
      59: picked(book,57)===0?'꽃을 꺾지 않고도 보여 줄 수 있다니! 난 그날을 꼭 기억할래.':'눈사람이 처음으로 본 봄을 나도 간직할래.',
      69: '나무가 달리고 싶다고 했던 거 기억나? 이 가지를 그냥 두고 갈 수 없어.',
      79: '저 빨간 갈기 좀 봐. 눈사람이 준 목도리가 여기까지 왔어!',
      89: picked(book,84)===0?'네가 그린 길이 없었다면 목마는 아직도 제자리였을 거야.':'나무가 드디어 숲 밖을 달렸어. 다음엔 우리 어디로 갈까?',
    };
    note.hidden=!memories[i];
    note.textContent=memories[i]?friend+'  “'+memories[i]+'”':'';
    saveCard.hidden=!state.ready;
    const milestone=i===29 ? 30 : i===99 ? 100 : 0;
    const firstGap=planets.findIndex((_,j)=>j<milestone && picked(book,j)===undefined);
    const mapReady=milestone>0 && finishedPlanet(book,milestone);
    saveAlbum.hidden=i!==29 || !mapReady || firstGap!==-1;
    saveFull.hidden=i!==99 || !mapReady || firstGap!==-1;
    next.replaceChildren();
    const last=lastIsland(book);
    if (i<planets.length-1 && i===last && !book.steps[last+1]) {
      make(next,'b','',(i+2)+'일 차');
      make(next,'span','',i>=100?p.next:teaser(book,i));
    }
    // Let children who skipped decorating fill gaps without replaying a lesson.
    const missing = state.missing ?? (mapReady && firstGap>=0 ? firstGap : undefined);
    if(i===364){
      make(next,'b','','다음 이야기');
      make(next,'span','',finishedPlanet(book,365)?'첫날과 오늘을 비교하고 내 책을 저장해 봐.':'365일의 수업을 모두 마치면 네가 키운 낱말 나무가 열려.');
    }
    if (state.complete && missing!==undefined && k!==undefined && missing!==open[0]) {
      btn(next,'chip','아직 꾸미지 않은 날로',()=>show(missing),'빈 곳 꾸미기 · '+(missing+1)+'일 차 →');
    } else if (state.ready && !end) {
      btn(next,'chip','완성한 엽서 보기',()=>show(district.end-1),'완성한 엽서 보기 →');
    } else if (last!==i) {
      btn(next,'chip','최근 행성으로',()=>show(last),'최근 탐험 · '+(last+1)+'일 차 →');
    }
    next.hidden=!next.childElementCount;
  }
  function show(i: number) {
    if (!unlocked(book,i)) return;
    active = i;
    const district=districts[districtOf(i)];
    tabs.classList.toggle('ten-days',district.end-district.start===10);
    tabs.classList.toggle('triple',i>=100);
    tabs.style.gridTemplateColumns='repeat('+(district.end-district.start)+',minmax(0,1fr))';
    family.removeAttribute('open');
    answer.removeAttribute('open');
    quiz.textContent=district.question;
    lesson(solution,district.answer);
    const p = planets[i];
    title.textContent = p.title;
    ask.textContent = i===1 ? buddy(book)+'와 날아 볼까? 한 글자만 바꿔 봐.' : p.ask;
    options.replaceChildren();
    p.choices.forEach(([word,hint],j)=>{
      const b = btn(options,'',i===0 ? friends[j] : wordName(word)+' · '+hint,()=>{
        const old = picked(book,i);
        if (!area.isConnected || !choose(book,i,j)) return;
        save();
        sound();
        draw(i,true,old);
      });
      if (i===0) b.innerHTML = portrait(j);
      else lesson(make(b,'strong'),word);
      make(b,'span','',hint);
    });
    draw(i);
  }
  wrapper.addEventListener('planet-update',()=>show(active));
  show(day);
  return show;
}
