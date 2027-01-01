import { describe, expect, it } from 'vitest';
import { cameraTime, pan, steady } from './comfort';
import { newCraft, nearAngle, step, still } from './steer';
import { FlightPace } from './flightPace';

describe('smooth flight', () => {
  it('takes the short arc at the seam and budgets time even for a vertical move', () => {
    const from = { yaw: Math.PI - 0.02, pitch: 0 };
    expect(cameraTime(from, { yaw: -Math.PI + 0.02, pitch: 0 })).toBeLessThan(0.1);
    expect(cameraTime(from, { ...from, pitch: 1 })).toBeGreaterThan(3);
    expect([pan(-0.5), pan(0.2), pan(0.5), pan(0.8), pan(1.1)]).toEqual([
      0,
      expect.closeTo(0.125),
      0.5,
      expect.closeTo(0.875),
      1,
    ]);
  });

  it.each([30, 60, 90, 120])('limits pan rate and settles by docking at %i Hz', (hz) => {
    const dt = 1 / hz;
    for (const end of [
      { yaw: Math.PI, pitch: -0.4 },
      { yaw: -1.45, pitch: 1.2 },
      { yaw: 0.01, pitch: -1.2 },
    ]) {
      const c = newCraft([0, 0, 0]);
      const n = Math.ceil(Math.max(1.5, cameraTime(c, end)) * hz);
      for (let i = 1; i <= n; i++) {
        const { yaw, pitch } = c;
        const u = pan(i / n);
        steady(c, end.yaw * u, end.pitch * u, dt);
        expect(Math.abs(c.yaw - yaw)).toBeLessThanOrEqual(0.63 * dt + 1e-9);
        expect(Math.abs(c.pitch - pitch)).toBeLessThanOrEqual(0.34 * dt + 1e-9);
      }
      expect(Math.abs(nearAngle(c.yaw, end.yaw) - c.yaw)).toBeLessThan(0.065);
      expect(Math.abs(end.pitch - c.pitch)).toBeLessThan(0.045);
    }
  });

  it.each([30, 60, 120])('keeps forward speed and steadies the horizon during a hard turn at %i Hz', (hz) => {
    const c = newCraft([0, 0, 0]),
      straight = newCraft([0, 0, 0]);
    const dt = 1 / hz;
    for (let i = 0; i < hz; i++) {
      const { yaw, pitch } = c;
      step(c, { ...still(), hold: true, x: 1, y: -1 }, dt, 640, { turn: 2, speed: 1 }, true);
      expect(c.yaw - yaw).toBeLessThanOrEqual(0.76 * dt + 1e-9);
      expect(pitch - c.pitch).toBeLessThanOrEqual(0.44 * dt + 1e-9);
      step(straight, { ...still(), ahead: 1 }, dt, 640, { turn: 1, speed: 1 }, true);
    }
    expect(straight.vel[2]).toBeCloseTo(-24 * (1 - Math.exp(-2.6)), 6);
  });

  it('does not hold back a recovered renderer just because the buffer is smaller', () => {
    const p = new FlightPace(true);
    for (let i = 0; i < 6; i++) p.sample(40, true, 32);
    expect(p.sparse).toBe(true);
    for (let i = 0; i < 12; i++) p.sample(16, true, 9);
    p.resetWorld();
    expect([0, 16, 33].map((t) => p.drawWorld(t, true))).toEqual([true, false, true]);
    for (let i = 0; i < 120; i++) p.sample(16, true, 9);
    expect([1000, 1017, 1034].map((t) => p.drawWorld(t, true))).toEqual([true, true, true]);
  });
});
