import { describe, expect, it } from 'vitest';
import { capacity, floating, type Cargo, type Slot } from './boatPhysics';
import { closest, homePosition, keyFor, moveTo, rescueCue, skyLayout, stops } from './flightPath';

describe('first flight', () => {
  it('shares the hit targets with the drawn planets at all aspect ratios', () => {
    for (const [w, h] of [
      [320, 210],
      [390, 580],
      [280, 400],
      [568, 220],
      [1120, 470],
      [1400, 700],
    ]) {
      const map = skyLayout(w, h);
      const origin = homePosition(w, h);
      expect(closest(map, origin, 0)).toBeUndefined();
      for (const stop of stops) {
        const { x, y, r } = map[stop];
        expect(Math.min(x, w - x, y, h - y)).toBeGreaterThanOrEqual(r);
        expect(closest(map, map[stop], 0)).toEqual(stop);
        let p = origin;
        for (let i = 0; i < 120; i++) p = moveTo(p, map[stop], 1 / 60, Math.max(w, h));
        expect(p).toEqual({ x, y });
      }
    }
  });
  it('keeps both water readings distinct', () => {
    expect(keyFor('상')).toBe('수상/물');
    expect(keyFor('중')).toBe('수중/물');
    expect(keyFor('수')).toBeUndefined();
  });
  it('can rescue the boat from every arrangement of parcels, sail and wind without a reset', () => {
    for (let n = 0; n <= capacity; n++) {
      for (let i = 0; i < 3 ** n; i++) {
        const loads = Array.from({ length: n }, (_, j) => ((Math.floor(i / 3 ** j) % 3) - 1) as Slot);
        for (const sail of [false, true])
          for (const wind of [0, 1, 2]) {
            const state: Cargo = { loads: [...loads], sail, wind };
            for (let step = 0; step < 20; step++) {
              const cue = rescueCue(state);
              if (cue === 'jump' || cue === 'go') break;
              if (cue === 'select') state.loads.push(state.loads.shift()!);
              else if (cue === 'load') state.loads.push(0);
              else if (cue === 'wind') state.wind = 1;
              else if (cue === 'sail') state.sail = true;
              else state.loads[state.loads.length - 1] = ({ left: -1, center: 0, right: 1 } as const)[cue];
            }
            expect(rescueCue(state)).toBe(wind === 2 ? 'jump' : 'go');
            expect(floating(state).slope).toBe(0);
            expect(state.loads.length).toBe(Math.max(2, n));
            expect(state.sail).toBe(true);
            expect(floating(state).speed).toBeGreaterThan(0);
          }
      }
    }
  });
});
