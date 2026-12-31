import { teenRecord, type TeenRecord } from './teenSchedule';
import { nameRecord, planetRecord, type PlanetLog, type PlanetName } from './planetStory';
import { albumRecord, editionRecord, favoriteRecord, replyRecord, type Mailbox } from './planetReply';
import { koreaDay } from './studyVisits';
import { insights, type Insights } from './insights';
import { adultRecord, cultureRecord, type AdultRecord } from './adultProgress';
import { generalRecord } from './generalTerms';
import { contextCard } from './context';
import glossary from './glossary.json';
import { places } from './places';
import { findSense, parts, trees, type Sense } from './lexicon';
import { words, type Word } from './words';
import type { Letter, yearIndex } from './year';

export type Card = {
  target: string;
  view?: string;
  sentence?: boolean;
  prompt: string;
  scene: string;
  ask: string;
  choices: string[];
  answer: number;
  clue: string;
  discovery: string;
};
export type Mission = Card & { word: string; stars: Sense[] };
export type Day = { id: number; name: string; speak: string; line: string; missions: Mission[] };
type Source = { days: (Omit<Day, 'missions' | 'line'> & { missions: Card[] })[] };

declare const __SCHEDULE__: ReturnType<typeof yearIndex>;
export const { days, regions, firstLesson, chapters } = __SCHEDULE__;
const sources = import.meta.glob<Source>('./course/*.json', { import: 'default' });
export const entriesByKey = new Map(words.map((row) => [row[0] + '/' + row[1], row]));
function targetStars(target: string) {
  const word = target.split('/')[0];
  const row = entriesByKey.get(target);
  if (!row && !trees.includes(word)) throw Error('뜻을 확인해 주세요. ' + target);
  const stars = row ? parts(row) : [findSense('수나무')];
  if (word === '상록수') stars.push(findSense('상늘'));
  return stars;
}
const definitions: Record<string, string[]> = {
  ...glossary,
  가로수: ['', '길을 따라 줄지어 심은 나무'],
  과수원: ['', '과일나무를 모아 기르는 곳'],
  수목원: ['', '여러 종류의 나무를 모아 기르고 연구하는 곳'],
  상록수: ['', '사계절 내내 푸른 잎을 달고 있는 나무'],
};
export const definitionFor = (target: string) => definitions[target][1];
const corrections: Record<number, string> = {
  5: '물속 동굴에서 가시를 세운 물고기를 만났어.',
  17: '[해수]욕장에 도착했어. 파도에 튜브가 둥둥 떠 있어.',
  19: '잠에서 깨어 온도계로 몸의 온도를 쟀어. ‘[체/몸]’는 몸을 뜻해.',
  22: '빵을 굽는 오븐은 아주 뜨거워. [고온]이라 조심해야 해.',
  43: '비가 와도 두 손이 자유로워. 빨간 옷에 달린 모자를 쓰고 첨벙첨벙!',
  44: '하늘에서 떨어지는 빗방울이 웅덩이에 동그라미를 그려.',
  70: '세찬 바람에 야자수가 휘고 바닷물이 거칠게 출렁여.',
  73: '바람이 불자 언덕 위 발전기의 흰 날개가 빙글빙글 돌아.',
  101: '바람이 불자 나뭇가지에서 붉게 물든 잎이 떨어져.',
  108: '숲속에 여우, 사슴, 다람쥐와 작은 새가 모였어.',
  116: '애벌레가 자라 꽃밭 위를 나는 나비가 되었어.',
  170: '세 시를 가리키는 짧은 빨간 바늘을 봐.',
};
function meet(card: Card, day: number, step: number): Mission {
  const frame = (day - 1) * 6 + step;
  if (step === (day <= 30 ? 3 : 2)) card = contextCard(card, day, definitionFor(card.target));
  else if (day <= 30 && corrections[frame]) card = { ...card, scene: corrections[frame] };
  else if (frame === 172)
    card = {
      ...card,
      view: undefined,
      scene: '똑딱! 1초마다 한 칸씩 가는 바늘이야.',
      clue: '한 바퀴를 도는 데 60초가 걸려.',
      discovery: '60초는 1분이야. [초침]이 한 바퀴 돌면 [분침]이 한 칸 가.',
    };
  if (card.view && !Object.hasOwn(places, card.view))
    throw Error('장면을 확인해 주세요. ' + card.view);
  return { ...card, word: card.target.split('/')[0], stars: targetStars(card.target) };
}

