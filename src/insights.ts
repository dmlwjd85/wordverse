import { malbitKey } from './malbitKeys';

import { koreaDay, visitDays, type Visits } from './studyVisits';
export type Insights = Visits & {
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
  const visits = visitDays(koreaDay(), ...logs);
  const roots = new Set<string>();
  const contextV1: Record<string, number> = {};
  for (const log of logs) {
    if (Array.isArray(log.openedV1))
      for (const ch of log.openedV1)
        if (typeof ch === 'string' && /^\p{Script=Han}$/u.test(ch)) roots.add(malbitKey('', ch));
    if (!log.contextV1 || typeof log.contextV1 !== 'object' || Array.isArray(log.contextV1))
      continue;
    for (const [key, flag] of Object.entries(log.contextV1))
      if (
        /^(0|[1-9]\d{0,2})$/.test(key) &&
        +key < 365 &&
        Number.isInteger(flag) &&
        flag > 0 &&
        flag <= 7
      )
        contextV1[key] = (contextV1[key] ?? 0) | flag;
  }
  return {
    ...(visits.length ? {studyDaysV1:visits} : {}),
    ...(roots.size ? { openedV1: [...roots] } : {}),
    ...(Object.keys(contextV1).length ? { contextV1 } : {}),
  };
}

export function rememberRoot(log: Insights, root: string) {
  const key = malbitKey('', root);
  const list = (log.openedV1 ??= []);
  if (list.includes(key)) return false;
  list.push(key);
  return true;
}
