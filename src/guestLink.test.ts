import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { carrySample, linkedStudy, pendingStudy, sameStudy } from './guestLink';
import { completed, guestBook, journal, saveGuest } from './journal';

function memory() {
  const rows = new Map<string, string>();
  return {
    getItem: (k: string) => rows.get(k) ?? null,
    setItem: (k: string, v: string) => rows.set(k, v),
    removeItem: (k: string) => rows.delete(k),
  };
}
beforeEach(() => {
  vi.stubGlobal('localStorage', memory());
  vi.stubGlobal('sessionStorage', memory());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const sample = journal({
  week: { steps: [2] },
  stars: { found: ['수물', '상위', '중속'] },
  updatedAt: 50,
});
const record = journal({
  week: { steps: [6, 3], contextV1: { 0: 5 }, echoV1: { 0: 1 }, piecesV1: { 0: 1 } },
  updatedAt: 90,
});

it('keeps a requested sample separate from earlier device progress', () => {
  saveGuest(record);
  expect(carrySample(record)).toBe(false);
  expect(carrySample(sample)).toBe(true);
  const claim = pendingStudy()!;
  expect(claim).toEqual({ source: 'sample', book: sample });
  expect(guestBook()).toEqual(record);
  linkedStudy(claim);
  expect(pendingStudy()).toEqual({ source: 'device', book: record });
  expect(guestBook()).toEqual(record);
});
it('rejects a stale claim, preserves the complete snapshot, and offers new answers only', () => {
  saveGuest(sample);
  const stale = pendingStudy()!;
  saveGuest(record);
  expect(sameStudy(stale)).toBe(false);
  linkedStudy(stale);
  const fresh = pendingStudy()!;
  expect(fresh.book).toEqual(record);
  linkedStudy(fresh);
  expect(pendingStudy()).toBeUndefined();
  saveGuest({ ...record, updatedAt: 100, week: { ...record.week, last: 1 } });
  expect(pendingStudy()).toBeUndefined();
  const next = journal(record);
  next.week.steps[1] = 4;
  saveGuest(next);
  expect(completed(pendingStudy()!.book)).toBe(10);
});
it('does not carry a sample to another tab or reuse stale sample data', () => {
  vi.useFakeTimers();
  const tab = sessionStorage;
  expect(carrySample(sample)).toBe(true);
  vi.stubGlobal('sessionStorage', memory());
  expect(pendingStudy()).toBeUndefined();
  vi.stubGlobal('sessionStorage', tab);
  vi.advanceTimersByTime(3600001);
  expect(pendingStudy()).toBeUndefined();
});
it('handles disabled session storage without losing regular guest work', () => {
  saveGuest(record);
  vi.stubGlobal('sessionStorage', undefined);
  expect(carrySample(sample)).toBe(false);
  expect(pendingStudy()?.book).toEqual(record);
});
