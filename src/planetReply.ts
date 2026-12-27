import { finishedPlanet, nameRecord, picked, planets, unlocked, type PlanetBook, type PlanetName } from './planetStory';
import type { Morning, Sign } from './planetMorning';
import { koreaDay } from './studyVisits';

type Path = [text: string, result: Sign, hook: string, story: string];
export const paths: Record<Sign, [Path, Path]> = {
  sprout: [
    ['물을 줄게', 'drop', '네가 물을 주자고 했지? 새싹이 한 방울을 따로 남겨 뒀어!', '네가 준 물을 마시고 새잎이 쏙 나왔어. 잎 끝에 맺힌 물방울은 너한테 주는 반짝이는 고맙다는 인사래!'],
    ['햇빛을 비춰 줄게', 'wing', '네가 비춰 준 햇살을 따라 날개 한 쌍이 찾아왔어!', '햇살을 받은 새싹에 노란 꽃이 피었어. 꽃이랑 똑같은 빛깔의 나비가 날아와서 나도 꽃인 줄 알았지 뭐야!'],
  ],
  boat: [
    ['돛을 달아 줄게', 'wing', '네가 달아 준 돛이 바람도 없는데 팔랑거려. 왜 그럴까?', '나비가 돛에 앉아 날갯짓을 하고 있어! 배가 살금살금 움직여서 호수 한가운데까지 왔어.'],
    ['편지를 실어 보낼게', 'letter', '네가 배에 실은 편지가 강 건너에 도착했어. 답장이 왔을까?', '빈 배가 돌아온 줄 알았는데 돛 뒤에 답장이 있었어. “강 건너에도 친구가 생겼네. 우리 같이 놀자!”'],
  ],
  letter: [
    ['별을 그려 보낼게', 'star', '네 편지에 그린 별이 밤새 한 칸씩 움직였어!', '별이 종이 밖으로 폴짝 뛰어올랐어. 네가 그려 준 모양 그대로 하늘에서 반짝이고 있어!'],
    ['배로 접어 보낼게', 'boat', '네가 편지를 접어서 만든 배에 누가 올라탔어!', '글자 하나가 선장이 됐어! 종이배가 지나간 자리마다 네 편지 속 말들이 물결처럼 펼쳐져.'],
  ],
  drop: [
    ['흙에 살짝 내려놓자', 'sprout', '네가 물방울을 내려놓은 흙이 조금씩 들썩여!', '잠자던 씨앗이 물을 마시고 기지개를 켰어. 흙 사이로 작은 잎 두 개가 나란히 고개를 내밀었어!'],
    ['달빛에 비춰 보자', 'moon', '네 말대로 물방울을 달빛에 비췄더니 달이 두 개가 됐어!', '초승달 하나가 물방울 속에 쏙 들어왔어. 흔들어 보니 달도 같이 그네를 타고 있어!'],
  ],
  bell: [
    ['작게 흔들어 볼게', 'letter', '네가 살짝 흔든 종소리에 우편함이 열렸어!', '조용한 소리를 좋아하는 숲속 친구가 편지를 넣어 뒀대. 종이 끝에 작은 발자국도 찍혀 있어!'],
    ['멀리 울려 보자', 'star', '네가 멀리 보낸 종소리가 하늘까지 닿았나 봐!', '종이 한 번 울릴 때마다 별이 하나씩 켜졌어. 마지막에 켜진 별이 우리한테 눈을 찡긋했어!'],
  ],
  wing: [
    ['꽃밭으로 안내할게', 'sprout', '네가 알려 준 꽃밭에 초록 점이 생겼어!', '날개에 붙어 온 작은 씨앗이 꽃밭에 내려앉았어. 친구들이 날개로 바람을 막아 주니 새싹이 고개를 들었어.'],
    ['바람을 같이 타자', 'bell', '우리 함께 바람을 타고 간 곳에서 딸랑 소리가 났어. 들려?', '나뭇가지에 바람이 두고 간 작은 종이야. 날개를 한 번 저으면 딸랑, 두 번 저으면 딸랑딸랑!'],
  ],
  star: [
    ['길을 밝혀 주자', 'boat', '네가 별빛으로 밝혀 준 길을 따라 누가 들어왔어!', '길을 잃었던 배가 반짝이는 물길을 따라 집을 찾았대. 저 멀리서 불빛으로 고맙다고 인사하네!'],
    ['달 옆에 걸어 줄게', 'moon', '네가 별을 달 옆에 걸어 준 뒤로 달이 자꾸 웃어!', '별이 달 끝에 앉아서 발을 동동 구르니까 달이 간지럽대. 웃다 보니 입꼬리가 하늘까지 올라갔어!'],
  ],
  moon: [
    ['잠들게 노래해 줄게', 'drop', '네 자장가를 듣고 잠든 달이 조그만 선물을 남겼어!', '달이 꾸던 꿈이 이슬 한 방울에 담겼어. 들여다보니까 너랑 내가 구름 위를 걷고 있어!'],
    ['같이 밤길을 걷자', 'bell', '네가 달과 걷자고 한 그 길에서 발소리가 달라졌어!', '달빛을 밟을 때마다 종소리가 났어. 두 발로 톡톡 리듬을 맞췄더니 밤길이 연주회장이 됐어!'],
  ],
};

