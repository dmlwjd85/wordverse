import { buddy, finishedPlanet, picked, planets, starName, type PlanetBook } from './planetStory';
import { paths, restore, sealBook, snapshot, type Moment, type Stamp } from './planetReply';
import { tale, type Sign } from './planetMorning';
import { koreaDay } from './studyVisits';

export type Page = {
  label:string; title:string; lines:string[]; book:PlanetBook; focus:number;
  seal?:Sign; heart?:boolean; cover?:boolean; note?:string;
  favorite?:boolean; moment?:Moment;
};
const plain = (s:string) => s.replace(/\[([^/\]]+)[^\]]*\]/g,'$1');
const who = (book:PlanetBook) => picked(book,0)===undefined ? '호수 친구' : buddy(book);
export const dateText=(day:number)=>new Date(day*86400000).toISOString().slice(0,10).replaceAll('-','. ');
export function memories(book:PlanetBook,today=koreaDay()) {
  return Object.values(book.albumV1??{}).filter(s=>koreaDay(s.at)<=today).sort((a,b)=>a.at-b.at);
}

export function exchange(stamp:Stamp,today=koreaDay()):Page[] {
  const {index:focus,pick,sign,choice,from,scene}=stamp;
  const book=restore(scene??('-'.repeat(focus)+pick));
  const source=tale(focus,pick);
  const day=koreaDay(stamp.at);
  const [reply,seal,,result]=paths[sign][choice];
  const original=from ? paths[from.sign][from.choice][3] : source.sign===sign ? source.answer : '';
  const label=dateText(day)+'  ·  '+source.place;
  const page:Page={
    label,title:plain(source.ref)+'  ·  '+source.hint,book,focus,seal:sign,
    lines:[...(original ? [(scene ? who(book) : '친구')+'  “'+plain(original)+'”'] : []),'나  “'+reply+'”'],
    note: !scene ? '남아 있던 낱말과 답장으로 다시 그린 장면' : undefined,
  };
  if (day>=today) return [{...page,note:'내일 이 자리에 친구의 소식이 도착해.'}];
  return [page,{book,focus,seal,label:dateText(day+1)+'  ·  다음 날',title:'내 한마디가 닿은 곳',lines:[result]}];
}

export function momentPage(moment:Moment,today=koreaDay()):Page {
  if (moment.kind!=='place') return exchange(moment.stamp,today)[moment.kind==='reply'?0:1];
  const focus=moment.index, book=restore(moment.scene);
  const pick=picked(book,focus);
  const label=(focus+1)+'일 차  ·  '+planets[focus].title;
  if (pick===undefined) return {book,focus,label,title:planets[focus].title,
    lines:['이곳에서 만난 낱말들이 내 별을 조금 더 크게 만들어 줬어.']};
  const t=tale(focus,pick);
  return {book,focus,label,title:plain(t.ref)+'  ·  '+t.hint,lines:[plain(t.caption)]};
}

// A child may have decorated a place without ever sending a reply. Read only
// their original choices; an ordinary lesson completion isn't a saved scene.
export function savedPlaces(book: PlanetBook): Moment[] {
  const scene = snapshot(book, book.steps.length - 1);
  return planets.flatMap((place, index) => {
    const choice = picked(book, index);
    if (book.steps[index] !== 6 || choice === undefined || !place.choices[choice]) return [];
    return [{ kind: 'place' as const, index, scene: scene.slice(0, index + 1) }];
  });
}

export function albumMoments(book:PlanetBook,today=koreaDay()) {
  const moments:Moment[]=[];
  if (!finishedPlanet(book,99)) return moments;
  for (const stamp of memories(book,today).reverse()) {
    if (stamp.index>=99 || stamp.at>(book.editionV1?.at??Infinity)) continue;
    moments.push({kind:'reply',stamp});
    if (koreaDay(stamp.at)<today) moments.push({kind:'news',stamp});
  }
  // Children who never wrote a letter can still revisit places they earned.
  // Label unadorned lessons as places, never as choices they made.
  for(let i=98;i>=0;i--) {
    if (picked(book,i)!==undefined || [0,6,29,59,89,98].includes(i))
      moments.push({kind:'place',index:i,scene:snapshot(book,i)});
  }
  const saved=book.favoriteV1?.moment;
  if (saved && !moments.some(m=>sameMoment(m,saved))) moments.unshift(saved);
  return moments;
}
export function sameMoment(left:Moment,right?:Moment) {
  return !!right && JSON.stringify(left)===JSON.stringify(right);
}

