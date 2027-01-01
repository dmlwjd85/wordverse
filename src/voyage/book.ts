import { todayStops, type Journal } from './journal';
import { readTour, combineTours, type Tour } from './tour';
import { mergeRoads, readRoads, type Roads } from './roads';
// 비춤 우주의 놀이 기록 한 권. 두 기기에서 따로 논 것을 잃지 않고 합친다.
import { readCourses, type Courses } from './course';
import { readWorkshop } from './plans';
import { newYard, noTune, readYard, spentOn, stats, type Yard } from './fleet';

export type Book = {
  journal: Journal;
  cargo: string[];
  tour: Tour;
  roads: Roads;
  courses: Courses;
  workshop: string[];
  subsea: number; // 영구 진행도. 0 설계도 → 1, 2 화물 → 3 귀항 → 4 운행
  candies: number; // 지금까지 모은 별사탕
  tail: number;
  finds: string[]; // 볼거리 도감
  friends: string[];
  best: Record<string, number>; // 미니게임 기록
  yard: Yard;
  mark?: string; // 마지막으로 저장한 때의 표. 같은 저장을 두 번 더하지 않게 한다
};
/** 낮을수록 좋은 기록. */
export const lower = new Set(['race']);
export const newBook = (): Book => ({ journal: [], cargo: [], tour: readTour(null), roads: {}, courses: readCourses(null), workshop: [], subsea: 0, candies: 0, tail: 0, finds: [], friends: [], best: {}, yard: newYard() });

const whole = (v: unknown, max = 1e9) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0);
const names = (v: unknown) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length < 40))].sort().slice(0, 800) : [];
const sorted = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
/** 망가졌거나 다른 판에서 온 기록이어도 읽을 수 있는 것만 가지런히 읽는다. */
export function readBook(stored: unknown): Book {
  let raw: Partial<Record<keyof Book, unknown>> = {};
  try {
    const o: unknown = typeof stored === 'string' ? JSON.parse(stored) : stored;
    if (o && typeof o === 'object') raw = o;
  } catch {
    /* 빈 기록으로 시작한다. */
  }
  const best: Record<string, number> = {};
  if (raw.best && typeof raw.best === 'object')
    for (const [k, v] of Object.entries(raw.best).slice(0, 20)) if (typeof v === 'number' && Number.isFinite(v) && v >= 0) best[k] = v;
  const yard = readYard(JSON.stringify(raw.yard ?? {}));
  yard.opened = [...new Set(yard.opened)].sort();
  yard.miss = sorted(yard.miss);
  yard.fuel = Math.round(yard.fuel * 1000) / 1000;
  return {
    journal: todayStops(raw.journal),
    cargo: names(raw.cargo),
    tour: readTour(raw.tour),
    roads: readRoads(raw.roads),
    courses: readCourses(raw.courses),
    workshop: readWorkshop(raw.workshop),
    subsea: typeof raw.subsea === 'number' && Number.isInteger(raw.subsea) && raw.subsea <= 4 ? whole(raw.subsea) : 0,
    candies: whole(raw.candies), tail: whole(raw.tail, 99), finds: names(raw.finds), friends: names(raw.friends), best: sorted(best), yard,
    ...(typeof raw.mark === 'string' ? { mark: raw.mark.slice(0, 40) } : {}),
  };
}
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export const sameBook = (a: Book, b: Book) => same({ ...a, mark: '' }, { ...b, mark: '' });
export const writeBook = (b: Book, mark: string) => JSON.stringify({ v: 1, ...b, mark });

/**
 * 세 권을 견주어 합친다. mine은 이 기기, theirs는 계정, base는 둘이 마지막으로 같았던 때.
 * 모은 것은 늘어난 만큼 더하고, 도감과 부품은 둘 다 살리고, 고른 것은 이 기기에서 바꾼 것만 옮긴다.
 */
export function mergeBook(mine: Book, base: Book, theirs: Book): Book {
  const more = (a: number, b: number, c: number) => c + Math.max(0, a - b);
  const pick = <T>(a: T, b: T, c: T) => (same(a, b) ? c : a);
  const both = (a: string[], b: string[]) => [...new Set([...a, ...b])].sort();
  const m = mine.yard, b = base.yard, t = theirs.yard;
  const best = { ...theirs.best };
  for (const [k, v] of Object.entries(mine.best)) best[k] = best[k] === undefined ? v : lower.has(k) ? Math.min(best[k], v) : Math.max(best[k], v);
  const yard = newYard();
  yard.ship = pick(m.ship, b.ship, t.ship);
  // 연료는 쓰고 채운 만큼만 옮긴다.
  yard.fuel = Math.max(0, Math.min(1, t.fuel + (m.fuel - b.fuel)));
  yard.charged = more(m.charged, b.charged, t.charged);
  yard.opened = both(t.opened, m.opened);
  for (const id of both(Object.keys(t.tune), Object.keys(m.tune))) {
    yard.tune[id] = noTune();
    for (const { id: s } of stats) yard.tune[id][s] = Math.max(m.tune[id]?.[s] ?? 0, t.tune[id]?.[s] ?? 0);
  }
  // 같은 부품을 두 기기에서 샀더라도 값은 한 번만 치른다.
  yard.spent = spentOn(yard.tune);
  for (const id of both(Object.keys(t.gear), Object.keys(m.gear))) {
    const g = pick(m.gear[id] ?? 0, b.gear[id] ?? 0, t.gear[id] ?? 0);
    if (g) yard.gear[id] = g;
  }
  for (const id of both(Object.keys(t.look), Object.keys(m.look))) {
    const l = pick(m.look[id], b.look[id], t.look[id]);
    if (l) yard.look[id] = l;
  }
  for (const k of both(Object.keys(t.miss), Object.keys(m.miss))) {
    const n = pick(m.miss[k] ?? 0, b.miss[k] ?? 0, t.miss[k] ?? 0);
    if (n > 0) yard.miss[k] = n;
  }
  return readBook({
    journal: todayStops([...mine.journal, ...theirs.journal]),
    cargo: both(mine.cargo, theirs.cargo),
    tour: combineTours(mine.tour, theirs.tour),
    roads: mergeRoads(mine.roads, base.roads, theirs.roads),
    courses: mine.courses.map((course,i) => pick(course,base.courses[i],theirs.courses[i])),
    workshop: both(mine.workshop, theirs.workshop),
    subsea: Math.max(mine.subsea, theirs.subsea, base.subsea),
    candies: more(mine.candies, base.candies, theirs.candies), tail: pick(mine.tail, base.tail, theirs.tail),
    finds: both(theirs.finds, mine.finds), friends: both(theirs.friends, mine.friends), best, yard,
  });
}