export type Letter = { index: number; pick: number; sign: Sign; choice: 0 | 1; at: number };
// The inbox expires after two mornings. The album is a separate, permanent
// record of each day's final answer and the illustration the child saw.
export type Stamp = Letter & { scene?: string; from?: { sign: Sign; choice: 0 | 1 } };
export type Edition = { at: number; scene: string; planetName?: PlanetName };
export type Moment = { kind:'reply'|'news'; stamp:Stamp } | { kind:'place'; index:number; scene:string };
export type Favorite = { at:number; moment:Moment };
export type Mailbox = {
  repliesV1?: Record<string, Letter>;
  albumV1?: Record<string, Stamp>;
  editionV1?: Edition;
  favoriteV1?: Favorite;
};

function valid(steps:number[], day:number, item:Letter) {
  const {index, pick, sign, choice, at} = item;
  return Number.isInteger(index) && unlocked({ steps },index) && Number.isInteger(pick) &&
    !!planets[index].choices[pick] && typeof sign === 'string' && Object.hasOwn(paths, sign) &&
    (choice === 0 || choice === 1) && Number.isSafeInteger(at) && koreaDay(at) === day;
}

// Keep only indices into the published artwork. A sparse, unchanged sky takes
// very little space even across hundreds of days. No images or user text.
export function snapshot(book:PlanetBook, end:number, focus?:number) {
  return book.steps.slice(0,end+1).map((step,i) => step !== 6 ? '-' :
    (i===end ? focus : undefined) ?? picked(book,i) ?? '.').join('');
}
export function validScene(steps:number[], scene:unknown, length:number): scene is string {
  return typeof scene==='string' && scene.length===length && [...scene].every((c,i)=>
    c==='-' || (unlocked({steps},i) && (c==='.' || (/^[0-9]$/.test(c) && !!planets[i].choices[Number(c)]))));
}
export function restore(scene:string):PlanetBook {
  const planetV1:NonNullable<PlanetBook['planetV1']>={};
  const steps = [...scene].map((c,i)=>{
    if (c==='-') return 0;
    if (c!=='.') planetV1[i]={ pick:Number(c), at:1 };
    return 6;
  });
  return {steps,planetV1};
}
function wins(letter:Letter, prior?:Letter) {
  const key=({index,pick,sign,choice,at}:Letter)=>JSON.stringify({index,pick,sign,choice,at});
  return !prior || letter.at>prior.at || (letter.at===prior.at && key(letter)>key(prior));
}
export function albumRecord(steps:number[], today:number, ...sources:unknown[]):Mailbox {
  const album:Record<string,Stamp>={};
  for (const source of sources) {
    if (!source || typeof source!=='object' || Array.isArray(source)) continue;
    for (const [key,value] of Object.entries(source as Record<string,Stamp>)) {
      const day=Number(key);
      if (!value || !Number.isInteger(day) || day<1 || day>today || String(day)!==key || !valid(steps,day,value)) continue;
      const {index,pick,sign,choice,at,scene,from}=value;
      const stamp:Stamp={index,pick,sign,choice,at};
      if (validScene(steps,scene,index+1) && scene[index]===String(pick)) {
        stamp.scene=scene;
        if (from && typeof from.sign==='string' && Object.hasOwn(paths,from.sign) &&
            (from.choice===0 || from.choice===1) && paths[from.sign][from.choice][1]===sign)
          stamp.from={sign:from.sign,choice:from.choice};
      }
      const prior=album[key];
      if (wins(stamp,prior) || (!wins(prior,stamp) && (Number(!!stamp.scene)>Number(!!prior.scene) ||
          (!!stamp.scene===!!prior.scene && JSON.stringify(stamp)>JSON.stringify(prior))))) album[key]=stamp;
    }
  }
  return Object.keys(album).length ? {albumV1:album} : {};
}

