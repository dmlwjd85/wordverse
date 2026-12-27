import { koreaDay } from './studyVisits';

// One first greeting tap and one latest lesson opening per child/day. No content,
// identifiers or individual answer events. Merge offline days in either order.
type Pair = [number, number];
export type FriendVisits = { friendDaysV1?: Record<string, Pair> };
export function friendDays(today: number, ...sources: unknown[]) {
  const result: Record<string, Pair> = {};
  for (const raw of sources) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    for (const [key, pair] of Object.entries(raw)) {
      const day = Number(key);
      if (!Number.isSafeInteger(day) || day <= 0 || String(day) !== key ||
          day > today || day <= today - 366 || !Array.isArray(pair)) continue;
      const valid = (value: unknown): value is number =>
        typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && koreaDay(value) === day;
      const [first, last] = result[key] ?? [0, 0];
      const tap = valid(pair[0]) && (!first || pair[0] < first) ? pair[0] : first;
      const lesson = valid(pair[1]) ? Math.max(pair[1], last) : last;
      if (tap || lesson) result[key] = [tap, lesson];
    }
  }
  return Object.keys(result).length ? { friendDaysV1: result } : {};
}

export function recordFriendEvent(record: FriendVisits, event: 'tap' | 'lesson', now = Date.now()) {
  const day = koreaDay(now);
  const [first, last] = record.friendDaysV1?.[day] ?? [0, 0];
  if (event === 'tap' ? first && first <= now : last >= now || (first && last > first)) return false;
  const pair: Pair = event === 'tap' ? [now, last] : [first, now];
  record.friendDaysV1 = friendDays(day, record.friendDaysV1, { [day]: pair }).friendDaysV1;
  return true;
}
