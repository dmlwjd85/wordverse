import { adultStatus } from './adultProgress';
import { days, type Log } from './expedition';
import { teenStatus, teenSteps } from './teenSchedule';

// 놀이터 코인. 로그인한 아이가 하루 수업을 처음으로 끝까지 마치면 하나를 받는다.
// 회원 문서의 coinsV1에 받은 수(got)와 쓴 수(used)를 따로 적는다. 비춤 어휘는 got만,
// 놀이터(picbook의 src/lib/coins.ts)는 used만 늘리므로 두 앱이 서로의 값을 덮어쓰지 않는다.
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

/** 끝까지 마친 하루 수업의 수. 기본편, 청소년편, 성인편, 성인 교양편을 모두 센다. */
export function lessonsDone(log: Log) {
  return (
    days.filter((day, i) => log.steps[i] === day.count).length +
    teenStatus(log).steps.filter((n) => n === teenSteps).length +
    adultStatus(log).completed +
    adultStatus(log, true).completed
  );
}
/** 저장된 기록보다 새로 마친 수업의 수. 복습이나 다시 보낸 저장은 0이다. */
export const coinsEarned = (before: Log, after: Log) =>
  Math.max(0, lessonsDone(after) - lessonsDone(before));
