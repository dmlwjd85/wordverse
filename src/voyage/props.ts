// 떠 있거나 땅에 선 볼거리 하나. 건드리면 저마다 뜻에 맞게 움직인다.
import type { Act } from './attractions';
import { frame, frames } from './atlas';
import type { Batch } from './screen';
import { clamp, plus, smooth, type Vec } from './steer';
import type { Theme } from './theme';
import type { Voyage } from './voyage';

export type Prop = {
  art: string;
  act: Act;
  line: string;
  name: string;
  p: Vec;
  w: number; // 긴 쪽의 길이
  flip: boolean;
  seed: number;
  at: number; // 마지막으로 움직인 때
  stands?: boolean; // 땅에 서 있으면 둥실거리지 않는다
  big?: boolean; // 먼 풍경. 누를 수 없다
  dream?: boolean; // 아직 잠든 글자의 그림자
  near2?: number; // 앞을 가릴 때 흩어진 정도
  seen?: { x: number; y: number; z: number; w: number; h: number };
};
type Pose = {
  x: number; y: number; turn: number; w: number; h: number; a: number; mix: number; tint: number[];
  apart: number; many: number; shine: number;
};
const rest = (): Pose => ({ x: 0, y: 0, turn: 0, w: 1, h: 1, a: 1, mix: 0, tint: [1, 1, 1], apart: -1, many: 0, shine: 0 });
const TAU = Math.PI * 2;
export const actTime = 2.1;
/** u는 0에서 1까지. 처음과 끝은 가만히 있는 모습이다. */
export function pose(act: Act, u: number): Pose {
  const o = rest();
  if (u >= 1 || u < 0) return o;
  const arch = Math.sin(Math.PI * u), left = 1 - u;
  const hop = (n: number, high: number) => Math.abs(Math.sin(u * Math.PI * n)) * left * high;
  if (act === 'hop' || act === 'splash') {
    o.y = hop(3, 0.42);
    o.w = 1 + Math.sin(u * 22) * left * 0.12;
    o.h = 1 - Math.sin(u * 22) * left * 0.12;
  } else if (act === 'rise') {
    o.y = smooth(clamp(u / 0.4, 0, 1)) * (1 - smooth(clamp((u - 0.62) / 0.38, 0, 1))) * 1.15;
    o.turn = Math.sin(u * 26) * 0.05 * arch;
  } else if (act === 'drop') {
    const up = smooth(clamp(u / 0.42, 0, 1)), fall = clamp((u - 0.5) / 0.12, 0, 1), after = clamp((u - 0.62) / 0.38, 0, 1);
    o.y = up * (1 - fall * fall) * 1.1;
    const squash = u > 0.62 ? Math.sin(after * 15) * (1 - after) * 0.32 : 0;
    o.h = 1 - Math.max(0, squash) + (u > 0.5 && u < 0.62 ? 0.16 : 0);
    o.w = 1 + Math.max(0, squash);
  } else if (act === 'zoom') {
    o.x = Math.sin(u * TAU) * 1.5;
    o.turn = -Math.cos(u * TAU) * 0.16 * arch;
  } else if (act === 'spin') {
    const c = Math.cos(smooth(u) * TAU * 3);
    o.w = Math.sign(c || 1) * Math.max(0.12, Math.abs(c));
    o.y = arch * 0.12;
  } else if (act === 'roll') {
    o.x = Math.sin(u * TAU) * 0.95;
    o.turn = -o.x * 3.3;
    o.y = Math.abs(Math.sin(u * TAU * 2)) * 0.08;
  } else if (act === 'swing') o.turn = Math.sin(u * TAU * 2.5) * left * 0.42;
  else if (act === 'shake') {
    o.x = Math.sin(u * 62) * left * 0.09;
    o.turn = Math.sin(u * 47) * left * 0.09;
  } else if (act === 'grow') o.w = o.h = 1 + smooth(clamp(u / 0.35, 0, 1)) * (1 - smooth(clamp((u - 0.65) / 0.35, 0, 1))) * 0.85;
  else if (act === 'shrink') o.w = o.h = 1 - arch * 0.72;
  else if (act === 'split') o.apart = arch * 0.42;
  else if (act === 'join') {
    o.apart = u < 0.38 ? smooth(1 - u / 0.38) * 0.55 : 0;
    o.shine = u > 0.38 ? 1 - (u - 0.38) / 0.62 : 0;
    o.w = o.h = u > 0.38 ? 1 + Math.sin((u - 0.38) * 26) * (1 - u) * 0.14 : 1;
  } else if (act === 'vanish') {
    o.a = u < 0.25 ? 1 - u / 0.25 : u < 0.7 ? 0 : (u - 0.7) / 0.3;
    o.y = u > 0.7 ? hop(4, 0.5) : 0;
  } else if (act === 'flash') {
    o.shine = Math.abs(Math.sin(u * Math.PI * 3)) * left;
    o.w = o.h = 1 + o.shine * 0.08;
  } else if (act === 'many') o.many = arch;
  else if (act === 'cool') {
    o.mix = arch * 0.42;
    o.tint = [0.72, 0.92, 1];
    o.x = Math.sin(u * 70) * arch * 0.04;
  } else if (act === 'heat') {
    o.mix = arch * 0.32;
    o.tint = [1, 0.62, 0.32];
    o.h = 1 + Math.sin(u * 30) * arch * 0.06;
    o.shine = arch * 0.5;
  } else if (act === 'sink') {
    o.y = -arch * 0.85;
    o.turn = Math.sin(u * 12) * 0.12 * arch;
    o.a = 1 - arch * 0.5;
  } else if (act === 'long') o.h = 1 + arch * 0.85;
  else if (act === 'wide') o.w = 1 + smooth(clamp(u / 0.3, 0, 1)) * (1 - smooth(clamp((u - 0.7) / 0.3, 0, 1))) * 0.62;
  else if (act === 'heavy') {
    const slam = clamp((u - 0.22) / 0.78, 0, 1);
    o.y = u < 0.22 ? Math.sin((u / 0.22) * Math.PI) * 0.55 : 0;
    if (u > 0.22) {
      o.h = 1 - Math.exp(-slam * 5) * Math.cos(slam * 24) * 0.38;
      o.w = 2 - o.h;
    }
  } else if (act === 'dance') {
    o.turn = Math.sin(u * TAU * 3) * 0.24 * Math.min(1, left * 3);
    o.y = Math.abs(Math.sin(u * TAU * 3)) * 0.16 * Math.min(1, left * 3);
    o.w = Math.sin(u * TAU * 1.5) < 0 ? -1 : 1;
  } else if (act === 'crash') {
    o.x = u < 0.16 ? -Math.sin((u / 0.16) * Math.PI) * 0.6 : Math.sin(u * 80) * left * 0.07;
    o.turn = Math.sin(u * 40) * left * 0.12;
    o.shine = u > 0.13 && u < 0.4 ? 1 - (u - 0.13) / 0.27 : 0;
  } else o.h = 1 + Math.sin(u * TAU * 2) * 0.05 * arch;
  return o;
}
/** 움직임에 어울리는 흩날림과 소리. */
export const feel: Record<Act, { bits: Theme; sound: string }> = {
  hop: { bits: 'star', sound: 'boing' }, splash: { bits: 'water', sound: 'splash' }, rise: { bits: 'sky', sound: 'rise' },
  drop: { bits: 'star', sound: 'drop' }, zoom: { bits: 'light', sound: 'zoom' }, spin: { bits: 'candy', sound: 'whirl' },
  roll: { bits: 'star', sound: 'thump' }, swing: { bits: 'leaf', sound: 'puff' }, shake: { bits: 'star', sound: 'knock' },
  grow: { bits: 'bloom', sound: 'rise' }, shrink: { bits: 'star', sound: 'drop' }, split: { bits: 'star', sound: 'crack' },
  join: { bits: 'light', sound: 'click' }, vanish: { bits: 'star', sound: 'magic' }, flash: { bits: 'light', sound: 'bell' },
  many: { bits: 'candy', sound: 'candies' }, cool: { bits: 'snow', sound: 'letter' }, heat: { bits: 'light', sound: 'sizzle' },
  sink: { bits: 'water', sound: 'sink' }, long: { bits: 'leaf', sound: 'rise' }, wide: { bits: 'star', sound: 'open' },
  heavy: { bits: 'star', sound: 'slam' }, dance: { bits: 'song', sound: 'friend' }, calm: { bits: 'heart', sound: 'hum' },
  crash: { bits: 'star', sound: 'crash' },
};
const missing = new Set<string>();
export const known = (art: string) => {
  if (frames[art]) return art;
  missing.add(art);
  return 'r_shroom';
};
export function play(sea: Voyage, o: Prop, loud = true) {
  if (sea.now - o.at < 0.5) return;
  o.at = sea.now;
  const { bits, sound } = feel[o.act];
  if (loud) sea.sounds.sound(sound);
  const up = sea.view.up;
  sea.burst(plus(o.p, up, o.act === 'splash' ? o.w * 0.35 : 0), bits, loud ? 20 : 9, loud ? 6 : 4);
}
export function draw(sea: Voyage, o: Prop, solid: Batch, glow: Batch, fade: number, scale = 1) {
  if (o.big && !frames[o.art]) return;
  const e = sea.view, t = sea.now, art = known(o.art), box = frames[art], n = frame(art);
  const long = Math.max(box[2], box[3]);
  let w = ((o.w * box[2]) / long) * scale, h = ((o.w * box[3]) / long) * scale;
  const m = pose(o.act, (t - o.at) / actTime);
  const drift = o.stands || o.big ? 0 : Math.sin(t * 0.7 + o.seed * 40) * 0.35;
  const lean = (o.stands ? Math.sin(t * 1.1 + o.seed * 30) * 0.018 : Math.sin(t * 0.5 + o.seed * 20) * 0.05) + m.turn;
  const flip = (m.w < 0) !== o.flip ? 10 : 0;
  w *= Math.abs(m.w);
  h *= m.h;
  // 땅에 선 것은 발이 움직이지 않게 가운데를 맞춘다.
  const foot = o.stands ? (h - ((o.w * box[3]) / long) * scale) / 2 : 0;
  const p = plus(plus(plus(o.p, e.right, m.x * o.w), [0, 1, 0], m.y * o.w + foot), e.up, drift);
  const s = sea.at(p);
  o.seen = { x: s[0], y: s[1], z: s[2], w: (sea.scale(s[2]) * w) / 2, h: (sea.scale(s[2]) * h) / 2 };
  if (o.dream) {
    solid.add(...p, lean, w, h, n, flip, 0.2, 0.22, 0.46, fade * 0.6, 1);
    return;
  }
  const a = fade * m.a, [r, g, b] = m.tint, k = m.shine * 0.5;
  const mix = Math.max(m.mix, k), tr = k > m.mix ? 1 : r, tg = k > m.mix ? 0.97 : g, tb = k > m.mix ? 0.8 : b;
  const paint = (q: Vec, kind: number, size = 1, alpha = a) =>
    solid.add(...q, lean, w * size, h * size, n, kind + flip, mix ? tr : 1, mix ? tg : 1, mix ? tb : 1, alpha, mix);
  if (m.apart >= 0 && m.apart > 0.01) {
    paint(plus(p, e.right, -m.apart * o.w), 4);
    paint(plus(p, e.right, m.apart * o.w), 5);
  } else {
    if (m.many > 0.05)
      for (let i = 0; i < 6; i++) {
        const c = (i / 6) * TAU + t * 1.5;
        paint(plus(plus(plus(p, e.right, Math.cos(c) * o.w * 0.8 * m.many), e.up, Math.sin(c) * o.w * 0.62 * m.many), e.forward, 0.3), 0, 0.42);
      }
    paint(p, 0);
  }
  if (o.big) return;
  const shine = 0.34 + m.shine * 0.66;
  glow.add(...plus(p, e.forward, 0.5), 0, o.w * scale * (1.7 + m.shine), o.w * scale * (1.7 + m.shine), 0, 1, 1, 0.82, 0.52, shine * a);
}
/** 화면에 그려진 자리를 눌렀는지. 가까운 것이 먼저다. */
export function pick(list: Prop[], x: number, y: number, reach: number) {
  let best: Prop | undefined;
  for (const o of list) {
    const s = o.seen;
    if (!s || o.big || o.dream || s.z < 2) continue;
    if (Math.abs(s.x - x) < Math.max(reach, s.w) && Math.abs(s.y - y) < Math.max(reach, s.h) && (!best || s.z < best.seen!.z)) best = o;
  }
  return best;
}
export const ahead = (sea: Voyage, p: Vec) => {
  const { pos, forward } = sea.view;
  const x = p[0] - pos[0], y = p[1] - pos[1], z = p[2] - pos[2];
  return { d: Math.sqrt(x*x + y*y + z*z), z: x*forward[0] + y*forward[1] + z*forward[2] };
};
