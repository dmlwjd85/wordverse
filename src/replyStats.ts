import { koreaDay } from './studyVisits';

// One bit per fact, merged across a child's devices, independent of the D100 window.
export const appOpen = 1, offered = 2, sent = 4, exercise = 8;
export type ReplyStats = { replyDaysV1?: Record<string, number> };
export function firstOffer(days: Record<string, number>) {
  // Positive integer keys are enumerated in ascending order.
  return Number(Object.keys(days).find(day => days[day] & offered));
}
export function replyDays(today: number, ...sources: unknown[]): ReplyStats {
  const result: Record<string,number> = {};
  for (const source of sources) {
    if (!source || typeof source !== 'object' || Array.isArray(source)) continue;
    for (const [key,value] of Object.entries(source)) {
      const day = Number(key);
      if (String(day)!==key || !Number.isSafeInteger(day) || day<1 || day>today ||
          !Number.isInteger(value) || value<1 || value>15) continue;
      result[day] = (result[day] ?? 0) | value;
    }
  }
  const first = firstOffer(result);
  // Keep the original comparison and a bounded buffer for delayed offline uploads.
  for (const key of Object.keys(result)) {
    const day = Number(key);
    if (day <= today - 366 && day !== first && day !== first+1) delete result[day];
  }
  return Object.keys(result).length ? {replyDaysV1:result} : {};
}
export function markReplyDay(log: ReplyStats, flag: number, day=koreaDay()) {
  const days = log.replyDaysV1 ??= {};
  const before = days[day] ?? 0;
  const after = before | appOpen | flag | (flag & sent ? offered : 0);
  if (before === after) return false;
  days[day] = after;
  return true;
}

export function replyGroups() {
  const group = () => ({ eligible:0, app:0, study:0, pending:0 });
  return { yes:group(), no:group() };
}
export function compareReplies(groups: Map<string, ReturnType<typeof replyGroups>>,
  record: ReplyStats, today: number) {
  const days = replyDays(today,record.replyDaysV1).replyDaysV1;
  if (!days) return;
  const first = firstOffer(days);
  if (!first) return;
  const month = new Date(first*86400000).toISOString().slice(0,7);
  for (const key of ['',month]) {
    const totals = groups.get(key) ?? replyGroups();
    groups.set(key,totals);
    const group = days[first] & sent ? totals.yes : totals.no;
    if (first+1 >= today) {group.pending++; continue;}
    group.eligible++;
    const next = days[first+1] ?? 0;
    if (next & appOpen) group.app++;
    if (next & exercise) group.study++;
  }
}