function sample<T>(list:T[],limit:number) {
  if (list.length<=limit) return list;
  return Array.from({length:limit},(_,i)=>list[Math.round(i*(list.length-1)/(limit-1))]);
}

// Pick actual moments from the beginning, middle and end. All other exchanges
// remain in the album. Never invent an answer or show tomorrow's surprise early.
export function hundredPages(source:PlanetBook, author:string, now=Date.now()):Page[] {
  if (!finishedPlanet(source)) return [];
  const copy={...source};
  sealBook(copy,now);
  const {scene,at,planetName}=copy.editionV1!;
  const book={...restore(scene),planetName};
  const name=starName(book)||'우리 별';
  const pal=who(book);
  const choices=Object.keys(book.planetV1!).map(Number);
  const focus=planetName?.day??choices.at(-1)??99;
  const letters=memories(source,koreaDay(at)).filter(s=>s.index<100 && s.at<=at);
  const opening:Page[]=[
    {book,focus,cover:true,label:'비춤 픽쳐북   ✦   100일 기념판',title:name+'에 닿은 편지',
      lines:[author+' · '+pal+' 지음']},
    {book:restore(scene.slice(0,7)),focus:0,label:'첫 번째 밤  ·  별빛 호수',title:'딱 한 줄의 초대장',
      lines:['백 번째 밤, 별빛 호수에서 작은 봉투를 건졌어.','“우리 별이 처음 빛나던 날로 같이 가 볼래?”','글씨를 보니 '+pal+'의 편지였어.']},
  ];
  const travelled:Page[]=sample(choices,letters.length?4:7).map(i=>{
    const t=tale(i,picked(book,i)!);
    const moment:Moment={kind:'place',index:i,scene:scene.slice(0,i+1)};
    return {moment,book:restore(moment.scene),focus:i,label:(i+1)+'일 차  ·  '+t.place,
      title:plain(t.ref)+'  ·  '+t.hint,lines:[plain(t.caption)]};
  });
  const favorite=source.favoriteV1?.moment;
  const mail=sample(letters,4).flatMap(stamp=>{
    const pair=exchange(stamp,koreaDay(now));
    pair[0].moment={kind:'reply',stamp};
    if(pair[1]) pair[1].moment={kind:'news',stamp};
    // Keep a reply beside its outcome. A chosen outcome becomes the reveal
    // on the last page, with the child's original reply earlier in the story.
    return sameMoment({kind:'news',stamp},favorite) ? pair.slice(0,1) : pair;
  });
  if (!travelled.length) travelled.push({book,focus:99,label:'100일 차  ·  토끼의 당근밭',
    title:'귀를 기울이면',lines:['토끼의 기다란 귀 옆에 작은 별 하나가 떴어. 귀를 가까이 대니 우리가 읽은 낱말들이 하나씩 들렸어.']});
  const pages:Page[]=[...opening,...travelled,...mail,
    {book,focus:99,label:'백 번째 밤  ·  토끼의 당근밭',title:'편지의 맨 뒷장',
      lines:[letters.length ? '마지막 줄엔 내가 보낸 말이 적혀 있었어. “'+paths[letters.at(-1)!.sign][letters.at(-1)!.choice][0]+'”' :
        '편지를 뒤집으니 우리가 걸어온 길이 한눈에 보였어.',
        '그 아래엔 친구가 조그맣게 덧붙였어. “네가 한 글자씩 읽어 줄 때마다 내 하늘엔 별이 하나씩 늘었어.”']},
    {book,focus,heart:true,label:favorite?'우리의 백 번째 별':'우리의 백 번째 별  ✦  끝',title:'이건 우리가 만든 하늘이야',
      lines:['고개를 드니 별 백 개가 커다란 하트를 그리고 있었어.','내가 손을 흔들자 '+name+'도 반짝, 대답했어.'],
      note:author+'의 첫 100일을 기념하며'}];
  if (favorite) {
    const page=momentPage(favorite,koreaDay(now));
    const title='내가 가장 행복했던 순간';
    const label=page.label+'  ·  ♥';
    const lines= favorite.kind==='place' && picked(page.book,page.focus)!==undefined
      ? [page.title,...page.lines] : page.lines;
    pages.push({...page,moment:favorite,favorite:true,label,title,lines,
      note:'내가 고른 마지막 장  ·  '+author+' 지음'});
  }
  return pages;
}