const course = __SCHEDULE__.targets;
export const learningDay = (key: string) => course.findIndex((day) => day.includes(key)) + 1;
export function targetsAt(index: number, log: Log) {
  const result = course[index].slice();
  if (index === 99 && log.day100Word === '귀가') result[2] = '귀가/돌아가다';
  return result;
}
export const contextTarget = (day: number) => course[day][day < 30 ? 3 : 2];
const targetMap = new Map(
  [...new Set(course.flat())].map((target) => [target, targetStars(target)]),
);
/** 글자마다 처음 배우는 날(1일부터). 아직 잠든 별이 언제 깨어나는지 알려 준다. */
export const wakingDay = new Map<string, number>();
course.forEach((targets, day) => {
  for (const target of targets)
    for (const { char } of targetMap.get(target)!) if (!wakingDay.has(char)) wakingDay.set(char, day + 1);
});
export const totalStars = new Set([...targetMap.values()].flat().map((s) => s.id)).size;
export function earnedFrom(log: Log) {
  const stars = new Set<Sense>();
  const rows = new Set<Word>();
  const learned = new Set<string>();
  for (const [day, count] of log.steps.entries()) {
    if (!count) continue;
    const targets =
      day === 0 && log.below ? [course[0][1], course[0][0], ...course[0].slice(2)] : course[day];
    const solved = targets.slice(0, count);
    // An earlier edition had a real 歸家 cloze in slot 3. Keep the credit
    // for that answer, independently of the corrected story and future play.
    if (day === 99 && count >= 3 && log.day100Word === '귀가') solved[2] = '귀가/돌아가다';
    for (const target of solved) {
      learned.add(target);
      const row = entriesByKey.get(target);
      if (row) rows.add(row);
      for (const star of targetMap.get(target)!) stars.add(star);
    }
  }
  const letters = new Set([...stars].map((star) => star.char));
  const edges = new Set([...rows].map((row) => row[0]));
  return { stars, rows, learned, letters, edges };
}
export type Earned = ReturnType<typeof earnedFrom>;
export function nextMilestone(count: number) {
  return [5, 10, 20, 30, 50, 75, 100, 150, 200, 250, 300, totalStars].find(
    (n) => n > count && n <= totalStars,
  );
}

const books = import.meta.glob<Letter>('./letters/*.json', { import: 'default' });
export const loadLetter = (month: number) =>
  books['./letters/' + String(month + 1).padStart(2, '0') + '.json']();
export function monthFor(index: number) {
  return chapters.findIndex((c) => index >= c.start && index < c.end);
}
export async function loadDay(index: number): Promise<Day> {
  const month = monthFor(index);
  if (month < 0) throw Error('없는 날짜예요.');
  const book = await loadLetter(month);
  const page = book.days[index - chapters[month].start];
  if (page.id !== index + 1) throw Error('원고 날짜를 확인해 주세요.');
  if (page.targets) {
    const { questions } = await import('./questions');
    const refs = page.targets.map((k) => {
      const row = entriesByKey.get(k);
      if (!row) throw Error('사전에 없는 낱말 ' + k);
      return row;
    });
    return {
      id: page.id,
      name: page.name!,
      speak: page.speak!,
      line: page.line,
      missions: questions(page, refs).map((card, i) => meet(card, page.id, i)),
    };
  }
  const source =
    await sources['./course/' + String(Math.floor(index / 6) + 1).padStart(3, '0') + '.json']();
  const day = source.days[index % 6];
  if (day.id !== index + 1) throw Error('수업 날짜를 확인해 주세요.');
  return {
    ...day,
    line: page.line,
    missions: day.missions.map((card, i) => meet(card, page.id, i)),
  };
}
export function orderMissions(day: Day, below: boolean) {
  const list = day.missions;
  return day.id === 1 && below ? [list[1], list[0], ...list.slice(2)] : list;
}

export type Log = AdultRecord & Mailbox &
  Insights &
  TeenRecord & {
    general?: string[];
    retry?: string[];
    day100Word?: '귀가' | '동물';
    planetV1?: PlanetLog;
    planetName?: PlanetName;
    steps: number[];
    last: number;
    below: boolean;
  };
export function readLog(raw: string | null, calendar = days): Log {
  const empty = { steps: calendar.map(() => 0), last: 0, below: false };
  try {
    const data = JSON.parse(raw ?? 'null');
    if (!Array.isArray(data?.steps)) return empty;
    const steps = calendar.map(({ count }, i) => {
      const n = data.steps[i];
      return Number.isInteger(n) && n >= 0 && n <= count ? n : 0;
    });
    // Logs saved before the correction have no discriminator for the old quiz.
    const day100Word: Log['day100Word'] = data.day100Word === '동물' ? '동물' : '귀가';
    return {
      steps,
      last: Number.isInteger(data.last) && calendar[data.last] ? data.last : 0,
      below: data.below === true,
      ...(steps[99] >= 3 ? { day100Word } : {}),
      ...planetRecord(steps, data.planetV1),
      ...replyRecord(steps, koreaDay(), data.repliesV1),
      ...albumRecord(steps, koreaDay(), data.albumV1, data.repliesV1),
      ...editionRecord(steps, data.editionV1),
      ...favoriteRecord(steps, koreaDay(), data.favoriteV1),
      ...nameRecord(steps, data.planetName),
      ...(Array.isArray(data.retry) && data.retry.length
        ? {
            retry: [
              ...new Set<string>(
                data.retry.filter(
                  (k: unknown) =>
                    typeof k === 'string' &&
                    /^(?:basic|teen|adult|culture|topic|tree)-\d{1,4}-[0-5]$/.test(k),
                ),
              ),
            ],
          }
        : {}),
      ...generalRecord(data.general),
      ...adultRecord(data.adultV1),
      ...cultureRecord(data.cultureV1),
      ...insights(data),
      ...teenRecord(data.teenV1),
    };
  } catch {
    return empty;
  }
}

export function nextDay({ steps, last }: Log, calendar = days) {
  for (let i = 0; i < calendar.length; i++) {
    const day = (last + i) % calendar.length;
    if (steps[day] < calendar[day].count) return day;
  }
  return undefined;
}
