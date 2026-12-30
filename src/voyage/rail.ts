// 놀이공원 열차의 철길과 달리기. 순수 계산만 한다.
import { clamp, cross, minus, plus, size, unit, type Vec } from './steer';

export type Rail = { p: Vec[]; gap: number; len: number };
const curve = (a: Vec, b: Vec, c: Vec, d: Vec, t: number): Vec => {
  const t2 = t * t, t3 = t2 * t;
  return [0, 1, 2].map((i) =>
    0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t2 + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t3)) as Vec;
};
/** 몇 개의 점을 부드럽게 잇고, 같은 간격으로 다시 끊는다. */
export function layRail(points: Vec[], gap = 1.5, smoothing = 46): Rail {
  const fine: Vec[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(points.length - 1, i + 2)];
    const n = Math.max(8, Math.ceil(size(minus(c, b)) / 1.2));
    for (let k = 0; k < n; k++) fine.push(curve(a, b, c, d, k / n));
  }
  fine.push([...points.at(-1)!]);
  let len = 0;
  const far = fine.map((p, i) => (len += i ? size(minus(p, fine[i - 1])) : 0));
  const count = Math.max(2, Math.round(len / gap)), p: Vec[] = [];
  for (let i = 0, k = 0; i <= count; i++) {
    const s = (i / count) * len;
    while (k < far.length - 2 && far[k + 1] < s) k++;
    const u = clamp((s - far[k]) / Math.max(1e-6, far[k + 1] - far[k]), 0, 1);
    p.push(plus(fine[k], minus(fine[k + 1], fine[k]), u));
  }
  // 급한 굽이를 완만하게 편다. 양 끝은 역이라 움직이지 않는다.
  for (let turn = 0; turn < smoothing; turn++) {
    let last = p[0];
    for (let i = 1; i < p.length - 1; i++) {
      const now = p[i], next = p[i + 1];
      p[i] = [0, 1, 2].map((k) => (last[k] + now[k] * 2 + next[k]) / 4) as Vec;
      last = now;
    }
  }
  let real = 0;
  for (let i = 1; i < p.length; i++) real += size(minus(p[i], p[i - 1]));
  return { p, gap: real / count, len: real };
}
/** 철길을 따라 s만큼 간 자리. 끝을 넘으면 마지막 방향으로 곧게 이어진다. */
export function railAt(r: Rail, s: number): Vec {
  const last = r.p.length - 1, u = s / r.gap;
  const i = clamp(Math.floor(u), 0, last - 1);
  return plus(r.p[i], minus(r.p[i + 1], r.p[i]), u - i);
}
export function railWay(r: Rail, s: number): Vec {
  return unit(minus(railAt(r, s + 1.2), railAt(r, s - 1.2)));
}
/** 진행 방향을 보고 선 오른쪽과 위쪽. */
export function railFrame(r: Rail, s: number) {
  const way = railWay(r, s);
  const right = unit(cross(way, [0, 1, 0]));
  return { way, right, up: cross(right, way) };
}

const room = 15; // 철길이 별에서 떨어지는 거리
/** 별에서 별까지 가는 길. 언덕과 굽이를 넣고 다른 별은 비켜 간다. */
export function plotRail(from: Vec, heading: Vec, to: Vec, landing: Vec, stars: Vec[], seed: number, least = 190): Vec[] {
  const flat = (v: Vec): Vec => { const f = unit([v[0], 0, v[2]]); return Math.hypot(v[0], v[2]) < 1e-3 ? [0, 0, -1] : f; };
  const go = flat(heading), come = flat(landing);
  const right = unit(cross(go, [0, 1, 0]));
  // 앞에 있는 별을 오른쪽으로 비켜 나간다.
  const out1 = plus(plus(from, go, 13), right, 5.5), out2 = plus(plus(plus(from, go, 36), right, 13), [0, 1, 0], -5);
  const in2 = plus(plus(to, come, -58), [0, 1, 0], 7), in1 = plus(plus(to, come, -24), [0, 1, 0], 0.6);
  const line = minus(in2, out2), d = size(line);
  const across = unit(cross(size([line[0], 0, line[2]]) < 1e-3 ? go : line, [0, 1, 0]));
  const spare = Math.max(0, least - d) * 0.5, side = seed % 2 ? 1 : -1;
  const n = 4, mid: Vec[] = [];
  for (let i = 1; i <= n; i++) {
    const u = i / (n + 1), bow = Math.sin(u * Math.PI);
    let p = plus(plus(out2, line, u), across, side * bow * (spare * 0.82 + 10) + Math.sin(i * 2.1 + seed) * 7);
    p = plus(p, [0, 1, 0], (i % 2 ? 8 : -6.5) * (0.75 + 0.5 * Math.abs(Math.sin(seed * 1.7 + i))));
    mid.push(p);
  }
  for (let turn = 0; turn < 4; turn++)
    for (let i = 0; i < mid.length; i++)
      for (const s of stars) {
        const gap = minus(mid[i], s), r = size(gap);
        if (r < room) mid[i] = plus(mid[i], r < 0.5 ? across : unit(gap), room - r + 0.5);
      }
  return [[...from], out1, out2, ...mid, in2, in1, [...to]];
}
/** 비탈에서는 빨라지고 오르막에서는 느려진다. 역이 가까우면 스르르 멈춘다. */
export function rollOn(v: number, slope: number, left: number, dt: number, wish = 19) {
  // 가파른 오르막에서는 체인이 끌어 올려 주듯 일정한 빠르기를 지킨다.
  const next = Math.max(v + (-slope * 21 + (wish - v) * 0.75) * dt, Math.min(9.5, v + 12 * dt));
  const stop = Math.sqrt(Math.max(0, 2 * 8.5 * (left - 0.3))) + 0.35;
  return clamp(Math.min(next, stop), 0.35, 46);
}
/** 철길 아래에 깔리는 땅의 높이. 철길의 오르내림보다 완만하게 흐른다. */
export function groundLine(r: Rail, drop = 8, soft = 26) {
  const n = Math.round(soft / r.gap), out: number[] = [];
  let sum = 0;
  const y = (i: number) => r.p[clamp(i, 0, r.p.length - 1)][1];
  for (let i = -n; i <= n; i++) sum += y(i);
  for (let i = 0; i < r.p.length; i++) {
    // 철길이 가장 낮게 내려와도 땅에 묻히지 않게 한다.
    out.push(Math.min(sum / (2 * n + 1) - drop, y(i) - 3.2));
    sum += y(i + n + 1) - y(i - n);
  }
  for (let turn = 0; turn < 3; turn++) for (let i = 1; i < out.length - 1; i++) out[i] = Math.min(out[i], (out[i - 1] + out[i] * 2 + out[i + 1]) / 4 + 0.02);
  return out;
}
export const nearestOnRail = (r: Rail, p: Vec) => {
  let best = 0, top = 1e9;
  r.p.forEach((q, i) => { const d = size(minus(q, p)); if (d < top) { top = d; best = i; } });
  return { s: best * r.gap, d: top };
};
