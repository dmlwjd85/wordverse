// 도트 우주 여행. 별(글자) 사이를 콩별이의 돛단배로 날아다닌다.
import { activityNow, cancelStudy, studyFrame } from '../activity';
import { Screen, type Eye } from './screen';
import { balls, boxes, frame, frames, loadAtlas } from './atlas';
import { homes, worldFor, type Theme } from './theme';
import { Friends, wrap } from './friends';
import { Pad } from './pad';
import {
  along, angles, at, bend, clamp, cross, damp, dot, facing, minus, nearAngle, newCraft, plus,
  size, smooth, step, still, tripTime, unit, type Craft, type Route, type Vec,
} from './steer';

export type Meaning = { id: string; gloss: string; color: string; theme: Theme };
export type Port = {
  char: string;
  pos: Vec;
  meanings: Meaning[]; // 비어 있으면 아직 잠든 별
  day?: number; // 잠든 별이 깨어나는 날
  seen: boolean;
};
export type Lane = { a: string; b: string; known: boolean };
export type Trip = { word?: string; theme: Theme; slow?: boolean };
export type Hooks = {
  land(char: string): void;
  sleeper(port: Port): void;
  arrived(char: string, first: boolean): void;
  facing(char: string, index: number): void;
  leave(): void;
  paint(el: HTMLElement, char: string, index: number): void;
  say(text: string, seconds?: number): void;
  sound(name: string, step?: number): void;
  edge(): void;
};
type Star = Port & {
  row: number; // 뜻 빛깔 줄
  turn: number; // 자전 각도
  spin: number; // 간지럼 타며 도는 빠르기
  jelly: number; // 말랑말랑 흔들림 0..1
  face: number; // 지금 앞을 보는 뜻
  far: number;
  shift: Vec; // 살짝 비켜선 만큼
  seed: number;
  label?: HTMLButtonElement;
};
type Bit = {
  p: Vec; v: Vec; life: number; age: number; frame: number; w: number; h: number;
  tint: number[]; turn: number; spin: number; fall: number; sway: number; glow: number;
};
/** 별사탕을 모으면 고를 수 있는 배 꼬리. */
export const tails = [
  { name: '무지개', need: 0, bits: ['spark'], color: '#ffb877' },
  { name: '꽃잎', need: 40, bits: ['petal'], color: '#ff9fc6' },
  { name: '비눗방울', need: 100, bits: ['bubble1', 'bubble2'], color: '#9fe2ff' },
  { name: '노래', need: 180, bits: ['note'], color: '#ffe08a' },
  { name: '하트', need: 300, bits: ['heart'], color: '#ff86a8' },
  { name: '별똥별', need: 500, bits: ['candy', 'spark'], color: '#c9b8ff' },
];
export const worldSize = 9; // 별 그림의 너비
const radius = 3.35;
const sky = 300; // 구름이 되풀이되는 상자의 한 변
const tau = Math.PI * 2;
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
const hash = (s: string) => {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) / 4294967296;
};
const rainbow = ['#ff8fa8', '#ffb877', '#ffe98a', '#9df0ae', '#8fd6ff', '#b4adff', '#e6a8ff'].map(hex);

export class Voyage {
  root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private screen: Screen;
  private labels: HTMLElement;
  private bubble: HTMLElement;
  private stars = new Map<string, Star>();
  private list: Star[] = [];
  private lanes: { from: Star; to: Star; known: boolean; sweet: boolean; eaten: Float64Array }[] = [];
  private bits: Bit[] = [];
  private clouds: { base: Vec; w: number; frame: number; hit: number }[] = [];
  private friends: Friends;
  private pad: Pad;
  private input = still();
  private craft: Craft = newCraft([0, 0, 0]);
  private eye: Eye = { pos: [0, 0, 0], right: [1, 0, 0], up: [0, 1, 0], forward: [0, 0, -1], fov: 1 };
  private mode: 'dock' | 'fly' | 'trip' = 'fly';
  private here?: Star;
  private dockPose?: { pos: Vec; yaw: number; pitch: number };
  private trip?: {
    route: Route; t: number; total: number; yaw: number; pitch: number; end: { yaw: number; pitch: number };
    info: Trip; star: Star; hop: number; first: boolean;
  };
  private boat = { pos: [0, 0, 0] as Vec, side: 0, lift: 0, turn: 0, hop: 0, spin: 0, joy: 0, at: [0, 0, 0] as Vec };
  private trail: { p: Vec; t: number }[] = [];
  private limit = 330;
  private frameId = 0;
  private last = 0;
  private time = 0;
  private running = false;
  private dotSize = 2;
  private scene = 0;
  private coarse = 0; // 느린 기기에서 점을 키운 만큼
  private slowFor = 0;
  private glowing = 0;
  private hold?: { id: number; x: number; y: number; at: number; fly: boolean };
  private pinch?: number;
  private fingers = new Map<number, { x: number; y: number }>();
  private edgeAt = -99;
  private boost = 0;
  private pinned?: number; // 아이가 고른 뜻
  private pinnedAt = -99;
  private wide = true;
  private sweetScale = 0;
  private sweetAt = -9;
  auto = false;
  tail = 0;
  private rings: { u: number; done: number }[] = [];
  private tickles = 0;
  private tickleAt = -9;
  private autoAt = 0;
  candies = 0;

