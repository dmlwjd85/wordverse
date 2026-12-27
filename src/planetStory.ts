import { laterDays, type PlanetDay } from './planetMonth';
import type { Mailbox } from './planetReply';
import { letterDays, letterDistricts } from './planetLetters';
import { yearDays, yearDistricts } from './planetYear';

// The artwork is derived from solved lessons. Choices do not grant course progress.
export const friends = ['아기 고래', '꼬마 문어', '날개 물고기'];
export const planets: readonly PlanetDay[] = [
  {
    title: '호수에서 만난 친구',
    ask: '“나도 하늘을 날아 보고 싶어!” 누구와 함께 떠날까?',
    next: '물속 친구를 하늘로 보내는 글자 하나는 뭘까?',
    choices: [
      ['[수중/물]', '아기 고래', '고래가 물을 뿜으며 인사해. “우리 같이 날자!”'],
      ['[수중/물]', '꼬마 문어', '문어가 여덟 팔을 흔들어. “구름도 안아 보고 싶어!”'],
      ['[수중/물]', '날개 물고기', '물고기가 지느러미를 활짝 폈어. “나, 날 수 있을까?”'],
    ],
  },
  {
    title: '물속에서 하늘로',
    ask: '“날아 보고 싶어!” 친구가 있는 곳을 한 글자로 바꿔 봐.',
    next: '산꼭대기에서 띄운 배는 어디까지 갈까?',
    choices: [
      ['[수중/물]', '물속', '보글보글, 물속이야. 수 대신 공을 넣으면 어떻게 될까?'],
      ['[공중/하늘]', '하늘 한가운데', '우와, 구름까지 날아올랐어! 수중의 ‘중’은 그대로네.'],
    ],
  },
  {
    title: '산에서 바다까지',
    ask: '강을 따라 어디에 종이배를 띄울까?',
    next: '산이 추워서 친구가 벌벌 떨어. 물을 데울 수 있을까?',
    choices: [
      ['[상류/위]', '산 가까이', '강물이 시작되는 산 쪽이야. 저 아래로 배를 보내 볼까?'],
      ['[하류/아래]', '바다 가까이', '배가 강을 따라 바다 가까이 내려왔어!'],
    ],
  },
  {
    title: '구름보다 높은 산',
    ask: '따뜻한 샘을 만들까? 눈 덮인 봉우리를 만들까?',
    next: '콩별이가 수상 소감을 말하러 구명조끼를 입고 왔대!',
    choices: [
      ['[온수/따뜻함]', '따뜻한 물', '따끈따끈, 샘에서 김이 모락모락 올라와.'],
      ['[고산/높다]', '높은 산', '높이 솟은 산봉우리에 하얀 눈이 쌓였어!'],
    ],
  },
  {
    title: '엉뚱한 시상식',
    ask: '“수상하러 왔어!” 콩별이에게 뭘 준비해 줄까?',
    next: '금빛 씨앗에서 물이 나올까, 나무가 자랄까?',
    choices: [
      ['[수상/물]', '물 위 무대', '찰랑찰랑, 물 위에 무대를 띄웠어. 이번엔 상을 줘 볼까?'],
      ['[수상/받다]', '상을 받기', '콩별이 목에 금메달이 걸렸어. 상을 받는다는 뜻이야!'],
    ],
  },
  {
    title: '금빛 씨앗의 비밀',
    ask: '나무를 뜻하는 금빛 ‘수’를 찾았어. 어디에 심을까?',
    next: '이제 우리 행성의 일곱 번째 별을 어디에서 볼까?',
    choices: [
      ['[가로수]', '길 따라 나란히', '길을 따라 황금 나무들이 한 줄로 자랐어.'],
      ['[과수원]', '열매가 주렁주렁', '동글동글, 나무마다 황금 열매가 열렸어!'],
      ['[수목원]', '다양한 나무들', '뾰족한 나무도 둥근 나무도 한자리에 모였어.'],
    ],
  },
  {
    title: '일곱 번째 별',
    ask: '우리 별을 어디에 걸어 둘까?',
    next: '먹구름이 몰려와! 비가 눈이 되면 어떨까?',
    choices: [
      ['[해상/바다]', '바다 위', '별빛이 파도에 부서져 반짝반짝 빛나.'],
      ['[고공/높다]', '높은 하늘', '이제 아주 먼 곳에서도 우리 별을 볼 수 있어!'],
      ['[산중/산]', '산속', '산속에 길을 밝혀 주는 작은 별이 생겼어.'],
    ],
  },
  ...laterDays,
  ...letterDays,
  ...yearDays,
];

