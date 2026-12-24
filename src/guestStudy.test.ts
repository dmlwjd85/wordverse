import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { reach, recorder } from './guestStudy';
import { closeGuest, guestKey, setMeasuring } from './lib/guestKey';

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
    removeItem: (k: string) => data.delete(k),
  });
  vi.useFakeTimers();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it('keeps the furthest free regular day and distinguishes a sample', () => {
  expect(reach([6, 6, 2], 1, false)).toEqual({ day: 3, done: 2 });
  expect(reach([6, 6, 2], 1, true)).toEqual({ day: 0, done: 0 });
  expect(reach(Array(130).fill(6), 1, false)).toEqual({ day: 99, done: 99 });
});
it('does not count mere visits, repeated answers or a signed-out return after registration', async () => {
  const write = vi.fn(async () => {});
  const note = recorder(write);
  expect(guestKey()).toBeUndefined();
  await Promise.all([note(0, 0), note(0, 0), note(1, 0), note(1, 1), note(0, 0)]);
  const id = guestKey()!.id;
  expect(id).toMatch(/^[0-9a-f]{48}$/);
  expect(write.mock.calls).toEqual([
    [id, 0, 0, true],
    [id, 1, 0, false],
    [id, 1, 1, false],
  ]);
  vi.advanceTimersByTime(46000);
  await note(0, 0);
  expect(write).toHaveBeenLastCalledWith(id, 1, 1, false);
  closeGuest(id);
  await note(2, 1);
  expect(write).toHaveBeenCalledTimes(4);
  vi.advanceTimersByTime(31 * 86400000);
  expect(guestKey(true)!.id).not.toBe(id);
});
it('respects opt-out, GPC and unavailable storage', async () => {
  const write = vi.fn(async () => {});
  const note = recorder(write);
  setMeasuring(false);
  await note(1, 0);
  setMeasuring(true);
  vi.stubGlobal('navigator', { globalPrivacyControl: true });
  await note(2, 0);
  vi.stubGlobal('navigator', { doNotTrack: '1' });
  await note(2, 0);
  vi.stubGlobal('navigator', {});
  vi.stubGlobal('localStorage', undefined);
  await note(1, 0);
  expect(write).not.toHaveBeenCalled();
});

it('backs off on a rejected write and resumes without blocking the lesson', async () => {
  const write = vi.fn(async () => {
    throw Error('offline');
  });
  const note = recorder(write);
  await note(1, 0);
  const attempts = write.mock.calls.length;
  await note(2, 1);
  expect(write).toHaveBeenCalledTimes(attempts);
  expect(guestKey()?.sent).toBe(0);
  vi.advanceTimersByTime(61000);
  await note(2, 1);
  expect(write.mock.calls.length).toBeGreaterThan(attempts);
});
