import { describe, expect, it } from 'vitest';
import { parseCoupon, registerDays, voucherId } from './couponClock';

const day = 86400000;
const now = Date.parse('2026-12-20T00:00:00Z');
const iso = (time: number) => new Date(time).toISOString();
const key = 'NPABCDEFGH23456789';
const bought = (patch = {}) => ({
  channel: 'NP',
  category: voucherId(key),
  days: 30,
  amount: 9900,
  createdAt: iso(now - 40 * day),
  paidAt: iso(now - 40 * day),
  maxUses: 1,
  uses: 0,
  ...patch,
});

describe('coupon clock shared with 비춤 픽쳐북', () => {
  it('counts a purchased coupon from registration, not from payment', () => {
    // 30일권을 결제 40일 뒤에 등록해도 등록한 날부터 30일을 쓴다.
    const used = parseCoupon(key, bought({ uses: 1 }), iso(now - day), now)!;
    expect(used.state).toBe('active');
    expect(used.expiresAt).toBe(iso(now + 29 * day));
    expect(parseCoupon(key, bought({ uses: 1 }), iso(now - 31 * day), now)!.state).toBe('expired');
  });
  it('keeps an unregistered purchase open until its registration deadline', () => {
    const waiting = parseCoupon(key, bought(), '', now)!;
    expect(waiting.state).toBe('issued');
    expect(waiting.expiresAt).toBe('');
    expect(waiting.registerBy).toBe(iso(now - 40 * day + registerDays * day));
    expect(parseCoupon(key, bought({ validUntil: iso(now - 1) }), '', now)!.state).toBe('expired');
    expect(parseCoupon(key, bought({ validUntil: iso(now + 1) }), '', now)!.state).toBe('issued');
  });
  it('still starts a gift coupon when it is registered', () => {
    const gift = 'BMABCDEFGH23456789';
    const fields = {
      channel: 'BM',
      category: voucherId(gift),
      days: 90,
      createdAt: iso(now - 500 * day),
      maxUses: 1,
      uses: 1,
    };
    const used = parseCoupon(gift, fields, iso(now - 10 * day), now)!;
    expect(used.state).toBe('active');
    expect(used.expiresAt).toBe(iso(now + 80 * day));
    expect(used.registerBy).toBe('');
  });
});