// A favourite is a snapshot, not a pointer to the mutable reply for the day.
// Only earned illustration indices and already revealed branches can be saved.
export function favoriteRecord(steps:number[], today:number, ...sources:unknown[]):Mailbox {
  if (!finishedPlanet({steps},99)) return {};
  let best:Favorite|undefined;
  for (const source of sources) {
    if (!source || typeof source!=='object') continue;
    const {at,moment}=source as Favorite;
    if (!Number.isSafeInteger(at) || at<1 || koreaDay(at)>today || !moment) continue;
    let item:Favorite;
    const kind=moment.kind;
    if (kind==='place') {
      const {index,scene}=moment;
      if (!Number.isInteger(index) || index<0 || index>=99 ||
          !validScene(steps,scene,index+1) || scene.includes('-')) continue;
      item={at,moment:{kind,index,scene}};
    } else if (kind==='reply' || kind==='news') {
      const sent=moment.stamp?.at;
      if (!Number.isSafeInteger(sent) || sent>at || moment.stamp.index>=99) continue;
      const day=koreaDay(sent);
      if (kind==='news' && day>=koreaDay(at)) continue;
      const stamp=albumRecord(steps,today,{[day]:moment.stamp}).albumV1?.[day];
      if (!stamp) continue;
      item={at,moment:{kind,stamp}};
    } else continue;
    if (!best || at>best.at || (at===best.at && JSON.stringify(item)>JSON.stringify(best))) best=item;
  }
  return best ? {favoriteV1:best} : {};
}

export function chooseFavorite(book:PlanetBook, moment:Moment, now=Date.now()) {
  const at=Math.max(now,(book.favoriteV1?.at??0)+1);
  const choice=favoriteRecord(book.steps,koreaDay(now),{at,moment}).favoriteV1;
  if (!choice) return false;
  book.favoriteV1=choice;
  return true;
}

export function editionRecord(steps:number[], ...sources:unknown[]):Mailbox {
  if (!finishedPlanet({steps})) return {};
  let best:Edition|undefined;
  for (const source of sources) {
    if (!source || typeof source!=='object') continue;
    const {at,scene,planetName}=source as Edition;
    if (!Number.isSafeInteger(at) || at<1 || at>8640000000000000 ||
        !validScene(steps,scene,100) || scene.includes('-')) continue;
    const item={at,scene,...nameRecord(steps.slice(0,100),planetName)};
    if (!best || at<best.at || (at===best.at && JSON.stringify(item)>JSON.stringify(best))) best=item;
  }
  return best ? {editionV1:best} : {};
}

// The original hundred lessons remain the same when the learner redecorates.
// Reserve the last spot for the first decoration after the final quiz.
export function sealBook(book:PlanetBook, now=Date.now()) {
  if (!finishedPlanet(book)) return;
  if (!book.editionV1) book.editionV1={at:now,scene:snapshot(book,99),...nameRecord(book.steps.slice(0,100),book.planetName)};
  const edition=book.editionV1;
  if (edition.scene[99]==='.' && picked(book,99)!==undefined)
    book.editionV1={...edition,scene:edition.scene.slice(0,99)+picked(book,99)};
}

export function replyRecord(steps: number[], today: number, ...sources: unknown[]): Mailbox {
  const result: Record<string, Letter> = {};
  for (const source of sources) {
    if (!source || typeof source !== 'object' || Array.isArray(source)) continue;
    for (const day of [today-1, today]) {
      const value = (source as Record<string, Letter>)[day];
      if (!value) continue;
      const {index, pick, sign, choice, at} = value;
      if (!valid(steps,day,value)) continue;
      const prior = result[day];
      const letter = { index, pick, sign, choice, at };
      if (wins(letter,prior))
        result[day] = letter;
    }
  }
  return Object.keys(result).length ? { repliesV1: result } : {};
}

export function replyTo(book: PlanetBook, event: Morning, choice: 0 | 1, now = Date.now()) {
  if (!unlocked(book,event.index)) return false;
  const day = koreaDay(now);
  const old = book.repliesV1?.[day];
  const {index, pick, sign} = event;
  if (old && old.index === index && old.pick === pick && old.sign === sign && old.choice === choice) return false;
  const at = Math.max(now, (old?.at ?? 0) + 1);
  if (koreaDay(at) !== day) return false;
  (book.repliesV1 ??= {})[day] = { index, pick, sign, choice, at };
  const stamp:Stamp={index,pick,sign,choice,at,scene:snapshot(book,index,pick)};
  if (event.previous) stamp.from={sign:event.previous.sign,choice:event.previous.choice};
  (book.albumV1 ??= {})[day]=stamp;
  return true;
}
