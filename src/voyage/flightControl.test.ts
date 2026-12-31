import { describe, expect, it } from 'vitest';
import { FlightPace } from './flightPace';
import { newCraft, step, still, steerTurn } from './steer';

describe('연속 조종과 도트 비행선', () => {
  it.each([30, 60, 90, 120])('reverses a sustained turn within 100ms at %i Hz without whipping the camera', (hz) => {
    const craft = newCraft([0, 0, 0]),
      input = still(),
      dt = 1 / hz;
    for (const direction of [1, -1, 1, -1]) {
      input.side = direction;
      let reversed = Infinity;
      for (let i = 1; i <= hz; i++) {
        const yaw = craft.yaw;
        step(craft, input, dt, 600, { turn: 1.6, speed: 1 }, true);
        if ((craft.yaw - yaw) * direction > 0) reversed = Math.min(reversed, i * dt);
        expect(Math.abs(craft.yaw - yaw)).toBeLessThanOrEqual(1.1 * dt + 1e-9);
        expect(Math.abs(craft.bank)).toBeLessThanOrEqual(0.055);
      }
      expect(reversed).toBeLessThan(0.1);
    }
  });
  it('keeps neutral damping and the old control curve outside free flight', () => {
    const craft = newCraft([0, 0, 0]),
      input = still();
    input.side = 1;
    step(craft, input, 0.016, 600);
    expect(craft.turn).toBeCloseTo(0.95 * (1 - Math.exp(-4.5 * 0.016)), 9);
    expect(steerTurn(-0.8, 0, 0.016)).toBeCloseTo(-0.8 * Math.exp(-4.5 * 0.016), 9);
  });
  it('does not grow buffers while the thumb is steering, then restores the pixel grid', () => {
    const p = new FlightPace(true);
    for (let i = 0; i < 800; i++) p.sample(16, true);
    expect(p.scale).toBe(0.5);
    p.sample(16);
    expect(p.scale).toBe(0.75);
  });
  it('keeps the full cadence with headroom, and never reuses a stale background on a mode change or resize', () => {
    const p = new FlightPace(true);
    let now = 0;
    for (let i = 0; i < 200; i++) {
      p.sample(16);
      expect(p.drawWorld((now += 16), true)).toBe(true);
    }
    for (let i = 0; i < 24; i++) p.sample(40);
    p.resetWorld();
    expect(p.drawWorld((now += 16), true)).toBe(true);
    expect(p.drawWorld((now += 16), true)).toBe(false);
    expect(p.drawWorld((now += 16), true)).toBe(true);
    expect(p.drawWorld((now += 16), false)).toBe(true);
    expect(p.drawWorld((now += 16), true)).toBe(true);
    p.resetWorld();
    expect(p.drawWorld((now += 16), true)).toBe(true);
    expect(p.drawWorld((now += 101), true)).toBe(true);
    for (let i = 0; i < 900; i++) p.sample(16);
    expect(p.scale).toBe(1);
    for (let i = 0; i < 16; i++) expect(p.drawWorld((now += 16), true)).toBe(true);
  });
});
