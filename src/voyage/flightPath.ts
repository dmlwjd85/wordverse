import type { Cargo } from './boatPhysics';

export const stops = ['수', '상', '중'] as const;
export type Stop = (typeof stops)[number];
export type Point = { x: number; y: number };
export function skyLayout(w: number, h: number) {
  // The same coordinates drive both the visible planets and the input targets.
  const span = Math.min(w * 0.31, h * 0.49);
  const r = Math.min(w * 0.151, h * 0.177);
  const y = h * 0.335;
  return {
    수: { x: w * 0.5, y, r },
    상: { x: w * 0.5 - span, y: y + h * 0.172, r: r * 0.62 },
    중: { x: w * 0.5 + span, y: y + h * 0.09, r: r * 0.64 },
  };
}
type Sky = ReturnType<typeof skyLayout>;
export function homePosition(w: number, h: number) {
  return { x: w * 0.47, y: h * 0.735 };
}
export function closest(map: Sky, p: Point, extra: number) {
  let best: Stop | undefined,
    gap = Infinity;
  for (const key of stops) {
    const spot = map[key],
      d = Math.hypot(spot.x - p.x, spot.y - p.y) - spot.r;
    if (d <= extra && d < gap) {
      best = key;
      gap = d;
    }
  }
  return best;
}
export function moveTo(p: Point, target: Point, dt: number, speed: number) {
  const x = target.x - p.x,
    y = target.y - p.y;
  const rate = Math.min(1, (dt * speed) / Math.max(0.001, Math.hypot(x, y)));
  return { x: p.x + rate * x, y: p.y + rate * y };
}
export function rescueCue(state: Cargo) {
  if (state.loads.length < 2) return 'load';
  // Move only the highlighted parcel. Cycle to the next one if it is already at the limit.
  const moment = state.loads.reduce<number>((sum, x) => sum + x, 0);
  if (moment) {
    const at = state.loads.at(-1)!;
    const desired = Math.max(-1, Math.min(1, at - moment));
    if (desired === at) return 'select';
    return desired === 0 ? 'center' : desired < 0 ? 'left' : 'right';
  }
  if (!state.sail) return 'sail';
  if (!state.wind) return 'wind';
  return state.wind === 2 ? 'jump' : 'go';
}
export const keyFor = (end: Stop) => (end === '상' ? '수상/물' : end === '중' ? '수중/물' : undefined);
