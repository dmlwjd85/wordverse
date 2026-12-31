import { describe, expect, it } from 'vitest';
import { challengeStep, won, type Attempt, type Ledger, type Command } from './challenge';
import type { GameId } from './games';

const attempt = (game: GameId, n: number, level: Attempt['level'] = 1): Attempt => ({
  game,
  ticket: String(n).padStart(36, '0'),
  level,
});
function account() {
  const book: Ledger = {};
  let balance = 0;
  return (day: number, cmd?: Command) => {
    const result = challengeStep(book, day, cmd);
    if (result.write) book[result.write.game] = result.write;
    balance += result.delta;
    return { ...result, balance };
  };
}
describe('글자별 놀이동산', () => {
  it('아이와 게임별로 도전권을 나누고 재시도, 중복 지급, 뒤늦은 결과를 막는다', () => {
    const a = account(),
      b = account();
    const t = attempt('bubble', 1, 2),
      other = attempt('bubble', 2, 3),
      rail = attempt('rail', 3);
    expect(a(110, t).entry).toMatchObject(t);
    expect(a(110, t).write).toBeUndefined();
    expect(a(110, other).entry).toBeUndefined();
    expect(b(110, other).entry).toMatchObject(other);
    expect(a(110, rail).entry).toMatchObject(rail);
    expect(() => a(110, { ...other, result: { score: 10 } })).toThrow();
    expect(() => a(110, { ...t, level: 3, result: { score: 10 } })).toThrow();
    const cmd = { ...t, result: { score: 4 } };
    expect(a(110, cmd).delta).toBe(2);
    expect(a(110, cmd).balance).toBe(2);
    expect(a(110, { ...rail, result: { score: 1, total: 5 } }).balance).toBe(3);
    expect(a(110, other).entry).toBeUndefined();
    expect(b(110).balance).toBe(0);
    expect(a(111).today).toEqual({});
    expect(a(111, other).entry).toMatchObject(other);
    expect(() => a(111, cmd)).toThrow();
  });
  it('한국 자정을 넘겨 완주하면 어제 시작한 회차로 정산한다', () => {
    const a = account(),
      t = attempt('race', 4, 3);
    a(100, t);
    expect(a(101, { ...t, result: { score: 73, first: true } })).toMatchObject({ balance: 3, today: {} });
    expect(a(101, attempt('race', 5)).entry?.day).toBe(101);
  });
  it('실패한 도전 뒤의 연습 점수를 입금할 수 없다', () => {
    const a = account(),
      t = attempt('echo', 1);
    a(140, t);
    expect(a(140, { ...t, result: { score: 0 } }).entry?.paid).toBe(0);
    expect(a(140, { ...t, result: { score: 10 } }).balance).toBe(0);
    expect(a(140, attempt('echo', 2)).entry).toBeUndefined();
  });
  it('네 게임의 난이도에 맞는 목표를 검사한다', () => {
    expect(won('rail', 2, { score: 4, total: 8 })).toBe(false);
    expect(won('rail', 2, { score: 5, total: 8 })).toBe(true);
    expect(won('rail', 3, { score: 7, total: 8 })).toBe(false);
    expect(won('rail', 3, { score: 5, total: 5 })).toBe(true);
    expect(won('race', 2, { score: 90 })).toBe(true);
    expect(won('race', 3, { score: 70, first: false })).toBe(false);
    expect(won('echo', 3, { score: 6 })).toBe(false);
    expect(won('echo', 3, { score: 7 })).toBe(true);
    expect(won('bubble', 3, { score: 7 })).toBe(false);
    expect(won('bubble', 3, { score: 8 })).toBe(true);
    expect(won('bubble', 1, { score: 0 })).toBe(false);
    expect(won('race', 1, { score: NaN })).toBe(false);
  });
});
