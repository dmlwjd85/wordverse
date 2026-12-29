import { malbitKey } from './malbitKeys';
import { friendDays, type FriendVisits } from './friendVisits';
import { replyDays, type ReplyStats } from './replyStats';

import { mergeJourney, type Journey } from './journey';
import { transferHistory, type Transfers } from './transfer';
import { firstWindow, koreaDay, visitDays, type Visits } from './studyVisits';
export type Insights = Visits & FriendVisits & ReplyStats & Journey & Transfers & {
  piecesV1?: Record<string, number>;
  echoV1?: Record<string, number>;
  openedV1?: string[];
  contextV1?: Record<string, number>;
};

export const hintUsed = 1,
  missed = 2,
  solved = 4;
export function noteAttempt(log: Insights, day: number, flag: number) {
  const marks = (log.contextV1 ??= {});
  marks[day] = (marks[day] ?? 0) | flag;
}

export function insights(...logs: Insights[]): Insights {
  const today = koreaDay();
  const visits = visitDays(today, ...logs);
  const start = firstWindow(today, ...logs.flatMap(log => [log.studyStartV1, log.studyDaysV1]));
  const app = firstWindow(today, ...logs.map(log => log.appDaysV1));
  const roots = new Set<string>();
  const merged: Insights = friendDays(today, ...logs.map(log => log.friendDaysV1));
  Object.assign(merged,mergeJourney(today,...logs));
  Object.assign(merged,transferHistory(today,...logs));
  Object.assign(merged, replyDays(today, ...logs.map(log => log.replyDaysV1)));
  for (const log of logs) {
    if (Array.isArray(log.openedV1))
      for (const ch of log.openedV1)
        if (typeof ch === 'string' && /^\p{Script=Han}$/u.test(ch)) roots.add(malbitKey('', ch));
    // Union the six page tiles and the first answers seen on separate devices.
    // A conflict (both answers recorded) is never counted as independent success.
    for (const [field, max] of [
      ['contextV1', 7],
      ['piecesV1', 63],
      ['echoV1', 3],
    ] as const) {
      const data = log[field];
      if (!data || typeof data !== 'object' || Array.isArray(data)) continue;
      for (const [key, flag] of Object.entries(data)) {
        if (
          /^(0|[1-9]\d{0,2})$/.test(key) &&
          +key < 365 &&
          Number.isInteger(flag) &&
          flag > 0 &&
          flag <= max
        ) {
          const result = (merged[field] ??= {});
          result[key] = (result[key] ?? 0) | flag;
        }
      }
    }
  }
  if (visits.length) merged.studyDaysV1 = visits;
  if (start.length) merged.studyStartV1 = start;
  if (app.length) merged.appDaysV1 = app;
  if (roots.size) merged.openedV1 = [...roots];
  return merged;
}

export function rememberRoot(log: Insights, root: string) {
  const key = malbitKey('', root);
  const list = (log.openedV1 ??= []);
  if (list.includes(key)) return false;
  list.push(key);
  return true;
}
