// Days since the Unix epoch at midnight in Korea. Keep attendance out of the rank rules.
export const koreaDay = (time = Date.now()) => Math.floor((time + 9 * 3600000) / 86400000);
export type Visits = { studyDaysV1?: number[]; studyStartV1?: number[]; appDaysV1?: number[] };

// Keep the original baseline even after the rolling streak history expires.
// An earlier offline start can change the target dates, so retain all days to D100.
export function firstWindow(today: number, ...lists: unknown[]) {
  const days = new Set<number>();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const value of list)
      if (Number.isSafeInteger(value) && value > 0 && value <= today) days.add(value);
  }
  const sorted = [...days].sort((a, b) => a - b);
  return sorted.filter(day => day <= sorted[0] + 100);
}
export function visitApp(record: Visits, today = koreaDay()) {
  const dates = firstWindow(today, record.appDaysV1);
  if (dates.includes(today) || (dates.length && today > dates[0] + 100)) return false;
  record.appDaysV1 = [...dates, today];
  return true;
}
export function visitDays(today: number, ...records: Visits[]) {
  const days = new Set<number>();
  for (const { studyDaysV1: list } of records) {
    if (!Array.isArray(list)) continue;
    for (const value of list)
      if (Number.isSafeInteger(value) && value <= today && value > today - 366) days.add(value);
  }
  return [...days].sort((a, b) => a - b);
}
export function visitLesson(record: Visits, today = koreaDay()) {
  const dates = visitDays(today, record);
  if (dates.includes(today)) return false;
  record.studyStartV1 = firstWindow(today, record.studyStartV1, record.studyDaysV1, [today]);
  record.studyDaysV1 = [...dates, today];
  return true;
}
export function streak(record: Visits, today = koreaDay()) {
  const dates = new Set(visitDays(today, record));
  // Yesterday's streak stays visible until the current day is over.
  let day = dates.has(today) ? today : today - 1;
  let count = 0;
  while (dates.has(day--)) count++;
  return count;
}