  private hooks: Hooks;
  constructor(host: HTMLElement, before: Element, hooks: Hooks) {
    this.hooks = hooks;
    this.root = document.createElement('div');
    this.root.className = 'voy';
    this.root.innerHTML =
      '<canvas class="voy-space" aria-hidden="true"></canvas><div class="voy-labels"></div>' +
      '<div class="voy-say" aria-hidden="true" hidden></div><div class="voy-live" role="status"></div>';
    this.canvas = this.root.querySelector('canvas')!;
    this.labels = this.root.querySelector('.voy-labels')!;
    this.bubble = this.root.querySelector('.voy-say')!;
    this.screen = new Screen(this.canvas);
    host.insertBefore(this.root, before);
    this.pad = new Pad(this.root, this.input, () => this.wake());
    this.friends = new Friends(this);
    this.listen();
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.hide();
      this.root.dispatchEvent(new Event('voyage-lost', { bubbles: true }));
    });
  }
  async load() {
    this.screen.sheet(await loadAtlas());
    if (import.meta.env.DEV) Object.assign(globalThis, { voy: this });
  }
  /** 개발 화면에서 친구 앞으로 바로 가 본다. */
  peek(kind: string, away = 22) {
    const pos = this.friends.where(kind)!;
    this.finishTrip(false);
    this.craft = newCraft(plus(pos, [0, 1.5, away]));
    this.mode = 'fly';
  }

  // ───────── 별지도 ─────────
  chart(ports: Port[], lanes: Lane[]) {
    const old = this.stars;
    this.stars = new Map();
    this.list = ports.map((port, row) => {
      const was = old.get(port.char);
      old.delete(port.char);
      const seed = hash(port.char);
      const star: Star = {
        turn: seed * tau, spin: 0, jelly: 0, face: -1, far: 0, shift: [0, 0, 0], seed, ...was, ...port, row,
      };
      if (was && was.meanings.length !== port.meanings.length) star.face = -1;
      this.stars.set(port.char, star);
      return star;
    });
    for (const gone of old.values()) gone.label?.remove();
    const kept = new Map(this.lanes.map((l) => [l.from.char + l.to.char, l.eaten]));
    this.lanes = lanes.flatMap(({ a, b, known }) => {
      const from = this.stars.get(a), to = this.stars.get(b);
      if (!from || !to || from === to) return [];
      const n = Math.max(0, Math.floor((size(minus(to.pos, from.pos)) - 13) / 4.6));
      const eaten = kept.get(a + b);
      return [{ from, to, known, sweet: known, eaten: eaten?.length === n ? eaten : new Float64Array(n).fill(-1e9) }];
    });
    this.screen.colors(this.list.map((s) => s.meanings.map((m) => hex(m.color))));
    const awake = this.list.filter((s) => s.meanings.length);
    // 가장 먼 깨어난 별보다 조금 더 멀리까지 갈 수 있다. 별을 깨울수록 우주가 넓어진다.
    this.limit = Math.max(150, ...awake.map((s) => size(s.pos) + 45));
    this.glowing = Math.min(1, 0.35 + Math.sqrt(awake.length / 190) * 0.65);
    this.friends.settle(this.list, awake.length);
    if (!this.clouds.length) this.makeClouds();
    if (this.here) this.here = this.stars.get(this.here.char);
    if (this.trip) this.trip.star = this.stars.get(this.trip.star.char) ?? this.trip.star;
  }
  private makeClouds() {
    for (let i = 0; this.clouds.length < 36 && i < 900; i++) {
      const p = ['동', '서', '남'].map((axis) => hash(axis + '구름' + i) * sky) as Vec;
      if (this.clouds.some((o) => size(wrap(p, o.base, sky)) < 54)) continue;
      const kind = this.clouds.length % 5 < 2 ? 'c_pink' : 'c_teal';
      this.clouds.push({ base: p, w: 24 + 26 * hash('폭' + i), frame: frame(kind), hit: -9 });
    }
  }
  has(char: string) {
    return !!this.stars.get(char)?.meanings.length;
  }
  ports() {
    return this.list;
  }
  get met() {
    return this.friends.met;
  }
  get docked() {
    return this.mode === 'dock' ? this.here?.char : undefined;
  }
  get traveling() {
    return this.mode === 'trip';
  }

  // ───────── 켜고 끄기 ─────────
  show() {
    if (this.running) return;
    this.running = true;
    this.root.hidden = false;
    this.last = activityNow();
    const tick = (now: number) => {
      if (!this.running) return;
      this.frame(now);
      this.frameId = studyFrame(tick);
    };
    this.frameId = studyFrame(tick);
  }
  hide() {
    this.running = false;
    this.root.hidden = true;
    this.pad.clear();
    this.hold = undefined;
    this.auto = false;
    cancelStudy(this.frameId);
  }
  private wake() {
    this.settle();
    if (this.mode === 'trip') this.finishTrip(false);
    else if (this.mode === 'dock') this.depart();
  }
  /** 아이가 직접 움직이면 흘러가기를 멈춘다. */
  private settle() {
    if (!this.auto) return;
    this.auto = false;
    this.root.dispatchEvent(new Event('voyage-steer'));
  }
  private depart() {
    if (this.mode === 'fly') return;
    this.mode = 'fly';
    this.here = undefined;
    this.pinned = undefined;
    this.hooks.leave();
  }

  // ───────── 여행 ─────────
  /** 처음 보일 때는 그 별 앞에서 시작하고, 다음부터는 날아서 간다. */
  go(char: string, info: Trip, index = 0) {
    const star = this.stars.get(char);
    if (!star) return;
    this.resize();
    if (star.meanings.length > 1 && index >= 0) {
      this.pinned = index;
      this.pinnedAt = this.time;
    }
    if (!this.root.dataset.begun) {
      this.root.dataset.begun = 'yes';
      const pose = this.pose(star, [0, 0, -1]);
      this.craft = newCraft(plus(pose.pos, facing(pose.yaw, pose.pitch), -46), pose.yaw, pose.pitch);
      this.startTrip(star, { ...info, word: undefined }, pose);
      return;
    }
    if (this.here === star && this.mode !== 'fly') return;
    const heading = unit(minus(star.pos, this.craft.pos));
    this.startTrip(star, info, this.pose(star, heading));
  }
  private startTrip(star: Star, info: Trip, pose: { pos: Vec; yaw: number; pitch: number }) {
    const from = this.craft.pos;
    const ahead = facing(this.craft.yaw, this.craft.pitch);
    // 등 뒤의 별이면 제자리에서 돌지 않고 크게 원을 그리며 돌아간다.
    const route = bend(from, pose.pos, ahead, facing(pose.yaw, pose.pitch), Math.round(star.seed * 9));
    this.mode = 'trip';
    this.here = star;
    this.dockPose = pose;
    this.trip = {
      route, t: 0, total: tripTime(route.span, info.slow), yaw: this.craft.yaw, pitch: this.craft.pitch,
      end: { yaw: pose.yaw, pitch: pose.pitch }, info, star, hop: 0, first: !star.seen,
    };
    const gates = clamp(Math.round(route.span / 15), 2, 6);
    this.rings = Array.from({ length: gates }, (_, i) => ({ u: 0.2 + (0.62 * i) / Math.max(1, gates - 1), done: -1 }));
    this.boat.hop = 1;
    this.hold = undefined;
    this.pad.clear();
    this.root.classList.add('traveling');
    this.hooks.sound('depart');
    this.burst(this.boat.pos, 'star', 10, 2.6);
  }
  private finishTrip(landed: boolean) {
    const trip = this.trip;
    this.trip = undefined;
    this.root.classList.remove('traveling');
    this.craft.vel = [0, 0, 0];
    if (!landed || !trip) {
      this.mode = 'fly';
      this.here = undefined;
      this.hooks.leave();
      return;
    }
    this.mode = 'dock';
    const { star, info, first } = trip;
    star.jelly = 1;
    this.boat.joy = 1.6;
    this.hooks.sound('arrive');
    this.burst(star.pos, info.theme, 34, 7.5);
    if (first) {
      star.seen = true;
      this.sweeten(5);
      this.burst(star.pos, 'candy', 16, 6);
    }
    this.autoAt = this.time + 12;
    this.hooks.arrived(star.char, first);
  }
  /** 이어지는 별들이 화면에 가장 많이 들어오는 자리를 골라 선다. */
  private pose(star: Star, coming: Vec) {
    const [w, h] = this.screen.dots;
    const fov = this.eye.fov;
    const f = h / 2 / Math.tan(fov / 2);
    const target = this.wide ? Math.min(h * 0.44, w * 0.3) : Math.min(w * 0.52, h * 0.28);
    const away = clamp((f * worldSize) / target, 14, 40);
    const near = this.lanes.flatMap((l) => (l.from === star ? [l.to] : l.to === star ? [l.from] : []));
    let best: Vec = [0, 0, -1], top = -1e9;
    for (let i = 0; i < 90; i++) {
      const y = 1 - (2 * (i + 0.5)) / 90, q = i * 2.399963, r = Math.sqrt(1 - y * y);
      if (Math.abs(y) > 0.62) continue;
      const dir: Vec = [Math.cos(q) * r, y, Math.sin(q) * r];
      const eye = plus(star.pos, dir, -away);
      let score = dot(dir, coming) * 2.4 - Math.abs(y) * 1.5;
      const right = unit(cross(dir, [0, 1, 0])), up = cross(right, dir);
      for (const other of near) {
        const d = minus(other.pos, eye), z = dot(d, dir);
        if (z < 12) continue;
        const x = (dot(d, right) / z) * f, v = (dot(d, up) / z) * f;
        // 배와 말풍선이 놓일 왼쪽 아래는 비워 둔다.
        const side = this.wide ? -0.17 * w : 0;
        if (this.wide && x + side < -0.12 * w && v < -0.03 * h && z < away * 2.4) score -= 1.6;
        const fits = Math.abs(x) < w * 0.44 && Math.abs(v) < h * 0.3;
        if (fits && Math.hypot(x, v) > target * 0.62) score += other.meanings.length ? 1.1 : 0.35;
      }
      for (const other of this.list) {
        if (other === star) continue;
        const d = minus(other.pos, eye), z = dot(d, dir);
        if (z < -4 || z > away + 2) continue;
        if (Math.hypot(...minus(d, plus([0, 0, 0], dir, z))) < 9) score -= 4;
      }
      if (score > top) {
        top = score;
        best = dir;
      }
    }
    const right = unit(cross(best, [0, 1, 0])), up = cross(right, best);
    // 낱말 소개판이 놓일 자리를 비워 별을 왼쪽(휴대폰은 위쪽)에 둔다.
    const slide = this.wide ? (w * 0.17 * away) / f : 0;
    const lower = this.wide ? (h * 0.015 * away) / f : (h * 0.125 * away) / f;
    const pos = plus(plus(plus(star.pos, best, -away), right, slide), up, -lower);
    return { pos, ...angles(best) };
  }
  /** 자전을 그 뜻에 맞추고 잠시 멈춘다. */
  turnTo(index: number) {
    this.pinned = index;
    this.pinnedAt = this.time;
  }
  read() {
    if (this.here) {
      this.pinned ??= Math.max(0, this.here.face);
      this.pinnedAt = this.time;
      this.autoAt = this.time + 14;
    }
  }

  // ───────── 손가락 ─────────
  private listen() {
    const root = this.root;
    const spot = (e: PointerEvent) => {
      const b = root.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height };
    };
    const aim = (e: PointerEvent) => {
      const { x, y, w, h } = spot(e);
      const reach = Math.min(w, h) * 0.46;
      this.input.x = clamp((x - w / 2) / reach, -1, 1);
      this.input.y = clamp((h * 0.48 - y) / reach, -1, 1);
    };
    root.addEventListener('pointerdown', (e) => {
      if (e.button || !(e.target instanceof Element) || e.target.closest('button:not(.voy-star), .voy-card, a')) return;
      const s = spot(e);
      this.fingers.set(e.pointerId, s);
      root.setPointerCapture(e.pointerId);
      if (this.fingers.size === 2) {
        const [a, b] = [...this.fingers.values()];
        this.pinch = Math.hypot(a.x - b.x, a.y - b.y);
        this.hold = undefined;
        this.input.hold = false;
        return;
      }
      if (this.fingers.size > 2) return;
      this.hold = { id: e.pointerId, x: s.x, y: s.y, at: this.time, fly: false };
      aim(e);
    });
    root.addEventListener('pointermove', (e) => {
      if (!this.fingers.has(e.pointerId)) return;
      const s = spot(e);
      this.fingers.set(e.pointerId, s);
      if (this.fingers.size === 2 && this.pinch !== undefined) {
        const [a, b] = [...this.fingers.values()];
        const now = Math.hypot(a.x - b.x, a.y - b.y);
        if (Math.abs(now - this.pinch) > 2) this.push((now - this.pinch) * 0.32);
        this.pinch = now;
        return;
      }
      if (this.hold?.id === e.pointerId) {
        aim(e);
        if (!this.hold.fly && Math.hypot(s.x - this.hold.x, s.y - this.hold.y) > 16) this.startFlying();
      }
    });
    const up = (e: PointerEvent) => {
      if (!this.fingers.delete(e.pointerId)) return;
      if (this.fingers.size < 2) this.pinch = undefined;
      const hold = this.hold;
      if (hold?.id !== e.pointerId) return;
      this.hold = undefined;
      this.input.hold = false;
      if (!hold.fly && e.type === 'pointerup') this.tap(hold.x, hold.y);
    };
    root.addEventListener('pointerup', up);
    root.addEventListener('pointercancel', up);
    root.addEventListener('wheel', (e) => {
      if (e.target instanceof Element && e.target.closest('.voy-card')) return;
      e.preventDefault();
      this.push(clamp(-e.deltaY, -90, 90) * 0.12);
    }, { passive: false });
  }
  private startFlying() {
    if (!this.hold) return;
    this.wake();
    this.hold.fly = true;
    this.input.hold = true;
  }
  private push(amount: number) {
    this.wake();
    this.craft.vel = plus(this.craft.vel, facing(this.craft.yaw, this.craft.pitch), amount);
  }
  private tap(x: number, y: number) {
    const box = this.root.getBoundingClientRect();
    for (const s of this.list) {
      if (!s.label || s.label.hidden || !s.label.classList.contains('edge')) continue;
      const r = s.label.getBoundingClientRect();
      if (Math.hypot(r.x + r.width / 2 - box.x - x, r.y + r.height / 2 - box.y - y) > 34) continue;
      this.hooks.land(s.char);
      return;
    }
    const k = 1 / this.dotSize;
    const px = x * k, py = y * k;
    const reach = 24 * k;
    if (this.friends.tap(px, py, reach)) return;
    const b = this.at(this.boat.pos);
    if (b[2] > 0 && Math.hypot(b[0] - px, b[1] - py) < 40 * k + 4) {
      this.boat.spin = 1;
      this.boat.joy = 1.4;
      this.hooks.sound('giggle');
      this.friends.chat('boat');
      return;
    }
    let pick: Star | undefined, top = 1e9;
    for (const s of this.list) {
      const p = this.at(this.place(s));
      if (p[2] < 3 || s.far > 260) continue;
      const r = Math.max(reach, (this.scale(p[2]) * worldSize) / 2);
      const d = Math.hypot(p[0] - px, p[1] - py);
      if (d < r && p[2] + d < top) {
        top = p[2] + d;
        pick = s;
      }
    }
    if (!pick) {
      if (this.mode === 'trip' && this.trip) this.trip.total = Math.min(this.trip.total, 1.5);
      else this.friends.sparkle(this.ray(px, py, 26));
      return;
    }
    this.settle();
    pick.jelly = 1;
    if (!pick.meanings.length) {
      this.hooks.sound('yawn');
      this.hooks.sleeper(pick);
      return;
    }
    if (pick === this.here) {
      if (this.mode === 'trip') return;
      pick.spin = 1;
      this.hooks.sound('giggle');
      this.burst(plus(pick.pos, this.eye.forward, -4), 'heart', 8, 4);
      this.tickles = this.time - this.tickleAt < 4 ? this.tickles + 1 : 1;
      this.tickleAt = this.time;
      if (this.tickles % 4 === 3) {
        // 계속 간지럽히면 딸꾹질하며 별사탕을 뱉는다.
        this.hooks.sound('hiccup');
        this.hooks.say('딸꾹! 별이 웃다가 별사탕을 뱉었어!', 2);
        this.burst(plus(pick.pos, this.eye.up, radius), 'candy', 14, 9);
        this.sweeten(3);
      } else this.friends.chat('tickle');
      return;
    }
    this.hooks.land(pick.char);
  }
  /** 그 점에서 가장 가까운 별까지의 거리. 섬과 별이 겹치면 앞의 것을 고른다. */
  nearest(px: number, py: number, reach: number) {
    let best = 1e9;
    for (const s of this.list) {
      const p = this.at(this.place(s));
      if (p[2] > 3 && Math.hypot(p[0] - px, p[1] - py) < Math.max(reach, (this.scale(p[2]) * worldSize) / 2)) best = Math.min(best, s.far);
    }
    return best;
  }
  private ray(px: number, py: number, d: number): Vec {
    const [w, h] = this.screen.dots, f = h / 2 / Math.tan(this.eye.fov / 2);
    const dir = unit(plus(plus(this.eye.forward, this.eye.right, (px - w / 2) / f), this.eye.up, (h / 2 - py) / f));
    return plus(this.eye.pos, dir, d);
  }

  // ───────── 한 장면 ─────────
  at(p: Vec) {
    return this.screen.project(this.eye, p);
  }
  scale(z: number) {
    return this.screen.dots[1] / 2 / Math.tan(this.eye.fov / 2) / z;
  }
  get now() {
    return this.time;
  }
  get view() {
    return this.eye;
  }
  get boatAt() {
    return this.boat.pos;
  }
  get home() {
    return this.limit;
  }
  get sounds() {
    return this.hooks;
  }
  /** 잠깐 빨라지는 무지개 바람. */
  rush(seconds: number) {
    this.boost = Math.max(this.boost, seconds);
  }
  whirl() {
    this.boat.spin = 1;
    this.boat.joy = 1.5;
  }
  sweeten(n: number) {
    this.candies += n;
    this.root.dispatchEvent(new Event('voyage-candy'));
  }
  private place(s: Star): Vec {
    const lift = Math.sin(this.time * (0.5 + s.seed * 0.5) + s.seed * 40) * 0.32;
    return [s.pos[0] + s.shift[0], s.pos[1] + s.shift[1] + lift, s.pos[2] + s.shift[2]];
  }
  private resize() {
    const w = this.root.clientWidth, h = this.root.clientHeight;
    if (!w || !h) return;
    this.wide = w > h * 1.05 && w >= 720;
    // 점 하나의 크기. 큰 화면에서는 점도 함께 커져 같은 도트 느낌을 지킨다.
    const dotSize = Math.max(2, Math.round(Math.min(h, w * 1.1) / 420)) + this.coarse;
    this.dotSize = dotSize;
    this.eye.fov = this.wide ? 0.98 : 1.2;
    this.screen.resize(Math.ceil(w / dotSize), Math.ceil(h / dotSize));
    this.canvas.style.width = this.screen.dots[0] * dotSize + 'px';
    this.canvas.style.height = this.screen.dots[1] * dotSize + 'px';
    this.root.classList.toggle('tall', !this.wide);
  }
  /** 화면 크기가 바뀌면 머물던 자리도 다시 잡는다. */
  refit() {
    if (!this.root.clientWidth) return;
    this.resize();
    if (this.mode === 'dock' && this.here) {
      const pose = this.pose(this.here, facing(this.craft.yaw, this.craft.pitch));
      this.dockPose = pose;
    }
  }
  private frame(now: number) {
    const dt = clamp((now - this.last) / 1000, 0, 0.05);
    this.last = now;
    this.time += dt;
    if (this.scene++ % 30 === 0) this.resize();
    this.pace(dt, now);
    if (this.hold && !this.hold.fly && this.time - this.hold.at > 0.22) this.startFlying();
    const c = this.craft;
    if (this.mode === 'fly') this.fly(dt);
    else if (this.mode === 'trip') this.travel(dt);
    else this.rest(dt);

    const f = facing(c.yaw, c.pitch);
    const flat = unit(cross(f, [0, 1, 0])), over = cross(flat, f);
    const k = Math.cos(c.bank), s = Math.sin(c.bank);
    this.eye.forward = f;
    this.eye.right = plus(plus([0, 0, 0], flat, k), over, s);
    this.eye.up = plus(plus([0, 0, 0], over, k), flat, -s);
    this.eye.pos = c.pos;
    this.moveBoat(dt);
    if (this.auto && this.mode === 'dock' && this.time > this.autoAt) this.root.dispatchEvent(new Event('voyage-next'));
    this.paint(dt);
  }
  /** 오래된 기기에서 계속 끊기면 점을 한 단계 크게 찍어 가볍게 한다. */
  private lastPace = 0;
  private pace(dt: number, now: number) {
    const real = now - this.lastPace;
    this.lastPace = now;
    if (real > 400 || this.coarse >= 1 || !dt) return;
    this.slowFor = real > 42 ? this.slowFor + real : Math.max(0, this.slowFor - real * 2);
    if (this.slowFor > 5000) {
      this.coarse = 1;
      this.refit();
    }
  }
  private fly(dt: number) {
    const before = this.craft.pos;
    const quick = this.boost > 0 ? 1.9 : 1;
    this.boost = Math.max(0, this.boost - dt);
    const edge = step(this.craft, this.input, dt * 1, this.limit);
    if (quick > 1) this.craft.pos = plus(this.craft.pos, minus(this.craft.pos, before), quick - 1);
    if (edge > 0.25 && this.time - this.edgeAt > 12) {
      this.edgeAt = this.time;
      this.hooks.edge();
    }
    // 별에 부딪히면 아프지 않게 통 튕긴다.
    for (const s of this.list) {
      if (s.far > 30) continue;
      const d = minus(this.boat.pos, this.place(s)), r = size(d);
      if (r > radius + 1.5 || r < 1e-3) continue;
      const out = unit(d), speed = dot(this.craft.vel, out);
      if (speed > -2) continue;
      this.craft.vel = plus(plus(this.craft.vel, out, -speed * 1.75), out, 9);
      s.jelly = 1;
      s.spin = Math.max(s.spin, 0.5);
      this.boat.spin = 1;
      this.hooks.sound(s.meanings.length ? 'boing' : 'snore');
      this.burst(plus(this.place(s), out, radius), 'star', 14, 6);
      this.friends.chat(s.meanings.length ? 'bump' : 'bumpSleep');
    }
  }
  private travel(dt: number) {
    const trip = this.trip!;
    trip.t += dt / trip.total;
    const t = clamp(trip.t, 0, 1), u = smooth(t);
    const c = this.craft, before = c.pos;
    c.pos = at(trip.route, u);
    c.vel = dt ? plus([0, 0, 0], minus(c.pos, before), 1 / dt) : c.vel;
    const way = angles(along(trip.route, clamp(u + 0.05, 0, 1)));
    const lead = smooth(clamp(t / 0.34, 0, 1)), land = smooth(clamp((t - 0.55) / 0.45, 0, 1));
    const wayYaw = nearAngle(trip.yaw, way.yaw);
    const yaw = trip.yaw + (wayYaw - trip.yaw) * lead;
    const endYaw = nearAngle(yaw, trip.end.yaw);
    const goal = yaw + (endYaw - yaw) * land;
    const pitch = (trip.pitch + (clamp(way.pitch, -0.9, 0.9) - trip.pitch) * lead) * (1 - land) + trip.end.pitch * land;
    const turning = dt ? (goal - c.yaw) / dt : 0;
    c.bank = clamp(damp(c.bank, clamp(-turning * 0.1, -0.15, 0.15), 3, dt), -0.16, 0.16);
    c.turn = damp(c.turn, clamp(turning, -1.2, 1.2), 5, dt);
    c.yaw = goal;
    c.pitch = pitch;
    // 뜻에 어울리는 조각들이 길을 따라 흩날린다.
    if (t > 0.08 && t < 0.92) this.stream(trip.info.theme, dt);
    if (trip.t >= 1) this.finishTrip(true);
  }
  private rest(dt: number) {
    const pose = this.dockPose!, c = this.craft;
    // 숨 쉬듯 아주 조금 흔들려 입체감이 살아 있다.
    const swayX = Math.sin(this.time * 0.31) * 0.9, swayY = Math.sin(this.time * 0.23 + 1) * 0.55;
    const f = facing(pose.yaw, pose.pitch), right = unit(cross(f, [0, 1, 0]));
    const goal = plus(plus(pose.pos, right, swayX), [0, 1, 0], swayY);
    for (let i = 0; i < 3; i++) c.pos[i] = damp(c.pos[i], goal[i], 2.2, dt);
    c.yaw = damp(c.yaw, nearAngle(c.yaw, pose.yaw) - swayX * 0.02, 2.5, dt);
    c.pitch = damp(c.pitch, pose.pitch - swayY * 0.02, 2.5, dt);
    c.bank = damp(c.bank, 0, 3, dt);
    c.turn = damp(c.turn, 0, 4, dt);
    c.vel = [0, 0, 0];
  }
  private moveBoat(dt: number) {
    const b = this.boat, e = this.eye, dock = this.mode === 'dock';
    const wide = this.wide;
    const away = dock ? 15 : 9.2;
    const f = this.screen.dots[1] / 2 / Math.tan(e.fov / 2);
    const [w, h] = this.screen.dots;
    // 머물 때는 별 옆으로 비켜서 인사하고, 날 때는 앞장선다.
    const gx = dock ? (wide ? -0.36 * w : -0.31 * w) : 0;
    const gy = dock ? (wide ? -0.2 * h : 0.02 * h) : -0.2 * h;
    const drift = this.mode === 'fly' ? clamp(this.craft.turn, -1, 1) * 0.11 * w : this.mode === 'trip' ? clamp(this.craft.turn, -1, 1) * 0.08 * w : 0;
    const climb = this.mode === 'fly' ? clamp(this.craft.tilt + this.input.rise * 0.6, -1, 1) * 0.08 * h : 0;
    b.at[0] = damp(b.at[0], ((gx + drift) / f) * away, 2.6, dt);
    b.at[1] = damp(b.at[1], ((gy + climb) / f) * away, 2.6, dt);
    b.at[2] = damp(b.at[2] || away, away, 2.6, dt);
    b.hop = Math.max(0, b.hop - dt * 1.7);
    b.spin = Math.max(0, b.spin - dt * 1.15);
    b.joy = Math.max(0, b.joy - dt);
    const bob = Math.sin(this.time * 2.1) * 0.09 + Math.sin(b.hop * Math.PI) * 1.1 + (b.joy > 0 ? Math.abs(Math.sin(b.joy * 9)) * 0.34 : 0);
    b.pos = plus(plus(plus(e.pos, e.forward, b.at[2]), e.right, b.at[0]), e.up, b.at[1] + bob);
    const speed = size(this.craft.vel);
    if (!dock && speed > 5) {
      const lastSpot = this.trail.at(-1);
      if (!lastSpot || size(minus(lastSpot.p, b.pos)) > 0.55) this.trail.push({ p: [...b.pos], t: this.time });
    }
    while (this.trail.length && (this.time - this.trail[0].t > 2.6 || this.trail.length > 130)) this.trail.shift();
  }

  // ───────── 이펙트 ─────────
  bit(b: Partial<Bit> & { p: Vec; frame: number; w: number }) {
    if (this.bits.length > 420) this.bits.shift();
    const box = boxes[b.frame];
    this.bits.push({
      v: [0, 0, 0], life: 2, age: 0, h: (b.w * box[3]) / box[2], tint: [1, 1, 1], turn: 0, spin: 0,
      fall: 0, sway: 0, glow: 0, ...b,
    });
  }
  private look(theme: Theme) {
    const { bits, tints } = homes[theme];
    const name = bits[Math.floor(Math.random() * bits.length)];
    const tint = hex(tints[Math.floor(Math.random() * tints.length)]);
    return { frame: frame(name), w: frames[name][2] * 0.042, tint };
  }
  /** 폭죽처럼 퍼졌다가 살랑살랑 내려앉는다. */
  burst(p: Vec, theme: Theme, n: number, speed: number) {
    const { fall, sway } = homes[theme];
    for (let i = 0; i < n; i++) {
      const z = Math.random() * 2 - 1, a = Math.random() * tau, r = Math.sqrt(1 - z * z);
      const v = speed * (0.45 + Math.random() * 0.75);
      this.bit({
        ...this.look(theme), p: [...p], v: [Math.cos(a) * r * v, z * v + 1.4, Math.sin(a) * r * v],
        life: 1.7 + Math.random() * 1.6, spin: (Math.random() - 0.5) * 2.4, fall, sway, glow: theme === 'light' || theme === 'star' ? 1 : 0.35,
      });
    }
  }
  private stream(theme: Theme, dt: number) {
    const { fall, sway } = homes[theme];
    let n = dt * 34;
    n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
    const e = this.eye;
    for (let i = 0; i < n; i++) {
      // 앞쪽 둥근 굴 모양으로 태어나 배를 감싸며 뒤로 흐른다.
      const a = Math.random() * tau, r = 3.2 + Math.random() * 6;
      const p = plus(plus(plus(e.pos, e.forward, 26 + Math.random() * 22), e.right, Math.cos(a) * r), e.up, Math.sin(a) * r * 0.75);
      this.bit({
        ...this.look(theme), p, v: plus(plus([0, 0, 0], e.right, -Math.sin(a) * 2.2), e.up, Math.cos(a) * 2.2),
        life: 2.2 + Math.random(), spin: (Math.random() - 0.5) * 2, fall: fall * 0.3, sway, glow: 0.5,
      });
    }
  }

  // ───────── 그리기 ─────────
  private paint(dt: number) {
    const { solid, glow } = this.screen, e = this.eye, t = this.time;
    solid.reset();
    glow.reset();
    const front = plus([0, 0, 0], e.forward, -1);
    for (const s of this.list) this.paintStar(s, dt, front);
    this.paintLanes();
    for (const c of this.clouds) {
      const p = plus(e.pos, wrap(c.base, e.pos, sky)), d = size(minus(p, e.pos));
      if (d > sky / 2 || dot(minus(p, e.pos), e.forward) < -20) continue;
      if (this.list.some((s) => s.far < 260 && Math.abs(s.pos[0] - p[0]) < 17 && size(minus(s.pos, p)) < 17)) continue;
      if (d < 13 && t - c.hit > 6) {
        c.hit = t;
        this.hooks.sound('puff');
        this.friends.chat('cloud');
        this.burst(plus(e.pos, e.forward, 12), 'snow', 16, 5);
      }
      const art = boxes[c.frame];
      const fade = clamp((d - 9) / 22, 0, 1) * clamp((sky / 2 - d) / 40, 0, 1);
      solid.add(p[0], p[1] + Math.sin(t * 0.07 + c.w) * 2, p[2], 0, c.w, (c.w * art[3]) / art[2], c.frame, c.w % 2 > 1 ? 10 : 0, 1, 1, 1, fade * 0.97);
    }
    this.friends.paint(dt, solid, glow);
    this.paintRings();
    this.paintBits(dt);
    this.paintBoat();
    this.screen.render(e, t, this.glowing, plus([0, 0, 0], this.craft.vel, clamp(size(this.craft.vel) / 420, 0, 0.1)));
    this.placeLabels();
  }
  private paintStar(s: Star, dt: number, front: Vec) {
    const { solid, glow } = this.screen, e = this.eye, t = this.time;
    s.jelly = Math.max(0, s.jelly - dt * 0.8);
    s.spin = Math.max(0, s.spin - dt * 0.55);
    const gap = minus(s.pos, e.pos);
    s.far = size(gap);
    const inside = s !== this.here && s.far < 11;
    // 지나가는 배에게 길을 비켜 준다.
    const shy = inside && this.mode === 'trip' ? unit(minus(gap, plus([0, 0, 0], e.forward, dot(gap, e.forward)))) : [0, 0, 0];
    for (let i = 0; i < 3; i++) s.shift[i] = damp(s.shift[i], shy[i] * 8, 3, dt);
    const many = s.meanings.length > 1;
    if (many) this.rotate(s, dt);
    if (s.far > 340 || dot(gap, e.forward) < -8) return;
    const p = this.place(s);
    const q = Math.sin(s.jelly * 17) * s.jelly * 0.16;
    const fade = s === this.here ? 1 : clamp((s.far - 5) / 5, 0, 1);
    if (!s.meanings.length) {
      const f = frame(s.seed > 0.5 ? 'z_star' : 'z_moon'), box = frames[s.seed > 0.5 ? 'z_star' : 'z_moon'];
      const breath = 1 + Math.sin(t * 1.3 + s.seed * 20) * 0.025;
      const h = 6.6 * breath * (1 - q), w = ((6.6 * box[2]) / box[3]) * (1 + q);
      solid.add(...p, Math.sin(t * 0.6 + s.seed * 9) * 0.06, w, h, f, 0, 0.62, 0.66, 0.86, fade);
      if (s.far < 95) {
        const u = (t * 0.42 + s.seed) % 1;
        for (const k of [u, (u + 0.5) % 1]) {
          const z = plus(plus(p, e.right, 2.6 + k * 1.8 + Math.sin(k * 9) * 0.3), e.up, 2.2 + k * 3.4);
          solid.add(...z, 0.2, 0.7 + k * 0.7, 0.7 + k * 0.7, frame('zz'), 0, 0.8, 0.85, 1, (1 - k) * fade);
        }
      }
      return;
    }
    const face = Math.max(0, s.face), color = hex(s.meanings[Math.min(face, s.meanings.length - 1)].color);
    const lit = s === this.here ? 1 : s.seen ? 0.62 : 0.95;
    glow.add(...plus(p, e.forward, 1.5), 0, worldSize * 2.1, worldSize * 2.1, 0, 1, color[0], color[1], color[2], lit * (0.86 + 0.14 * Math.sin(t * 1.4 + s.seed * 30)) * fade);
    if (many) {
      const d = radius * 2;
      solid.add(...p, s.turn, d * (1 + q), d * (1 - q), frame('land'), 3, 1, 1, 1, fade, s.meanings.length, s.row);
      // 뜻마다 작은 집이나 나무가 서 있어 별과 함께 돌다가 뒤로 넘어간다.
      s.meanings.slice(0, 8).forEach((m, i) => {
        const lon = (i / s.meanings.length) * tau - s.turn, lat = 0.96;
        const y0 = Math.sin(lat), x0 = Math.sin(lon) * Math.cos(lat), z = Math.cos(lon) * Math.cos(lat);
        const x = Math.cos(0.2) * x0 + Math.sin(0.2) * y0, y = -Math.sin(0.2) * x0 + Math.cos(0.2) * y0;
        const name = worldFor(m.gloss, m.id).prop, box = frames[name];
        const h = 3.1 * (1 - q), w = (3.1 * box[2]) / box[3];
        // 별을 건드리면 집과 나무도 깜짝 놀라 폴짝 뛴다.
        const jump = Math.abs(Math.sin(s.jelly * 11 + i)) * s.jelly * 1.1;
        const base = plus(plus(plus(p, e.right, x * radius * (1 + q)), e.up, y * radius * (1 - q) + h * 0.43 + jump), front, z * radius + 0.05);
        solid.add(...base, -x * 0.42, w, h, frame(name), 0, 1, 1, 1, fade);
      });
    } else {
      const name = worldFor(s.meanings[0].gloss, s.meanings[0].id).planet, box = frames[name];
      // 고리나 큰 나무가 달린 그림도 공의 크기와 가운데를 똑같이 맞춘다.
      const [cx, cy, r] = balls[name], k = (radius * 1.12) / r;
      const w = box[2] * k * (1 + q), h = box[3] * k * (1 - q);
      const x = (box[2] / 2 - cx) * k * (1 + q), up = (cy - box[3] / 2) * k * (1 - q);
      const lean = Math.sin(t * 0.45 + s.seed * 12) * 0.05 + s.spin * Math.sin(t * 22) * 0.12;
      solid.add(...plus(plus(p, e.right, x), e.up, up), lean, w, h, frame(name), 0, 1, 1, 1, fade);
    }
    const crown = plus(p, e.up, radius + (many ? 3.4 : 3.6) + Math.sin(t * 2.2 + s.seed * 9) * 0.25);
    if (!s.seen && s.far < 230 && s !== this.here) {
      const box = frames.gift;
      solid.add(...crown, Math.sin(t * 3 + s.seed * 5) * 0.12, 2.3, (2.3 * box[3]) / box[2], frame('gift'), 0, 1, 1, 1, fade);
      glow.add(...crown, 0, 4.6, 4.6, 0, 1, 1, 0.86, 0.45, 0.7 * fade);
    }
    if (s === this.here && this.mode === 'dock') this.orbit(p, color);
  }
  /** 뜻이 앞을 볼 때는 천천히, 넘어갈 때는 빠르게 돈다. */
  private rotate(s: Star, dt: number) {
    const n = s.meanings.length, part = tau / n;
    const here = s === this.here;
    if (here && this.pinned !== undefined && this.time - this.pinnedAt < 13) {
      const goal = nearAngle(s.turn, this.pinned * part);
      s.turn = damp(s.turn, goal, 3.2, dt) + s.spin * dt * 9;
    } else {
      if (here) this.pinned = undefined;
      const u = (((s.turn / part) % 1) + 1) % 1;
      const slow = 0.14 + 0.86 * Math.sin(Math.PI * u) ** 2;
      s.turn += part * dt * (here ? 0.42 : 0.5) * slow + s.spin * dt * 9;
    }
    const face = ((Math.round(s.turn / part) % n) + n) % n;
    if (face === s.face) return;
    s.face = face;
    if (s.label) this.hooks.paint(s.label, s.char, face);
    // 아이가 고른 뜻으로 돌아가는 중에는 지나치는 뜻을 소개하지 않는다.
    if (here && this.mode === 'dock' && this.pinned === undefined) {
      this.hooks.facing(s.char, face);
      this.burst(plus(this.place(s), this.eye.up, radius), s.meanings[face].theme, 9, 3.4);
    }
  }
  private orbit(p: Vec, color: number[]) {
    const { solid, glow } = this.screen, e = this.eye;
    for (let i = 0; i < 18; i++) {
      const a = this.time * 0.5 + (i / 18) * tau, big = i % 6 === 0;
      const x = Math.cos(a) * radius * 1.75, z = Math.sin(a) * radius * 1.75;
      const at = plus(plus(plus(p, e.right, x), e.up, z * 0.24 + x * 0.16), e.forward, z);
      const w = big ? 0.85 : 0.34;
      solid.add(...at, 0, w, w, frame(big ? 'spark' : 'bee'), 0, 0.6 + color[0] * 0.4, 0.6 + color[1] * 0.4, 0.6 + color[2] * 0.4, 1);
      if (big) glow.add(...at, 0, 2.4, 2.4, 0, 1, color[0], color[1], color[2], 0.8);
    }
  }
  /** 이어진 별 사이의 별사탕 길. 잠든 별로 가는 길은 아직 어둡다. */
  private paintLanes() {
    const { solid, glow } = this.screen, e = this.eye, t = this.time;
    const sweets = ['#ffd1e3', '#ffe9a8', '#c6f2ff', '#d9ccff', '#c9f7cf'].map(hex);
    const candy = frame('candy'), dim = frame('dot');
    for (const lane of this.lanes) {
      const { from, to, eaten, sweet } = lane, n = eaten.length;
      if (from.far > 230 && to.far > 230) continue;
      const line = minus(to.pos, from.pos), d = size(line);
      const flat = unit(cross(line, [0, 1, 0]));
      const mine = this.here && (from === this.here || to === this.here);
      for (let i = 0; i < n; i++) {
        const u = (6.5 + (i + 0.5) * ((d - 13) / n)) / d;
        // 거의 직선이라 먼저 직선 위에서 멀거나 등 뒤인 것을 거른다.
        const gx = from.pos[0] + line[0] * u - e.pos[0], gy = from.pos[1] + line[1] * u - e.pos[1], gz = from.pos[2] + line[2] * u - e.pos[2];
        if (gx * gx + gy * gy + gz * gz > 18000 || gx * e.forward[0] + gy * e.forward[1] + gz * e.forward[2] < -3) continue;
        const bow = Math.sin(u * Math.PI) * d * 0.06;
        const p = plus(plus(from.pos, line, u), flat, bow);
        const far = size(minus(p, e.pos));
        if (far > 130 || far < 4) continue;
        if (!sweet) {
          if (i % 2 === 0) solid.add(...p, 0, 0.3, 0.3, dim, 0, 0.36, 0.42, 0.78, clamp((150 - far) / 90, 0, 0.7));
          continue;
        }
        if (t - eaten[i] < 24 || (!mine && i % 2)) continue;
        p[1] += Math.sin(t * 1.7 + i * 0.8) * 0.16;
        const c = sweets[(i + from.row) % 5];
        const w = mine ? 0.72 : 0.58;
        solid.add(...p, Math.sin(t + i) * 0.3, w, w, candy, 0, c[0], c[1], c[2], clamp((130 - far) / 60, 0, 1) * clamp((far - 4) / 5, 0, 1));
        if (mine && far < 70 && (Math.floor(t * 5) + i) % 7 === 0) glow.add(...p, 0, 2.2, 2.2, 0, 1, c[0], c[1], c[2], 0.75);
        if (size(minus(p, this.boat.pos)) < 2.1 && this.mode !== 'dock') {
          eaten[i] = t;
          this.sweetScale = t - this.sweetAt < 1.6 ? this.sweetScale + 1 : 0;
          this.sweetAt = t;
          this.sweeten(1);
          this.hooks.sound('candy', this.sweetScale);
          for (let k = 0; k < 4; k++)
            this.bit({ p: [...p], frame: frame('plus'), w: 0.4, tint: c, life: 0.6, v: [(Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6] });
        }
      }
    }
  }
  /** 여행길에 떠 있는 빛 고리. 배가 지나가면 음이 하나씩 올라가며 퍼진다. */
  private paintRings() {
    const trip = this.trip;
    if (!trip) return;
    const { solid, glow } = this.screen, t = this.time;
    const color = hex(trip.star.meanings[Math.max(0, trip.star.face)]?.color ?? '#ffe08a');
    const now = smooth(clamp(trip.t, 0, 1)) + 9 / Math.max(20, trip.route.span);
    this.rings.forEach((ring, i) => {
      if (ring.done < 0 && now >= ring.u) {
        ring.done = t;
        this.hooks.sound('candy', i + 2);
        this.boat.joy = Math.max(this.boat.joy, 0.28);
        this.burst(this.boat.pos, trip.info.theme, 6, 5);
      }
      const past = ring.done < 0 ? 0 : (t - ring.done) / 0.9;
      if (past >= 1) return;
      const way = along(trip.route, ring.u);
      const x = unit(cross(way, [0, 1, 0])), y = cross(x, way);
      const p = plus(at(trip.route, ring.u), y, -1.7);
      const d = size(minus(p, this.eye.pos));
      if (d > 120) return;
      const r = 3.5 + Math.sin(t * 3 + i) * 0.15 + past * 4, fade = (1 - past) * clamp((120 - d) / 40, 0, 1) * clamp((d - 2) / 4, 0, 1);
      for (let k = 0; k < 20; k++) {
        const a = (k / 20) * tau + t * 0.7 * (i % 2 ? 1 : -1), big = k % 5 === 0;
        const at2 = plus(plus(p, x, Math.cos(a) * r), y, Math.sin(a) * r);
        const w = big ? 1 : 0.5;
        solid.add(...at2, a, w, w, frame(big ? 'candy' : 'bee'), 0, 0.55 + color[0] * 0.45, 0.55 + color[1] * 0.45, 0.55 + color[2] * 0.45, fade);
        if (big) glow.add(...at2, 0, 2.6, 2.6, 0, 1, color[0], color[1], color[2], 0.8 * fade);
      }
    });
  }
  private paintBits(dt: number) {
    const { solid, glow } = this.screen, t = this.time;
    this.bits = this.bits.filter((b) => (b.age += dt) < b.life);
    for (const b of this.bits) {
      b.v = [b.v[0] * (1 - dt * 1.3), b.v[1] * (1 - dt * 1.3) - b.fall * dt, b.v[2] * (1 - dt * 1.3)];
      b.p = plus(b.p, b.v, dt);
      b.turn += b.spin * dt;
      const x = b.sway * Math.sin(t * 2.4 + b.spin * 9) * dt;
      b.p = plus(b.p, this.eye.right, x);
      // 눈앞을 스치는 조각은 화면을 가리지 않게 흩어진다.
      const a = clamp((b.life - b.age) / 0.7, 0, 1) * clamp(b.age / 0.12, 0, 1) * clamp((size(minus(b.p, this.eye.pos)) - 4) / 4, 0, 1);
      solid.add(...b.p, b.turn, b.w, b.h, b.frame, 0, b.tint[0], b.tint[1], b.tint[2], a);
      if (b.glow) glow.add(...b.p, 0, b.w * 3.2, b.w * 3.2, 0, 1, b.tint[0], b.tint[1], b.tint[2], a * b.glow * 0.8);
    }
  }
  private paintBoat() {
    const { solid, glow } = this.screen, b = this.boat, t = this.time, e = this.eye;
    const turn = this.craft.turn, dock = this.mode === 'dock';
    const name = dock || b.joy > 0.3 ? 'boatF' : Math.abs(turn) > 0.34 ? 'boatL' : 'boat';
    const box = frames[name];
    const h = (dock ? 4.1 : 2.5) * (this.wide ? 1 : 0.76) * (b.at[2] / (dock ? 15 : 9.2));
    const w = (h * box[2]) / box[3];
    const flip = name === 'boatL' ? turn > 0 : name === 'boatF' && dock;
    const squash = Math.sin(b.hop * 12) * b.hop * 0.12;
    const lean = Math.sin(t * 1.3) * 0.045 - clamp(turn, -1, 1) * 0.14 + b.spin * b.spin * tau * 2;
    solid.add(...b.pos, lean, w * (1 + squash), h * (1 - squash), frame(name), flip ? 10 : 0);
    glow.add(...plus(b.pos, e.forward, 0.3), 0, h * 2, h * 2, 0, 1, 1, 0.74, 0.36, 0.66 + 0.1 * Math.sin(t * 5));
    // 지나온 자리에 무지개 점들이 천천히 사라진다.
    this.trail.forEach(({ p, t: born }, i) => {
      const u = (t - born) / 2.6;
      const near = clamp((size(minus(p, e.pos)) - 5.2) / 2.4, 0, 1);
      if (!near) return;
      rainbow.forEach((c, k) => {
        if ((i + k) % 2) return;
        const y = (k - 3) * 0.13 - 0.62 + Math.sin(born * 3) * 0.06;
        const at = plus(p, e.up, y - u * 0.4);
        solid.add(...at, 0, 0.17, 0.17, frame('dot'), 0, c[0], c[1], c[2], (1 - u) * near);
      });
      const { bits } = tails[this.tail];
      if (i % (this.tail ? 4 : 9)) return;
      const name = bits[i % bits.length], w = frames[name][2] * 0.05;
      solid.add(...plus(plus(p, e.up, -0.5 - u * 1.4 + Math.sin(born * 7) * 0.5), e.right, Math.sin(born * 5) * 0.6), t * 0.8 + born, w, (w * frames[name][3]) / frames[name][2], frame(name), 0, 1, 1, 0.94, (1 - u) * near);
    });
  }

  // ───────── 글자와 말풍선 ─────────
  private placeLabels() {
    const k = this.dotSize, [w, h] = this.screen.dots;
    const shown = this.list
      .filter((s) => s.meanings.length && s.far < 190)
      .map((s) => ({ s, p: this.at(this.place(s)) }))
      .filter(({ p, s }) => p[2] > 5 && p[0] > -10 && p[0] < w + 10 && p[1] > -10 && p[1] < h + 10 && (s === this.here || s.far > 9))
      .sort((a, b) => a.p[2] - b.p[2]);
    const taken: { x: number; y: number; r: number }[] = [];
    // 고래나 거북 뒤로 지나가는 별은 글자도 함께 가려진다.
    const covers = this.friends.shapes();
    const live = new Set<Star>();
    for (const { s, p } of shown) {
      if (live.size >= 26) break;
      const r = (this.scale(p[2]) * radius) | 0;
      const here = s === this.here && this.mode === 'dock';
      if (r < 6 && !here) continue;
      // 앞에 있는 별과 그 위의 집, 나무에 가린 별은 글자도 숨긴다.
      if (covers.some((o) => o.z < p[2] && Math.abs(o.x - p[0]) < o.w && Math.abs(o.y - p[1]) < o.h)) continue;
      if (taken.some((o) => {
        const dx = p[0] - o.x, dy = p[1] - o.y;
        return Math.hypot(dx, dy) < o.r + r * 0.4 + 3 || (Math.abs(dx) < o.r * 0.9 && dy < 0 && dy > -o.r * 2.1);
      })) continue;
      taken.push({ x: p[0], y: p[1], r });
      live.add(s);
      const el = s.label ?? this.makeLabel(s);
      // 도트 글꼴이 깨지지 않도록 크기를 열두 점 단위로 맞춘다.
      const size12 = clamp(Math.round((r * k * 1.05) / 12), 1, 8) * 12;
      const font = Math.max(size12, 18) + 'px';
      if (el.style.fontSize !== font) el.style.fontSize = font;
      el.hidden = false;
      el.classList.remove('edge');
      el.classList.toggle('here', here);
      el.classList.toggle('small', size12 < 24);
      const y = p[1] + r * (s.meanings.length > 1 ? 0.12 : 0.2);
      el.style.transform = `translate3d(${Math.round(p[0] * k)}px,${Math.round(y * k)}px,0) translate(-50%,-50%)`;
      el.style.opacity = String(clamp((200 - s.far) / 60, 0.25, 1));
    }
    if (this.mode === 'fly') this.guide(live, k, w, h);
    this.scent(k, w, h);
    for (const s of this.list) if (s.label && !live.has(s) && !s.label.hidden) s.label.hidden = true;
    if (!this.bubble.hidden) {
      // 머물 때는 별 글자를 가리지 않게 배 옆에서 말한다.
      const dock = this.mode === 'dock', beside = dock || this.wide;
      this.bubble.classList.toggle('beside', beside);
      const p = this.at(plus(this.boat.pos, this.eye.up, beside ? 0 : 1.7));
      if (beside) {
        const [wide, tall] = this.bubbleSize;
        const x = clamp(p[0] * k + this.scale(p[2]) * (dock ? 1.9 : 1.15) * k + 16, 16, Math.max(16, w * k - wide - 16));
        const y = clamp(p[1] * k - tall / 2, 130, h * k - 126 - tall);
        this.bubble.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
        return;
      }
      const half = this.bubbleSize[0] / 2 + 10;
      const x = clamp(p[0] * k, half, Math.max(half, w * k - half));
      const y = clamp(p[1] * k, 130 + this.bubbleSize[1], h * k - 130);
      this.bubble.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0) translate(-50%,-100%)`;
      this.bubble.style.setProperty('--tail', clamp(p[0] * k - x, -half + 24, half - 24) + 'px');
    }
  }
  /** 가까운 별이 화면 밖에 있으면 가장자리에서 방향을 알려 준다. 아이가 길을 잃지 않게 한다. */
  private guide(live: Set<Star>, k: number, w: number, h: number) {
    const near = this.list.filter((s) => s.meanings.length && !live.has(s) && s.far < 150).sort((a, b) => a.far - b.far);
    for (const s of near.slice(0, live.size > 4 ? 1 : 3)) {
      const el = s.label ?? this.makeLabel(s);
      live.add(s);
      el.hidden = false;
      el.classList.add('edge');
      el.style.fontSize = '24px';
      el.style.opacity = '1';
      this.toEdge(el, s.pos, k, w, h);
    }
  }
  private toEdge(el: HTMLElement, pos: Vec, k: number, w: number, h: number) {
    const gap = minus(pos, this.eye.pos);
    const x = dot(gap, this.eye.right), y = dot(gap, this.eye.up);
    const a = Math.atan2(-y, x);
    const rx = (w * k) / 2 - 46, top = 150, bottom = 176, ry = (h * k - top - bottom) / 2;
    const m = 1 / Math.max(Math.abs(Math.cos(a)) / rx, Math.abs(Math.sin(a)) / ry);
    el.style.setProperty('--way', a + 'rad');
    // 바로 아래쪽은 배가 있으니 옆으로 비켜 놓는다.
    let left = Math.cos(a) * m;
    if (y < 0 && Math.abs(left) < 120 && Math.sin(a) * m > ry * 0.5) left = Math.min(120, rx) * (left < 0 ? -1 : 1);
    el.style.transform = `translate3d(${Math.round((w * k) / 2 + left)}px,${Math.round(top + ry + Math.sin(a) * m)}px,0) translate(-50%,-50%)`;
  }
  /** 수첩에서 고른 친구가 있는 쪽을 가리킨다. 가는 것은 아이의 몫이다. */
  private hunt?: { kind: string; el: HTMLElement };
  seek(kind: string, el: HTMLElement) {
    this.hunt?.el.remove();
    el.classList.add('voy-star', 'edge', 'voy-hunt');
    this.labels.append(el);
    this.hunt = { kind, el };
    this.depart();
  }
  found(kind: string) {
    if (this.hunt?.kind !== kind) return;
    this.hunt.el.remove();
    this.hunt = undefined;
  }
  private scent(k: number, w: number, h: number) {
    if (!this.hunt) return;
    const { el, kind } = this.hunt, pos = this.friends.where(kind);
    if (!pos) return;
    const p = this.at(pos);
    const inside = p[2] > 0 && p[0] > 30 && p[0] < w - 30 && p[1] > 80 && p[1] < h - 90;
    el.hidden = this.mode === 'dock';
    el.classList.toggle('spot', inside);
    if (inside) el.style.transform = `translate3d(${Math.round(p[0] * k)}px,${Math.round((p[1] - this.scale(p[2]) * 5) * k - 40)}px,0) translate(-50%,-50%)`;
    else this.toEdge(el, pos, k, w, h);
  }
  private makeLabel(s: Star) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'voy-star';
    // 손가락은 별 그림을 바로 누르고, 글쇠와 화면 낭독기는 이 단추를 쓴다.
    el.onclick = () => {
      if (s !== this.here) this.hooks.land(s.char);
    };
    this.labels.append(el);
    s.label = el;
    this.hooks.paint(el, s.char, Math.max(0, s.face));
    return el;
  }
  /** 콩별이의 말. 글자가 톡톡 찍힌다. 풍선 크기는 처음부터 끝까지 같다. */
  private saying = 0;
  private bubbleSize = [0, 0];
  say(text: string, seconds = 3.6) {
    const id = ++this.saying, b = this.bubble;
    b.hidden = false;
    const typed = document.createElement('span'), rest = document.createElement('span');
    rest.style.visibility = 'hidden';
    b.replaceChildren(typed, rest);
    this.root.querySelector('.voy-live')!.textContent = text;
    const letters = [...text];
    rest.textContent = text;
    this.bubbleSize = [b.offsetWidth, b.offsetHeight];
    let n = 0;
    const type = () => {
      if (id !== this.saying) return;
      n = Math.min(letters.length, n + 1);
      typed.textContent = letters.slice(0, n).join('');
      rest.textContent = letters.slice(n).join('');
      if (n < letters.length) setTimeout(type, 28);
      else setTimeout(() => {
        if (id === this.saying) b.hidden = true;
      }, seconds * 1000);
    };
    type();
  }
  hush() {
    this.saying++;
    this.bubble.hidden = true;
  }
}
