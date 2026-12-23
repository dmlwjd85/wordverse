// Days since the Unix epoch at midnight in Korea. Keep attendance out of the rank rules.
export const koreaDay = (time = Date.now()) => Math.floor((time + 9 * 3600000) / 86400000);
export type Visits = { studyDaysV1?: number[] };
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
