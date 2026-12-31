import { describe, expect, it } from 'vitest';
import { FlightPace, rasterSize, toMap } from './flightPace';
import { Batch, type Eye } from './screen';
import { contactFraction } from './steer';

describe('나의 우주 · 비행 지연', () => {
  it('reacts to a run of missed frames and waits for sustained recovery', () => {
    const p = new FlightPace(true);
    expect(p.scale).toBe(0.5);
    for (const ms of [350, 16, 16, 16, 2500, 17]) p.sample(ms);
    expect(p.scale).toBe(0.5);
    for (const ms of [76, 89]) p.sample(ms);
    expect(p.sparse).toBe(true);
    const scale = p.scale;
    for (let i = 0; i < 80; i++) p.sample(16);
    expect(p.scale).toBe(scale);
    for (let i = 0; i < 1600; i++) p.sample(16);
    expect(p.scale).toBe(1);
    expect(p.sparse).toBe(false);
    for (let i = 0; i < 100; i++) p.sample(260);
    expect(p.scale).toBeGreaterThan(0);
  });
  it('keeps the same field of view in vertical and horizontal layouts', () => {
    expect(rasterSize(780, 1688, 0.5)).toEqual([390, 844]);
    expect(rasterSize(1688, 780, 0.5)).toEqual([844, 390]);
    const [w, h] = rasterSize(7680, 4320, 1);
    expect(w * h).toBeLessThanOrEqual(3604000);
    expect(w / h).toBeCloseTo(16 / 9, 2);
  });
  it('maps a finger on the same planet at landscape zoom and full size', () => {
    const dots = [2338, 1080];
    expect(toMap(422, 195, { width: 844, height: 390 }, dots)).toEqual([1169, 540]);
    expect(toMap(584.5, 270, { width: 1169, height: 540 }, dots)).toEqual([1169, 540]);
  });
  it('rejects only offscreen billboards, including after turning the camera', () => {
    const eye: Eye = { pos: [0, 0, 0], right: [1, 0, 0], up: [0, 1, 0], forward: [0, 0, -1], fov: Math.PI / 2 };
    const b = new Batch(4);
    b.reset(eye, 0.5);
    b.add(8, 0, -10, 0, 1, 1, 0, 0);
    b.add(0, 15, -10, 0, 2, 2, 0, 0);
    b.add(0, 0, 1, 0, 1, 1, 0, 0);
    expect(b.count).toBe(0);
    b.add(5.6, 0, -10, Math.PI / 4, 2, 2, 0, 0);
    b.add(0, 0, -10, 0, 1, 1, 0, 0);
    expect(b.count).toBe(2);
    b.reset({ ...eye, forward: [1, 0, 0], right: [0, 0, 1] }, 2);
    b.add(10, 0, -14, 0, 1, 1, 0, 0);
    expect(b.count).toBe(1);
  });
  it('responds on the crossing frame, including boosted fly-throughs and glancing contact', () => {
    expect(contactFraction([0, 0, 5], [0, 0, -1], 4.85)).toBeCloseTo(0.15);
    expect(contactFraction([0, 0, 7], [0, 0, -14], 3)).toBeCloseTo(4 / 14);
    expect(contactFraction([-3, 3, 0], [6, 0, 0], 3)).toBe(0.5);
    expect(contactFraction([-3, 3.01, 0], [6, 0, 0], 3)).toBeUndefined();
    expect(contactFraction([1, 0, 0], [0, 0, 0], 3)).toBe(0);
    expect(contactFraction([0, 0, 4], [0, 0, 1], 3)).toBeUndefined();
    expect(contactFraction([0, 0, 4], [0, 0, 0], 3)).toBeUndefined();
  });
});
