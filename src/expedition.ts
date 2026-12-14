import { places } from './places';
import { findSense, parts, trees, type Sense } from './lexicon';
import { words } from './words';
import type { buildSchedule } from './schedule';

type Card = {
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
export type Day = { id: number; name: string; speak: string; missions: Mission[] };
type Source = { days: (Omit<Day, 'missions'> & { missions: Card[] })[] };

declare const __SCHEDULE__: ReturnType<typeof buildSchedule>;
export const { days, regions, firstLesson } = __SCHEDULE__;
const sources = import.meta.glob<Source>('./course/*.json', { import: 'default' });
export const entriesByKey = new Map(words.map((row) => [row[0] + '/' + row[1], row]));
function meet(card: Card): Mission {
  const word = card.target.split('/')[0];
  const row = entriesByKey.get(card.target);
  if (!row && !trees.includes(word)) throw Error('뜻을 확인해 주세요. ' + card.target);
  if (!Object.hasOwn(places, card.view)) throw Error('장면을 확인해 주세요. ' + card.view);
  const stars = row ? parts(row) : [findSense('수나무')];
  if (word === '상록수') stars.push(findSense('상늘'));
  return { ...card, word, stars };
}

// Each import covers at most six days. The module cache is reused by the
// map and word trail. A stale response cannot replace a newer child's lesson.
export async function loadDay(index: number): Promise<Day> {
  const { region, offset } = days[index];
  const source = await sources['./course/' + String(region + 1).padStart(3, '0') + '.json']();
  const day = source.days[offset];
  if (day.id !== index + 1) throw Error('탐험 날짜를 확인해 주세요.');
  return { ...day, missions: day.missions.map(meet) };
}
export function orderMissions(day: Day, below: boolean) {
  const list = day.missions;
  return day.id === 1 && below ? [list[1], list[0], ...list.slice(2)] : list;
}

export type Log = { steps: number[]; last: number; below: boolean };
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
