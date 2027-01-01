import type { RailView } from './skyway';
import { WayArt } from './wayArt';
// 별에서 별로 달리는 놀이공원 열차. 철길과 땅을 놓고 양옆에 그 구역의 풍경을 세운다.
import { floors, frame, frames } from './atlas';
import { ahead, draw, pick, play, type Prop } from './props';
import { groundLine, layRail, plotRail, railAt, railFrame, rollOn, type Rail } from './rail';
import type { Batch } from './screen';
import { clamp, minus, plus, size, smooth, type Vec } from './steer';
import type { Voyage } from './voyage';
import type { Zone } from './zones';

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
const mixed = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);
/** 부드러운 언덕. */
const swell = (x: number, y: number, seed: number) =>
  Math.sin(x * 0.071 + seed) * Math.cos(y * 0.083 - seed * 1.7) + 0.5 * Math.sin(x * 0.17 - y * 0.11 + seed * 2.3) + 0.25 * Math.sin(x * 0.31 + y * 0.27 + seed);

export type Way = { road?: string; level?: number; launch?: Vec; from: Vec; heading: Vec; to: Vec; landing: Vec; stars: Vec[]; zone: Zone; seed: number; rich: number; lanes?: number; least?: number; plain?: boolean };
type Item = Prop & { s: number; met?: boolean };
export class Leg {
  rail: Rail;
  zone: Zone;
  s = 0;
  v = 3;
  readonly lanes: number;
  private floor: number[];
  private readonly finish: number;
  private seed: number;
  private landed: boolean; // 땅이 있는 구역인지
  private items: Item[] = [];
  private gates: { s: number; done: boolean }[] = [];
  private sweets: { s: number; up: number; side: number; eaten: boolean }[] = [];
  private ways?: WayArt;
  mesh: Float32Array;
  constructor(way: Way) {
    this.zone = way.zone;
    this.seed = way.seed;
    this.lanes = way.lanes ?? 1;
    this.landed = way.zone.name !== 'star';
    this.rail = layRail(plotRail(way.from, way.heading, way.to, way.landing, way.stars, way.seed, way.least));
    this.finish = this.rail.len;
    // The rider is ahead of the follow camera. Continue the visible rails
    // through the station instead of sampling past the end of the mesh.
    if (this.lanes === 1) {
      const { p, gap } = this.rail;
      // Align the initial rider contact with the current view. The first bend
      // starts to the side, so a camera mounted behind it would otherwise jump.
      if (way.launch) {
        const shift = minus(way.launch, railAt(this.rail, ahead0));
        for (let i = 0; i < p.length && i * gap < ahead0 + 26; i++) {
          p[i] = plus(p[i], shift, 1 - smooth((i * gap - ahead0 - gap) / 22));
        }
      }
      const end = p.at(-1)!, delta = minus(end, p.at(-2)!);
      const count = Math.ceil((ahead0+3)/gap);
      for(let i=1;i<=count;i++) p.push(plus(end, delta, i));
      this.rail.len += gap*count;
    }
    if (way.road && way.level) {
      const samples = Math.ceil(this.finish/5), points = new Float32Array(samples*3);
      for (let i=0; i<samples; i++) points.set(railAt(this.rail,i*5),3*i);
      this.ways = new WayArt(points,way.road,way.level,0,true);
    }
    this.floor = groundLine(this.rail);
    this.mesh = new Float32Array([...this.ground(way), ...this.track()]);
    this.dress(way);
  }
  get len() {
    return this.finish;
  }
  /** 이 풍경에 얼마나 깊이 들어와 있는지. 별 가까이에서는 원래 하늘로 돌아온다. */
  depth(s = this.s) {
    return smooth(clamp((s - 26) / 34, 0, 1)) * smooth(clamp((this.len - 30 - s) / 36, 0, 1));
  }
  private height(i: number, x: number) {
    const wide = clamp((Math.abs(x) - 6) / 34, 0, 1);
    return this.floor[clamp(i, 0, this.floor.length - 1)] + (swell(i * this.rail.gap, x, this.seed) * 3.1 + 2.2) * wide * wide - clamp((Math.abs(x) - 44) / 14, 0, 1) ** 2 * 9;
  }
  private side(i: number) {
    return railFrame(this.rail, i * this.rail.gap).right;
  }
  place(s: number, x: number): Vec {
    const i = Math.round(s / this.rail.gap), base = railAt(this.rail, s), r = this.side(i);
    return [base[0] + r[0] * x, this.height(i, x), base[2] + r[2] * x];
  }
  private ground({ stars }: Way) {
    const out: number[] = [];
    if (!this.landed) return out;
    const { p, gap } = this.rail, stepS = 3, cols = [-58, -48, -39, -31, -24, -18, -12, -6, 0, 6, 12, 18, 24, 31, 39, 48, 58];
    const rows: { at: Vec; fade: number; light: number; u: number; v: number }[][] = [];
    const near = stars.filter((s) => p.some((q, i) => i % 8 === 0 && size(minus(q, s)) < 80));
    for (let i = 0; i < p.length; i += stepS) {
      const r = this.side(i), s = i * gap;
      const along = smooth(clamp((s - 18) / 26, 0, 1)) * smooth(clamp((this.len - 24 - s) / 26, 0, 1));
      rows.push(cols.map((x) => {
        const at: Vec = [p[i][0] + r[0] * x, this.height(i, x), p[i][2] + r[2] * x];
        // 별이 땅에 파묻히지 않게 그 둘레는 비워 둔다.
        const hole = near.reduce((k, q) => Math.min(k, clamp((size(minus(q, at)) - 8) / 6, 0, 1)), 1);
        const edge = 1 - smooth(clamp((Math.abs(x) - 34) / 24, 0, 1));
        const slope = this.height(i + 2, x) - this.height(i - 2, x) + (this.height(i, x + 3) - this.height(i, x - 3)) * 0.8;
        return { at, fade: along * edge * hole, light: clamp(0.72 + slope * 0.055 - Math.abs(x) * 0.003, 0.15, 1), u: x / 15, v: s / 7.5 };
      }));
    }
    for (let i = 0; i + 1 < rows.length; i++)
      for (let k = 0; k + 1 < cols.length; k++) {
        const a = rows[i][k], b = rows[i][k + 1], c = rows[i + 1][k], d = rows[i + 1][k + 1];
        if (a.fade + b.fade + c.fade + d.fade < 0.02) continue;
        for (const q of [a, b, c, b, d, c]) out.push(...q.at, q.u, q.v, q.light, 0, q.fade, 1);
      }
    return out;
  }
  private track() {
    const out: number[] = [], { gap, p } = this.rail;
    const golden = this.ways?.level === 5;
    const [steel, wood, post] = (golden ? ['#ffdf53','#b96927','#ffc03a'] : this.zone.rail).map(hex);
    const quad = (a: Vec, b: Vec, c: Vec, d: Vec, color: number[], fade: number) => {
      for (const q of [a, b, c, b, d, c]) out.push(...q, color[0], color[1], color[2], 1, fade, 0);
    };
    const n = p.length - 1, frames = p.map((_, i) => railFrame(this.rail, i * gap));
    const at = (i: number, x: number, y: number, z = 0) => {
      const f = frames[i];
      return plus(plus(plus(p[i], f.right, x), f.up, y), f.way, z);
    };
    const striped = !golden && this.zone.name === 'tale';
    for (let lane = 0; lane < this.lanes; lane++) {
      const mid = (lane - (this.lanes - 1) / 2) * laneGap;
      for (let i = 0; i < n; i++) {
        const fade = this.lanes === 1 ? 1 : smooth(clamp((i * gap + 1) / 12, 0, 1)) * clamp((this.len + 6 - i * gap) / 16, 0, 1);
        if (fade < 0.02) continue;
        for (const side of [-1, 1]) {
          const x = mid + side * 0.66, hw = 0.132;
          const base = striped && i % 4 < 2 ? hex('#ff9fc0') : steel;
          const tone = mixed(base, [0.31,0.22,0.42], i%4===0 ? 0.27 : 0.06);
          // Light strip, square joints and bolts. The geometry follows the rail frame.
          quad(at(i,x-hw,0.135),at(i,x-.045,0.135),at(i+1,x-hw,0.135),at(i+1,x-.045,0.135),mixed(base,[1,1,1],.63),fade);
          if (i%3===0) quad(at(i,x-.16,.15,-.085),at(i,x+.16,.15,-.085),at(i,x-.16,.15,.08),at(i,x+.16,.15,.08),mixed(steel,[.17,.13,.34],.6),fade);
          const bolt = mid + side*.9;
          quad(at(i,bolt-.07,-.075,-.07),at(i,bolt+.07,-.075,-.07),at(i,bolt-.07,-.075,.07),at(i,bolt+.07,-.075,.07),steel,fade);
          quad(at(i, x - hw, 0.12), at(i, x + hw, 0.12), at(i + 1, x - hw, 0.12), at(i + 1, x + hw, 0.12), tone, fade);
          quad(at(i, x - side * hw, 0.12), at(i, x - side * hw, -0.12), at(i + 1, x - side * hw, 0.12), at(i + 1, x - side * hw, -0.12), mixed(tone, [0.1, 0.07, 0.25], 0.42), fade);
          quad(at(i, x + side * hw, 0.12), at(i, x + side * hw, -0.12), at(i + 1, x + side * hw, 0.12), at(i + 1, x + side * hw, -0.12), mixed(tone, [0.1, 0.07, 0.25], 0.55), fade);
        }
        const plank = i % 2 ? wood : mixed(wood, [1, 1, 1], 0.16);
        quad(at(i, mid - 1.02, -0.1, -0.24), at(i, mid + 1.02, -0.1, -0.24), at(i, mid - 1.02, -0.1, 0.24), at(i, mid + 1.02, -0.1, 0.24), plank, fade);
        quad(at(i, mid - 1.02, -0.1, -0.24), at(i, mid + 1.02, -0.1, -0.24), at(i, mid - 1.02, -0.34, -0.24), at(i, mid + 1.02, -0.34, -0.24), mixed(plank, [0.08, 0.05, 0.2], 0.5), fade);
      }
    }
    // 나무 다리 같은 받침. 땅까지 뻗고 사이를 비스듬히 잇는다.
    const wide = ((this.lanes - 1) / 2) * laneGap + 0.9;
    for (let i = 5; i < n - 5; i += 5) {
      const s = i * gap, fade = this.landed ? this.depth(s) : 0.85 * smooth(clamp((s - 6) / 16, 0, 1)) * clamp((this.len - 6 - s) / 16, 0, 1);
      if (fade < 0.05) continue;
      const f = frames[i], drop = this.landed ? clamp(p[i][1] - this.height(i, 0), 1, 26) : 5;
      const foot = (x: number, y: number, z = 0): Vec => plus(plus([p[i][0], p[i][1] - y, p[i][2]], [f.right[0], 0, f.right[2]], x), [f.way[0], 0, f.way[2]], z);
      for (const side of [-1, 1]) {
        const top = side * wide, low = side * (wide + drop * 0.11);
        quad(foot(top - 0.13, 0.3), foot(top + 0.13, 0.3), foot(low - 0.17, drop), foot(low + 0.17, drop), post, fade);
        quad(foot(top, 0.3, -0.13), foot(top, 0.3, 0.13), foot(low, drop, -0.17), foot(low, drop, 0.17), mixed(post, [0.05, 0.03, 0.15], 0.35), fade);
      }
      for (let y = 0.5; y + 3.4 < drop; y += 3.4) {
        const a = wide + y * 0.11, b = wide + (y + 3.4) * 0.11;
        quad(foot(-a, y - 0.1), foot(-a, y + 0.12), foot(b, y + 3.3), foot(b, y + 3.52), mixed(post, [1, 1, 1], 0.1), fade);
        quad(foot(a, y - 0.1), foot(a, y + 0.12), foot(-b, y + 3.3), foot(-b, y + 3.52), mixed(post, [0.05, 0.03, 0.15], 0.18), fade);
      }
    }
    return out;
  }
  private dress({ stars, rich, seed, plain }: Way) {
    const { zone, len } = this;
    let q = Math.abs(Math.sin(seed * 12.9898) * 43758.5) % 1;
    const rnd = () => (q = (q * 9301.17 + 0.2971) % 1);
    const clear = (p: Vec, r: number) => !stars.some((s) => size(minus(s, p)) < r);
    const mid = ((this.lanes - 1) / 2) * laneGap;
    const add = (art: string, s: number, x: number, w: number, extra: Partial<Item>) => {
      const p = this.place(s, x);
      if (!this.landed && !extra.big) p[1] = railAt(this.rail, s)[1] + (rnd() * 2 - 1) * 9 - 1;
      if (!clear(p, extra.big ? 26 : 11)) return;
      this.items.push({ art, act: 'hop', line: '', name: '', p, w, flip: rnd() > 0.5, seed: rnd(), at: -9, stands: this.landed, s, ...extra });
    };
    // 배운 낱말이 많은 별을 잇는 길일수록 풍경이 빽빽하다.
    const gap = 8.5 - rich * 4.2;
    let k = Math.floor(rnd() * zone.sights.length), side = 1;
    for (let s = 34; s < len - 32; s += gap * (0.7 + rnd() * 0.6)) {
      side = rnd() > 0.24 ? -side : side;
      const near = rnd() > 0.55, x = side * (mid + (near ? 5.4 + rnd() * 4 : 12 + rnd() * 17));
      const it = zone.sights[k++ % zone.sights.length];
      add(it.art, s, x, near ? 4.6 + rnd() * 1.4 : 6.5 + rnd() * 3.2, { act: it.act, line: it.line, name: it.name });
    }
    let turn = seed % 2 ? 1 : -1;
    for (let s = 56, i = 0; s < len - 40; s += 44 - rich * 12, i++) {
      add(`v_${zone.name}${(i + seed) % 2}`, s, turn * (mid + 39 + rnd() * 6), 46, { act: 'calm', big: true, name: zone.title });
      turn = -turn;
    }
    if (!plain) for (const u of [0.2, 0.52, 0.82]) this.gates.push({ s: len * u, done: false });
    if (!plain)
      for (let s = 22; s < len - 26; s += 27) {
        const arc = rnd() > 0.5, w = rnd() > 0.5 ? 1 : -1;
        for (let i = 0; i < 6; i++) this.sweets.push({ s: s + i * 2.1, up: 0.95 + (arc ? Math.sin((i / 5) * Math.PI) * 1.5 : 0), side: arc ? 0 : Math.sin((i / 5) * Math.PI) * 1.1 * w, eaten: false });
      }
  }
  /** 한 장면만큼 달린다. 역에 다 오면 참을 돌려준다. */
  roll(sea: Voyage, dt: number, wish: number, view?: RailView) {
    const f = railFrame(this.rail, this.s + 5);
    this.v = rollOn(this.v, f.way[1], this.len - this.s, dt, wish);
    const was = this.s;
    this.s = view ? view.advance(was, this.v, dt) : Math.min(this.len, was + this.v * dt);
    if (view && dt > 0) this.v = (this.s - was) / dt;
    const cart = this.s + ahead0;
    for (const g of this.gates)
      if (!g.done && cart > g.s) {
        g.done = true;
        sea.sounds.sound('gate');
        sea.burst(railAt(this.rail, g.s), 'candy', 18, 8);
        sea.cheer(1.1);
        if (g === this.gates[0]) sea.sounds.say(this.zone.hello, 2.6);
      }
    for (const c of this.sweets)
      if (!c.eaten && cart > c.s - 0.4) {
        c.eaten = true;
        sea.nibble(this.sweetAt(c));
      }
    return this.len - this.s < 0.5;
  }
  private sweetAt(c: { s: number; up: number; side: number }) {
    const f = railFrame(this.rail, c.s);
    return plus(plus(railAt(this.rail, c.s), f.up, c.up), f.right, c.side);
  }
  shown: Prop[] = [];
  paint(sea: Voyage, solid: Batch, glow: Batch, fade: number) {
    const t = sea.now;
    this.shown = [];
    if (this.ways && sea.library.has('way_lamp')) this.ways.paint(sea.view,solid,glow,t,fade);
    for (const o of this.items) {
      const { d, z } = ahead(sea, o.p), reach = o.big ? 190 : 120;
      if (z < (o.big ? 6 : 2) || d > reach) continue;
      // 열차가 옆을 지나면 반갑다고 저마다 움직인다.
      if (!o.big && !o.met && o.s < this.s + 21) {
        o.met = true;
        if (o.seed > 0.3) play(sea, o, false);
      }
      const near = o.big ? clamp((d - 14) / 16, 0, 1) : clamp((d - 3.5) / 3.5, 0, 1);
      draw(sea, o, solid, glow, clamp((reach - d) / 50, 0, 1) * near * fade);
      if (!o.big) this.shown.push(o);
    }
    const gate = `gate_${this.zone.name}`, box = frames[gate];
    if (box)
      for (const g of this.gates) {
        const p = plus(railAt(this.rail, g.s), [0, 1, 0], 3.1), { d, z } = ahead(sea, p);
        if (z < 0.6 || d > 130) continue;
        const wide = 12.5 + this.lanes * 1.5, a = clamp((130 - d) / 40, 0, 1) * clamp((d - 2) / 3, 0, 1) * fade;
        solid.add(...p, 0, wide, (wide * box[3]) / box[2], frame(gate), 0, 1, 1, 1, a);
        glow.add(...p, 0, wide * 1.7, wide * 1.7, 0, 1, 1, 0.84, 0.6, (g.done ? 0.9 : 0.45 + 0.12 * Math.sin(t * 5)) * a);
      }
    const candy = frame('candy');
    this.sweets.forEach((c, i) => {
      if (c.eaten || c.s > this.s + 90 || c.s < this.s) return;
      const p = this.sweetAt(c), tone = sweetTones[Math.floor(i / 6) % sweetTones.length];
      solid.add(...p, Math.sin(t * 2 + i) * 0.3, 0.72, 0.72, candy, 0, tone[0], tone[1], tone[2], fade);
    });
    // 별빛 길에는 땅 대신 흐르는 별들이 깔린다.
    if (!this.landed)
      for (let i = 0; i < 90; i++) {
        const s = Math.floor(this.s / 2) * 2 + i * 1.9, x = Math.sin(i * 12.99 + Math.floor(s) * 3.1) * 26;
        if (s > this.len - 14 || s < 14) continue;
        const f = railFrame(this.rail, s), p = plus(plus(railAt(this.rail, s), f.right, x), [0, 1, 0], -4 - Math.abs(Math.cos(i * 7.7)) * 5);
        solid.add(...p, 0, 0.42, 0.42, frame(i % 5 ? 'dot' : 'spark'), 0, 0.7 + (i % 3) * 0.15, 0.75, 1, fade * clamp((110 - i * 1.2) / 60, 0, 1));
      }
  }
  /** 눈에서 그 자리까지 사이를 땅이 가리는지. 땅 밑 별의 글자가 비쳐 보이지 않게 한다. */
  hides(eye: Vec, p: Vec) {
    if (!this.landed || this.depth() < 0.15) return false;
    const { p: line, gap } = this.rail, from = Math.max(0, Math.floor(this.s / gap) - 4);
    for (const u of [0.3, 0.55, 0.8, 1]) {
      const q = plus(eye, minus(p, eye), u);
      let best = from, top = 1e9;
      for (let i = from; i < Math.min(line.length, from + 110); i += 3) {
        const d = (line[i][0] - q[0]) ** 2 + (line[i][2] - q[2]) ** 2;
        if (d < top) {
          top = d;
          best = i;
        }
      }
      const r = this.side(best), x = (q[0] - line[best][0]) * r[0] + (q[2] - line[best][2]) * r[2];
      if (Math.abs(x) < 50 && Math.sqrt(top) < Math.abs(x) + 9 && q[1] < this.height(best, x) && this.depth(best * gap) > 0.3) return true;
    }
    return false;
  }
  tap(x: number, y: number, reach: number) {
    return pick(this.shown, x, y, reach);
  }
  get tile() {
    const box = frames[`g_${this.zone.name}`];
    return box ? { box: box.slice(0, 4), layer: box[4], tone: tones[this.zone.name] ?? [0.3, 0.3, 0.5], tint: this.zone.name === 'sea' ? [0.42, 0.78, 0.92] : [1, 1, 1] } : undefined;
  }
}
/** 땅 무늬를 고르게 하는 바탕빛. */
const tones: Record<string, number[]> = { sea: [0.62, 0.84, 0.82], grass: [0.36, 0.66, 0.27], sand: [0.93, 0.66, 0.36], jungle: [0.17, 0.42, 0.24], tale: [0.97, 0.76, 0.88], snow: [0.82, 0.91, 1] };
const sweetTones = ['#ffd1e3', '#ffe9a8', '#c6f2ff', '#d9ccff', '#c9f7cf'].map(hex);
export const laneGap = 3.6;
/** 눈보다 앞서 달리는 수레의 거리. */
export const ahead0 = 8.6;
/** 멀리 보이는 풍경 그림과 그 아래 땅빛. */
export function wideFor(zone: Zone, show: number) {
  const box = frames[`w_${zone.name}`];
  const floor = (floors[zone.name] ?? [18, 22, 60]).map((v) => v / 255);
  return { box: box ? box.slice(0, 4) : [0, 0, 1, 1], layer: box?.[4] ?? 0, show: box ? show : 0, top: 0.075, span: (0.34 * (box?.[3] ?? 160)) / 160, floor };
}
