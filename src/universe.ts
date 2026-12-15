import { neighbors, type Sense } from './lexicon';
import type { Word } from './words';

export type Point = { x: number; y: number };
export type View = Point & { r: number };
export type Route = { word: Word; to: Sense };
export type Box = Point & { halfWidth: number; halfHeight: number };
export const overlaps = (a: Box, b: Box) =>
  Math.abs(a.x - b.x) < a.halfWidth + b.halfWidth &&
  Math.abs(a.y - b.y) < a.halfHeight + b.halfHeight;

// One coordinate per sound in the wide view. Only the chosen meaning gets
// bright paths in the foreground. Keep homophones available in the picker.
export function routesFrom(s: Sense, previous?: Word, learned?: ReadonlySet<Word>) {
  const options = neighbors(s, learned);
  if (options.length > 1 && options[0].word === previous && s.id !== '중속')
    options.push(options.shift()!);
  return options.filter((r, i) => options.findIndex((a) => a.to.char === r.to.char) === i);
}

export function framing(w: number, h: number, picture: boolean) {
  const phone = w <= 590;
  const top = phone ? 110 : 83,
    bottom = h - (phone ? 105 : 123);
  const span = bottom - top;
  const r = Math.max(42, Math.min(w * 0.135, span * 0.159, 135));
  const focus = { x: w / 2, y: (top + bottom) / 2 - (phone ? 1 : 8), r };
  const dx = phone ? w * 0.305 : Math.min(w * 0.298, Math.max(w * 0.177, 2.35 * r));
  const dy = span * (phone ? 0.256 : 0.231);
  const slots = [
    [-1, -1.04, 0.51],
    [1.02, -0.93, 0.465],
    [-1.02, 0.83, 0.435],
    [phone ? 1.05 : 0.94, 1.02, 0.405],
  ].map(([a, b, k]) => ({ x: focus.x + dx * a, y: focus.y + dy * b, r: Math.max(24, r * k) }));
  if (w >= 900) {
    slots.push({ x: w * 0.832, y: focus.y - 12, r: Math.max(25, r * 0.365) });
    if (!picture) slots.push({ x: w * 0.158, y: focus.y + 4, r: Math.max(24, r * 0.34) });
  }
  const mystery = phone
    ? { x: w / 2, y: bottom - 52, r: 22 }
    : { x: w * 0.916, y: bottom - 80, r: Math.min(37, Math.max(23, r * 0.32)) };
  const width = phone ? Math.min(w * 0.33, span * 0.26) : Math.min(w * 0.215, span * 0.345);
  const scene = picture
    ? {
        x: phone ? w / 2 : w * 0.14,
        y: phone ? focus.y - dy * 1.15 : focus.y,
        halfWidth: width / 2,
        halfHeight: width * 0.244,
      }
    : undefined;
  return { focus, slots, mystery, scene, top, bottom, phone, w };
}
export type Framing = ReturnType<typeof framing>;

// A few real second hops stay readable even when the phone is too small
// to show every name. Look for free space extending away from each planet.
export function branches(
  frame: Framing,
  s: Sense,
  routes: Route[],
  count: number,
  learned?: ReadonlySet<Word>,
) {
  const { focus, slots, scene, mystery, top, bottom, phone, w } = frame;
  const sites = slots.slice(0, count);
  const blocked: Box[] = [
    { ...focus, halfWidth: focus.r + 46, halfHeight: focus.r + 6 },
    { x: focus.x, y: focus.y + focus.r + 24, halfWidth: 78, halfHeight: 19 },
    { x: 0, y: top, halfWidth: 195, halfHeight: 49 },
    { x: w, y: top, halfWidth: 138, halfHeight: 49 },
  ];
  if (scene) blocked.push(scene);
  for (const v of [...sites, mystery]) {
    blocked.push({ ...v, halfWidth: v.r + 5, halfHeight: v.r + 4 });
    blocked.push({
      x: v.x,
      y: v.y + v.r + 18,
      halfWidth: phone ? 30 : 65,
      halfHeight: w <= 740 && !phone ? 29 : 18,
    });
  }
  const used = new Set([s.char, ...routes.map((r) => r.to.char)]);
  const next: { from: View; route: Route; view: View }[] = [];
  for (let turn = 0; turn < (phone || w < 950 ? 1 : 2); turn++) {
    for (const [i, from] of sites.entries()) {
      if (!routes[i]) continue;
      const route = neighbors(routes[i].to, learned).find((r) => !used.has(r.to.char));
      if (!route) continue;
      const angle = Math.atan2(from.y - focus.y, from.x - focus.x);
      const length = from.r + (phone ? 60 : Math.min(w * 0.083, 123));
      for (const offset of [0, 0.64, -0.64, 1.24, -1.24, 1.94, -1.94]) {
        const x = from.x + Math.cos(angle + offset) * length,
          y = from.y + Math.sin(angle + offset) * length;
        const box = { x, y, halfWidth: 27, halfHeight: 27 };
        if (
          x < 30 ||
          x > w - 30 ||
          y < top + 28 ||
          y > bottom - 23 ||
          blocked.some((b) => overlaps(b, box))
        )
          continue;
        const view = { x, y, r: phone ? 16 : Math.min(23, from.r * 0.48 + 3) };
        next.push({ from, route, view });
        blocked.push(box);
        used.add(route.to.char);
        break;
      }
    }
  }
  return { sites, blocked, next };
}

export function project(
  cloud: number[][],
  frame: Framing,
  yaw: number,
  pitch: number,
  wide: boolean,
) {
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const { top, bottom, w } = frame;
  return cloud.map(([a, b, c]) => {
    const x = a * cy + c * sy,
      d = c * cy - a * sy,
      y = b * cp - d * sp,
      z = b * sp + d * cp;
    // Perspective followed by a wide-angle projection spreads the dense
    // core while keeping the outermost points within reach on rotation.
    const lens = (wide ? 2.65 : 3.35) / (1 - z * 0.48);
    const depth = Math.max(0, Math.min(1, 0.5 + z * 0.64));
    return {
      x: w / 2 + (w / 2 - 26) * Math.tanh(lens * x),
      y: (top + bottom) / 2 + ((bottom - top) / 2 - 22) * Math.tanh(lens * y),
      depth,
    };
  });
}