// Ranges are zero-based, end-exclusive. Never renumber a published choice.
export const districts = [
  { start:0, end:7, name:'별빛 호수', short:'호수', tint:'#81e6ff',
    question:'“수상 스키 대회에서 수상했어.” 물을 뜻하는 ‘수’는 몇 개일까?',
    answer:'하나! [수상/물] 스키는 물 위에서 타고, [수상/받다]은 상을 받았다는 뜻이야.' },
  { start:7, end:13, name:'얼음 바다', short:'바다', tint:'#85f9e0',
    question:'배가 밤에도 항구를 찾게 불을 비춰 주는 건 뭘까?',
    answer:'[등대/등불]야! 배가 다니는 길은 [항로/배로 가다]라고 해.' },
  { start:13, end:18, name:'달빛 언덕', short:'언덕', tint:'#dab8ff',
    question:'별똥별처럼 빛을 내던 돌이 땅까지 떨어졌어. 그 돌을 뭐라고 부를까?',
    answer:'[운석/떨어지다]이야. 하늘에서 빛을 내는 현상은 [유성/흐름]이라고 해.' },
  { start:18, end:24, name:'이야기 숲', short:'숲', tint:'#b2f28d',
    question:'묵화와 묵독에서 ‘묵’은 둘 다 먹을 뜻할까?',
    answer:'[묵화/먹]의 묵은 먹, [묵독/잠잠하다]의 묵은 잠잠하다는 뜻이야.' },
  { start:24, end:30, name:'하늘역', short:'하늘역', tint:'#ffc59e',
    question:'“기상하자마자 기상 정보를 봤어.” 날씨를 뜻하는 기상은 어느 쪽일까?',
    answer:'두 번째야! 처음 [기상/일어나다]은 잠에서 일어난다는 뜻이고, [기상/기운] 정보는 날씨를 알려 줘.' },
  ...letterDistricts,
  ...yearDistricts,
] as const;
export const districtOf = (i: number) => districts.findIndex(d => i >= d.start && i < d.end);

export type PlanetLog = Record<string, { pick: number; at: number }>;
export type PlanetName = {day:number; pick:number; at:number};
export type PlanetBook = Mailbox & { steps: number[]; planetV1?: PlanetLog; planetName?: PlanetName };
export const unlocked = (book: PlanetBook, i: number) =>
  !!planets[i] && book.steps[i] === 6;
export const finishedPlanet = (book: PlanetBook, days=100) =>
  days>0 && days<=planets.length && planets.slice(0,days).every((_, i) => unlocked(book, i));
export const picked = (book: PlanetBook, i: number) => book.planetV1?.[i]?.pick;
export const buddy = (book: PlanetBook) => friends[picked(book, 0) ?? 0];
// A keepsake is a snapshot of one earned word, never a free-text child name.
export function starName(book: PlanetBook) {
  const n = book.planetName;
  if(!n || !unlocked(book,n.day)) return '';
  return starLabel(n.day,n.pick);
}
export function starLabel(day:number,pick:number) {
  const word = planets[day].choices[pick][0].slice(1).split(/[/\]]/)[0];
  return (day===0 ? friends[pick] : word)+'별';
}
export function namePlanet(book: PlanetBook, day:number) {
  const pick = picked(book,day);
  if(!unlocked(book,day) || pick===undefined || !planets[day].choices[pick]) return false;
  book.planetName={day,pick,at:Math.max(Date.now(),(book.planetName?.at??0)+1)};
  return true;
}
export function nameRecord(steps:number[], ...sources:unknown[]): {planetName?:PlanetName} {
  let best:PlanetName|undefined;
  for(const source of sources) {
    if(!source || typeof source!=='object') continue;
    const {day,pick,at}=source as PlanetName;
    if(!Number.isInteger(day) || !unlocked({steps},day) || !Number.isInteger(pick) ||
       !planets[day].choices[pick] || !Number.isSafeInteger(at) || at<1 || at>8640000000000000) continue;
    if(!best || at>best.at || (at===best.at && (day>best.day || (day===best.day && pick>best.pick))))
      best={day,pick,at};
  }
  return best ? {planetName:best} : {};
}
export function teaser(book: PlanetBook, day: number) {
  const entry = planets[day];
  const pick = picked(book, day);
  return (pick === undefined ? undefined : entry?.choices[pick]?.[3]) ?? entry?.next ?? '';
}
export function regionProgress(book: PlanetBook, region: number) {
  const {start,end} = districts[region];
  const indices = Array.from({length:end-start},(_,k)=>start+k);
  const open = indices.filter(i => unlocked(book,i));
  const missing = open.find(i => picked(book,i) === undefined);
  const complete = open.length === indices.length;
  return {indices, latest:open.at(-1), missing, complete, ready:complete && missing===undefined};
}
export function choose(book: PlanetBook, day: number, pick: number) {
  if (!unlocked(book, day) || !Number.isInteger(pick) || !planets[day].choices[pick]) return false;
  const at = Math.max(Date.now(), (book.planetV1?.[day]?.at ?? 0) + 1);
  (book.planetV1 ??= {})[day] = { pick, at };
  return true;
}

// Two devices can redecorate different days offline. Keep both edits.
export function planetRecord(steps: number[], ...sources: unknown[]): { planetV1?: PlanetLog } {
  const result: PlanetLog = {};
  planets.forEach(({ choices }, day) => {
    if (!unlocked({ steps }, day)) return;
    for (const src of sources) {
      if (!src || typeof src !== 'object' || Array.isArray(src)) continue;
      const item = (src as PlanetLog)[day];
      if (!item || !Number.isInteger(item.pick) || !choices[item.pick] ||
          !Number.isSafeInteger(item.at) || item.at < 1 || item.at > 8640000000000000) continue;
      const old = result[day];
      if (!old || old.at < item.at || (old.at === item.at && old.pick < item.pick))
        result[day] = { pick: item.pick, at: item.at };
    }
  });
  return Object.keys(result).length ? { planetV1: result } : {};
}
