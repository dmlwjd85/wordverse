import { koreaDay } from '../studyVisits';

// Keep the first meaning encountered on each planet, in arrival order, for one Korean day.
export type Journal = [string, number][];
export function todayStops(input: unknown, now = Date.now()): Journal {
  if (!Array.isArray(input)) return [];
  const day = koreaDay(now);
  const stops: Journal = [];
  for (const entry of input) {
    if (!Array.isArray(entry)) continue;
    const [pair, at] = entry;
    if (typeof pair === 'string' && /^[가-힣]\p{Script=Han}?$/u.test(pair) && Number.isSafeInteger(at) && koreaDay(at) === day)
      stops.push([pair, at]);
  }
  stops.sort(([a, t], [b, u]) => t - u || (a < b ? -1 : a > b ? 1 : 0));
  const seen = new Set<string>();
  return stops.filter(([pair]) => !seen.has(pair[0]) && seen.add(pair[0])).slice(0, 460);
}

// The last planet on a card becomes the first on the next. No broken paths.
export function pagesOf<T>(list: T[]) {
  const pages: T[][] = [];
  for (let i = 0; i < list.length; i += 8) {
    pages.push(list.slice(i, i + 9));
    if (i + 9 >= list.length) break;
  }
  return pages;
}
