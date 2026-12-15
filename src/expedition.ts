import { adultRecord, type AdultRecord } from './adultProgress';
import { generalRecord } from './generalTerms';
import { places } from './places';
import { findSense, parts, trees, type Sense } from './lexicon';
import { words, type Word } from './words';
import type { Letter, yearIndex } from './year';

export type Card = {
  target: string;
  view: string;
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
function meet(card: Card): Mission {
  if (!Object.hasOwn(places, card.view)) throw Error('장면을 확인해 주세요. ' + card.view);
  return { ...card, word: card.target.split('/')[0], stars: targetStars(card.target) };
}

const course = __SCHEDULE__.targets;
const targetMap = new Map(
  [...new Set(course.flat())].map((target) => [target, targetStars(target)]),
);
export const totalStars = new Set([...targetMap.values()].flat().map((s) => s.id)).size;
export function earnedFrom(log: Log) {
  const stars = new Set<Sense>();
  const rows = new Set<Word>();
  const learned = new Set<string>();
  for (const [day, count] of log.steps.entries()) {
    if (!count) continue;
    const targets =
      day === 0 && log.below ? [course[0][1], course[0][0], ...course[0].slice(2)] : course[day];
    for (const target of targets.slice(0, count)) {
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
      missions: questions(page, refs).map(meet),
    };
  }
  const source =
    await sources['./course/' + String(Math.floor(index / 6) + 1).padStart(3, '0') + '.json']();
  const day = source.days[index % 6];
  if (day.id !== index + 1) throw Error('수업 날짜를 확인해 주세요.');
  return { ...day, line: page.line, missions: day.missions.map(meet) };
}
export function orderMissions(day: Day, below: boolean) {
  const list = day.missions;
  return day.id === 1 && below ? [list[1], list[0], ...list.slice(2)] : list;
}

export type Log = AdultRecord & {
  general?: string[];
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
    return {
      steps,
      last: Number.isInteger(data.last) && calendar[data.last] ? data.last : 0,
      below: data.below === true,
      ...generalRecord(data.general),
      ...adultRecord(data.adultV1),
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
