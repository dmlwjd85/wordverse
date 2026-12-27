import { describe, expect, it } from 'vitest';
import { combine, journal, parseFamily } from './journal';
import { resetDelay, resetAt } from './memberReset';
import { markRetry } from './answers';

const joined = '2026-12-15T14:00:00+09:00';
const due = new Date(resetAt).toISOString();
describe('12월 15일 비춤 회원 초기화', () => {
  it('한국 시각 14시 이상 15시 미만에 가입한 회원만 15시부터 한 번 적용한다', () => {
    expect(resetDelay(joined, '2026-12-15T14:59:59+09:00', false)).toBe(1000);
    expect(resetDelay(joined, due, false)).toBe(0);
    expect(resetDelay('2026-12-15T05:59:59.999Z', due, false)).toBe(0);
    expect(resetDelay(joined, '2026-12-17T00:00:00Z', true)).toBeUndefined();
    for (const other of [
      undefined,
      'invalid',
      '2026-12-15T04:59:59.999Z',
      due,
      '2026-12-16T05:10:00Z',
    ])
      expect(resetDelay(other, due, false)).toBeUndefined();
    expect(resetDelay(joined, 'invalid', false)).toBeUndefined();
  });
  it('진도와 수집 기록은 비우고 이름과 행성, 초기화 후 새 기록은 보존한다', () => {
    const old = journal({
      week: { steps: [6], adultV1: { '초안/草案': 63 }, general: ['초안/草案'] },
      treasures: ['강풍/세다'],
      stars: { rare: true, loop: true },
      updatedAt: 9999,
    });
    const fresh = journal({ afterReset: true });
    expect(combine(old, fresh)).toEqual(fresh);
    expect(combine(fresh, old)).toEqual(fresh);
    const id = 'f'.repeat(32);
    fresh.week.steps[0] = 1;
    const profile = { name: '하늘', planet: 1, createdAt: 10, book: old, bookV2: fresh };
    expect(parseFamily({ wordverseV1: { [id]: profile } }).children).toEqual([
      { id, name: '하늘', planet: 1, createdAt: 10, balance: 0, book: fresh },
    ]);
    expect(combine(old, fresh).week.steps[0]).toBe(1);
  });
  it('오답 재도전은 다시 접속해도 남고, 맞힌 뒤 사라진다', () => {
    const original = journal();
    markRetry(original.week, 'basic-0-0', true);
    const copy = journal(JSON.parse(JSON.stringify(original)));
    expect(copy.week.retry).toEqual(['basic-0-0']);
    markRetry(copy.week, 'basic-0-0', false);
    expect(combine(original, copy).week.retry).toBeUndefined();
  });
});
