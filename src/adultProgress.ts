import { adultCalendar, conceptKey } from './generalTerms';

// Versioned slots are keyed by the word and its roots, never by colour or the
// currently selected day. Combining offline journals preserves independent wins.
export type AdultRecord = { adultV1?: Record<string, number> };
export const fullDay = 0b111111;
export function adultRecord(...inputs: unknown[]): AdultRecord {
  const adultV1: Record<string, number> = {};
  for (const raw of inputs) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    for (const term of adultCalendar) {
      const key = conceptKey(term);
      const value = (raw as Record<string, unknown>)[key];
      if (typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= fullDay)
        adultV1[key] = (adultV1[key] ?? 0) | value;
    }
  }
  return Object.keys(adultV1).length ? { adultV1 } : {};
}
export function adultStatus(log: AdultRecord & { general?: string[] }) {
  const learned = new Set(log.general);
  const masks = adultCalendar.map((term) => {
    const key = conceptKey(term);
    return (log.adultV1?.[key] ?? 0) | Number(learned.has(key));
  });
  const completed = masks.filter((mask) => mask === fullDay).length;
  const next = masks.findIndex((mask) => mask !== fullDay);
  return { masks, completed, next, finished: next < 0 };
}
export function countAnswers(mask: number) {
  return mask.toString(2).replaceAll('0', '').length;
}
