import { adultStatus, fullDay } from './adultProgress';
import { days, type Log } from './expedition';
import { teenStatus, teenSteps } from './teenSchedule';

// 놀이터 코인. 로그인한 아이가 하루 수업을 처음으로 끝까지 마치면 하나를 받는다.
// wordverseV1.<아이 ID>.coinsV1에 적립한다. 예전 가족 잔액은 놀이터에서 배분한다.
export const coinField = 'coinsV1';
export type Coins = { added: number; have: number };

const count = (value: unknown) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : 0;
export function coinsGot(raw: unknown) {
  return count((raw as { got?: unknown } | undefined)?.got);
}
export function coinsLeft(raw: unknown) {
  return Math.max(0, coinsGot(raw) - count((raw as { used?: unknown } | undefined)?.used));
}

// Keep the course as well as the day number. A single sync can award several lessons.
function completed(log: Log) {
  const keys: string[] = [];
  const collect = (track: string, steps: number[], goal: number) =>
    steps.forEach((n, i) => { if (n === goal) keys.push(track + (i + 1)); });
  days.forEach((day, i) => { if (log.steps[i] === day.count) keys.push('b' + (i + 1)); });
  collect('t', teenStatus(log).steps, teenSteps);
  collect('a', adultStatus(log).masks, fullDay);
  collect('c', adultStatus(log, true).masks, fullDay);
  return keys;
}
export const lessonsDone = (log: Log) => completed(log).length;
export function rewardedLessons(before: Log, after: Log) {
  const seen = new Set(completed(before));
  const done = completed(after);
  return done.filter(key => !seen.has(key)).slice(0, Math.max(0, done.length - seen.size));
}
