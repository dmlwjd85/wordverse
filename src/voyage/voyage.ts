import { keep } from './keep';
import { Crossing, maxTrips, readRoads, roadLevel } from './roads';
import { paintFlyby, WayArt } from './wayArt';
import { chase, RailView, Skyways } from './skyway';
import { Pilot } from './pilot';
import { FlightMeter } from './flightMeter';
import { FlightPace, toMap } from './flightPace';
import { Wheels } from './wheels';
import { ContactLog } from './impact';
import { ImpactVoices } from './impactVoice';
import { PlanetReply } from './impactArt';
import { cameraTime, pan, steady } from './comfort';
// 도트 우주 여행. 별(글자) 사이를 콩별이의 돛단배로 날아다닌다.
import { activityNow, cancelStudy, studyFrame } from '../activity';
import type { Eye, Scene } from './screen';
import { WorldSurface } from './worldSurface';
import { balls, boxes, frame, frames, Library } from './atlas';
import type { Ride } from './attractions';
import { Garden, lushAt } from './garden';
import { ahead0, laneGap, Leg, wideFor } from './ride';
import { railAt, railFrame } from './rail';
import { burnt, engine, noTune, shipView, wingView, ships, type Engine } from './fleet';
import { zoneAt, zones, type Zone } from './zones';
import { homes, worldFor, type Theme } from './theme';
import { Friends, wrap } from './friends';
import { Pad } from './pad';
import {
  along, angles, at, bend, clamp, contactFraction, cross, damp, dot, facing, minus, nearAngle, newCraft, plus,
  size, smooth, step, still, tripTime, unit, type Craft, type Route, type Vec,
} from './steer';

export type Meaning = { id: string; root?: string; rank?: number; gloss: string; color: string; theme: Theme; ride: Ride };
export type Port = {
  char: string;
  pos: Vec;
  meanings: Meaning[]; // 비어 있으면 아직 잠든 별
  day?: number; // 잠든 별이 깨어나는 날
  dreams: Ride[]; // 깨어나면 생길 놀이기구. 그림자로만 보인다
  seen: boolean;
};
const goldTone = [1, .81, .24];
export type Lane = { a: string; b: string; known: boolean };
export type Trip = { road?: string; word?: string; theme: Theme; scene?: Zone };
/** 미니게임이 우주를 잠깐 빌려 쓰는 방법. */
export type Play = {
  frame(dt: number): void;
  camera?: boolean; // 화면을 놀이가 직접 움직인다
  solo?: boolean; // 별과 동네를 잠시 치운다
  paint?(): void;
  touch?(char: string): void; // 배가 별에 닿았다
  tap?(x: number, y: number): boolean;
  previewing?: boolean; // 이동 신호가 켜져 있을 때는 손을 뗄 때 답을 내지 않는다.
  steer?: boolean; // 열차를 타는 놀이
  hides?: boolean; // 별의 뜻을 숨긴다
  pad?: 'stick' | 'none'; // 쓰지 않는 조종기를 치운다
};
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
  drift(dt: number, free: boolean, near?: string): void;
  dry(): void; // 연료가 다 떨어졌다
};
export type Star = Port & {
  words: number; // 이어진 배운 낱말의 수
  row: number; // 뜻 빛깔 줄
  turn: number; // 자전 각도
  spin: number; // 간지럼 타며 도는 빠르기
  jelly: number; // 말랑말랑 흔들림 0..1
  face: number; // 지금 앞을 보는 뜻
  far: number;
  shift: Vec; // 살짝 비켜선 만큼
  seed: number;
  label?: HTMLButtonElement;
  labelFace?: number;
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
const seat = 2.9; // 철길에서 눈까지의 높이
const stay = 8.5; // 역에 머무는 초
/** 글자별이 없는 곳의 하늘빛. */
const hollow = [[5, 7, 20], [8, 10, 28], [12, 15, 38], [18, 21, 48], [25, 28, 58], [33, 37, 70], [42, 47, 82], [54, 60, 96]];
const quietLines = [
  '여긴 글자별이 없어서 조용하네. 저기 반짝이는 쪽으로 가 볼까?',
  '쉿… 아무 소리도 안 들려. 글자별 동네로 돌아가자!',
  '별 하나만 깨우면 여기도 놀이동산이 될 텐데!',
];
const sky = 300; // 구름이 되풀이되는 상자의 한 변
const tau = Math.PI * 2;
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
const sweets = ['#ffd1e3', '#ffe9a8', '#c6f2ff', '#d9ccff', '#c9f7cf'].map(hex);
const hash = (s: string) => {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) / 4294967296;
};
const rainbow = ['#ff8fa8', '#ffb877', '#ffe98a', '#9df0ae', '#8fd6ff', '#b4adff', '#e6a8ff'].map(hex);

export class Voyage {
  root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private screen: WorldSurface;
  private labels: HTMLElement;
  private bubble: HTMLElement;
  private readonly contacts = new ContactLog();
  private readonly impactVoices = new ImpactVoices();
  private justHit = false;
  private readonly reply: PlanetReply;
  private contactPoint: Vec = [0, 0, 0];
  private stars = new Map<string, Star>();
  private list: Star[] = [];
  private roads = readRoads(keep.json('roads'));
  private knownRoads = new Set<string>();
  private crossing = new Crossing();
  private nearbyArt?: WayArt;

  reloadRoads(switched: boolean) {
    this.roads = readRoads(keep.json('roads'));
    for (const l of this.lanes) l.level = l.known ? roadLevel(this.roads[l.word] ?? 0) : 0;
    this.nearbyArt = undefined;
    if (!switched) return;
    this.crossing.reset();
    if (this.trip) this.trip.info.road = undefined;
  }
  roadCount(word: string) {
    return this.knownRoads.has(word) ? this.roads[word] ?? 0 : undefined;
  }
  private completeRoad(word: string) {
    const old = this.roadCount(word);
    if (old === undefined || old >= maxTrips) return;
    const count = this.roads[word] = old + 1;
    const lane = this.lanes.find(l => l.word === word);
    if (lane) lane.level = roadLevel(count);
    keep.set('roads', JSON.stringify(this.roads), true);
    this.root.dispatchEvent(new CustomEvent('voyage-road', { detail: { word, count } }));
    if (count === 5) this.burst(this.boat.pos, 'light', 18, 6);
  }
  private skyways = new Skyways([]);
  private flow = 1;
  private railContact?: Vec;
  private railTravel = 0;
  private lanes: { word: string; level: number; from: Star; to: Star; known: boolean; sweet: boolean; center: Vec; bound: number; points: Float32Array; eaten: Float64Array }[] = [];
  private bits: Bit[] = [];
  private clouds: { base: Vec; w: number; frame: number; hit: number }[] = [];
  friends: Friends;
  readonly garden: Garden;
  readonly library: Library;
  /** 달리는 열차길. */
  leg?: Leg;
  private legShown = 0;
  play?: Play;
  /** 글자별 동네의 기운. 0이면 고요한 빈 우주다. */
  lush = 0.4;
  private lights: { pos: Vec; grow: number }[] = [];
  private mood: number[] = zones.map((_, i) => (i ? 0 : 1));
  private scenery: Scene = { warm: new Float32Array(24), cool: new Float32Array(24), mist: [0.07, 0.07, 0.2], lush: 0, glow: 0, rays: 0, dance: 0, haze: 1, wide: [], shown: 0 };
  private quietFor = 0;
  /** 부스터 별빛. 글자별 가까이에서 빨리 찬다. */
  spark = 1;
  /** 연료. 차고에서 퀴즈로 채운다. */
  tank = 1;
  engine: Engine = engine(ships[0], noTune());
  ship: { front: string; back: string; hue: number; lamp: number[]; mascot?: string } = { front: 'boatF', back: 'boat', hue: 0, lamp: [1, 0.74, 0.36] };
  private pausedForPanel = false;
  get parked() { return this.pausedForPanel; }
  set parked(on: boolean) {
    this.pausedForPanel = on;
    if (on) this.meter?.reset();
    if (on) this.impactVoices.stop();
  }
  // Route from the crane dock. Reserved fuel for just these three flights.
  freight?: number;
  carry(char: string, index: number, cargo: number) {
    if (this.mode === 'trip' || this.mode === 'ride') this.finishTrip(false);
    this.freight = cargo;
    this.hold = undefined;
    this.pad.clear();
    const star = this.stars.get(char)!;
    this.pinned = index;
    this.pinnedAt = this.time;
    // Even at the right star the loading bay is on the other side.
    const dir = this.docked === char ? facing(this.craft.yaw + 1.45, 0) : unit(minus(star.pos, this.craft.pos));
    this.startTrip(star, { theme: star.meanings[index].theme }, this.pose(star, dir));
  }
  stopFreight() {
    if (this.freight !== undefined && this.mode === 'trip') this.finishTrip(false);
    this.freight = undefined;
    this.parked = false;
    this.odo = undefined;
  }
  private odo?: Vec; // 앞 장면의 자리
  private dryAt = -99;
  private lowSaid = false;
  private kick = 0;
  private wind = 0;
  private baseFov = 1;
  private railView?: RailView;
  private pad: Pad;
  private input = still();
  private craft: Craft = newCraft([0, 0, 0]);
  private eye: Eye = { pos: [0, 0, 0], right: [1, 0, 0], up: [0, 1, 0], forward: [0, 0, -1], fov: 1 };
  private wheels = new Wheels();
  private parking = document.createElement('button');
  private berth?: Star;
  private selectedBerth?: Star;
  private aiming?: Star;
  private mode: 'dock' | 'fly' | 'trip' | 'ride' | 'play' = 'fly';
  here?: Star;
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
  private dotSize = 1;
  private displayScale = 1;
  private scene = 0;
  private readonly touch = matchMedia('(pointer: coarse)').matches;
  private readonly meter?: FlightMeter;
  private readonly pilot: Pilot;
  private readonly pace = new FlightPace(this.touch);
  private get sparse() { return this.pace.sparse || this.screen.fastFlight; }
  // Far decoration fades before it becomes subpixel noise. This only limits
  // dressing; planets, selectable words and near-field rewards remain active.
  get detailRange() { return this.screen.fastFlight ? 60 : this.pace.scale <= .25 ? 56 : this.sparse ? 92 : 168; }
  private glowing = 0;
  private hold?: { id: number; x: number; y: number; at: number; fly: boolean };
  private pinch?: number;
  private fingers = new Map<number, { x: number; y: number }>();
  private edgeAt = -99;
  private boost = 0;
  private pinned?: number; // 아이가 고른 뜻
  private pinnedAt = -99;
  wide = true;
  private sweetScale = 0;
  private sweetAt = -9;
  auto = false;
  tail = 0;
  private rings: { u: number; done: number }[] = [];
  private tickles = 0;
  private tickleAt = -9;
  private autoAt = 0;
  private studying = false;
  candies = 0;

  private hooks: Hooks;
  constructor(host: HTMLElement, before: Element, hooks: Hooks) {
    this.hooks = hooks;
    this.root = document.createElement('div');
    this.root.className = 'voy';
    // Don't expose controls before the first authenticated chart is installed.
    this.root.hidden = true;
    this.root.innerHTML =
      '<canvas class="voy-space" aria-hidden="true"></canvas><div class="voy-labels"></div>' +
      '<div class="voy-say" aria-hidden="true" hidden></div><div class="voy-live" role="status"></div>';
    this.canvas = this.root.querySelector('canvas')!;
    this.canvas.after(this.eclipse);
    this.pilot = new Pilot(this.eclipse);
    this.eclipse.className = 'voy-eclipse';
    this.labels = this.root.querySelector('.voy-labels')!;
    this.bubble = this.root.querySelector('.voy-say')!;
    this.reply = new PlanetReply(this.root);
    this.screen = new WorldSurface(this.canvas, this.touch, (replacement) => {
      this.canvas = replacement;
    }, () => {
      this.hide();
      this.root.dispatchEvent(new Event('voyage-lost', { bubbles: true }));
    });
    this.library = new Library(this.screen);
    this.garden = new Garden(this);
    host.insertBefore(this.root, before);
    this.pad = new Pad(this.root, this.input, () => this.wake(), () => this.blast());
    // Bank on the input task itself, even when a slow frame or composition
    // is pending. Only the normal simulation may spawn trails or advance time.
    this.pad.steerPilot = () => {
      if (this.pilot.visible && this.mode === 'fly' && !this.play && !this.auto && this.freight === undefined)
        this.paintBoat(true);
    };
    if (new URLSearchParams(location.search).get('perf') === '1') {
      this.meter = new FlightMeter(this.root);
    }
    this.pad.observeMove = (event) => {
      const at = event.timeStamp > 1e12 ? event.timeStamp - performance.timeOrigin : event.timeStamp;
      if (at > 0) this.pace.inputDelay(performance.now() - at);
      this.meter?.input(event);
    };
    this.friends = new Friends(this);
    this.parking.type = 'button';
    this.parking.className = 'voy-button voy-park main cursor-interaction';
    this.parking.hidden = true;
    this.parking.onclick = () => {
      const s = this.berth;
      if (!s || this.mode !== 'fly' || this.play || this.parked || size(minus(s.pos, this.craft.pos)) > 39) return;
      this.impactVoices.stop();
      this.reply.clear();
      this.berth = this.selectedBerth = undefined;
      this.parking.hidden = true;
      this.craft.vel = [0,0,0];
      this.pad.clear();
      if (s.meanings.length) this.hooks.land(s.char);
      else this.hooks.sleeper(s);
    };
    this.root.append(this.parking);
    this.listen();
  }
  private graphicsReady=false;
  async prepareShip(){
    if(!this.graphicsReady)return;
    const {front,back,mascot}=this.ship;
    const layers=new Set([front,back,mascot].flatMap(name=>name&&frames[name] ? [frames[name][4]]:[]));
    await Promise.all([...layers].map(i=>this.library.layer(i).catch(()=>undefined)));
  }
  async load() {
    await this.screen.start();
    this.graphicsReady=true;
    await Promise.all([this.library.layer(0),this.prepareShip()]);
    void this.library.group('ways').catch(() => {});
    void this.library.group('ride').catch(() => {});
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
    this.impactVoices.stop();
    this.reply.clear();
    this.contacts.clear();
    // Rebuilding the chart replaces Star objects but may reuse their DOM nodes.
    for (const star of this.lastLabels) if (star.label) star.label.hidden = true;
    this.lastLabels.clear();
    const old = this.stars, words = new Map<string, number>();
    for (const { a, b, known } of lanes) if (known) for (const c of [a, b]) words.set(c, (words.get(c) ?? 0) + 1);
    this.stars = new Map();
    this.list = ports.map((port, row) => {
      const was = old.get(port.char);
      old.delete(port.char);
      const seed = hash(port.char);
      const star: Star = {
        turn: seed * tau, spin: 0, jelly: 0, face: -1, far: 0, shift: [0, 0, 0], seed, ...was, ...port, row, words: words.get(port.char) ?? 0,
      };
      star.labelFace = undefined;
      if (was && was.meanings.length !== port.meanings.length) star.face = -1;
      this.stars.set(port.char, star);
      return star;
    });
    for (const gone of old.values()) gone.label?.remove();
    const kept = new Map(this.lanes.map((l) => [l.from.char + l.to.char, l.eaten]));
    this.lanes = lanes.flatMap(({ a, b, known }) => {
      const from = this.stars.get(a), to = this.stars.get(b);
      if (!from || !to || from === to) return [];
      const line = minus(to.pos, from.pos), d = size(line);
      const n = Math.max(known ? 2 : 0, Math.floor((d - 13) / 4.6));
      // The path stays fixed until the map changes. Animate the treats only.
      const flat = unit(cross(line, [0, 1, 0])), points = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const u = d < 23 ? .28 + .44 * i : (6.5 + (i + 0.5) * ((d - 13) / n)) / d;
        const bow = Math.sin(u * Math.PI) * d * 0.06;
        for (let j = 0; j < 3; j++) points[i * 3 + j] = from.pos[j] + line[j] * u + flat[j] * bow;
      }
      const eaten = kept.get(a + b);
      // The bow never exceeds 6% of the line. Bound the entire ribbon so
      // distant lanes can be rejected without visiting each candy.
      const center = plus(from.pos, line, .5), bound = d * .56 + .2;
      return [{ word: a + b, level: known ? roadLevel(this.roads[a + b] ?? 0) : 0, from, to, known, points, center, bound, sweet: known, eaten: eaten?.length === n ? eaten : new Float64Array(n).fill(-1e9) }];
    });
    this.knownRoads = new Set(this.lanes.filter(l => l.known).map(l => l.word));
    this.nearbyArt = undefined;
    this.crossing.reset();
    this.skyways = new Skyways(this.lanes);
    this.screen.colors(this.list.map((s) => s.meanings.map((m) => hex(m.color))));
    const awake = this.list.filter((s) => s.meanings.length);
    // 가장 먼 깨어난 별보다 조금 더 멀리까지 갈 수 있다. 별을 깨울수록 우주가 넓어진다.
    this.limit = Math.max(150, ...awake.map((s) => size(s.pos) + 45));
    this.glowing = Math.min(1, 0.35 + Math.sqrt(awake.length / 190) * 0.65);
    this.friends.settle(this.list, awake.length);
    this.garden.settle(this.list);
    this.lights = this.garden.lights;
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
  get landing() {
    return (this.mode === 'trip' && !!this.trip && this.trip.t > 0.72) || (this.mode === 'ride' && !!this.leg && this.leg.len - this.leg.s < 26);
  }
  get dots() {
    return this.screen.dots;
  }
  /** 화면의 점 하나가 차지하는 크기(px). */
  get grain() {
    return this.dotSize;
  }
  get brushes() {
    return { solid: this.screen.solid, glow: this.screen.glow };
  }
  get docked() {
    return this.mode === 'dock' ? this.here?.char : undefined;
  }
  get traveling() {
    return this.mode === 'trip' || this.mode === 'ride';
  }
  get riding() {
    return this.mode === 'ride';
  }

  // ───────── 켜고 끄기 ─────────
  show() {
    if (this.running) return;
    this.running = true;
    this.pace.resetWorld();
    this.root.hidden = false;
    this.last = activityNow();
    const tick = (now: number) => {
      if (!this.running) return;
      // 차고 안에 있는 동안에는 우주를 그리지 않아 기기가 쉰다.
      if (this.parked) this.last = now;
      else this.frame(now);
      this.frameId = studyFrame(tick);
    };
    this.frameId = studyFrame(tick);
  }
  hide() {
    this.meter?.reset();
    this.impactVoices.reset();
    this.reply.clear();
    this.contacts.clear();
    this.running = false;
    this.crossing.reset();
    this.root.hidden = true;
    this.pad.clear();
    this.hold = undefined;
    this.auto = false;
    cancelStudy(this.frameId);
  }
  explore() {
    if (this.mode === 'dock' && !this.auto) this.depart();
  }
  approach(char: string) {
    const star = this.stars.get(char);
    if (!star || this.mode !== 'fly' || this.auto || this.play) return false;
    this.selectStar(star);
    return true;
  }
  private wake() {
    this.selectedBerth = undefined;
    // 자율주행은 빠르기만 바꿀 수 있다. 내리는 것은 내리기 단추로 한다.
    if (this.mode === 'ride' || (this.auto && this.mode === 'dock')) return;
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
    this.berth = this.here;
    this.mode = 'fly';
    this.here = undefined;
    this.pinned = undefined;
    this.hooks.leave();
  }
  /** 열차에서 내려 직접 난다. */
  getOff() {
    this.auto = false;
    this.railContact = undefined;
    if (this.mode === 'ride') {
      this.root.classList.remove('traveling', 'riding');
      this.mode = 'fly';
      this.here = undefined;
      this.craft.vel = plus([0, 0, 0], facing(this.craft.yaw, this.craft.pitch), 12);
      this.hooks.leave();
    }
  }

  // ───────── 여행 ─────────
  /** 처음 보일 때는 그 별 앞에서 시작하고, 다음부터는 날아서 간다. */
  go(char: string, info: Trip, index = 0) {
    const star = this.stars.get(char);
    if (!star) return;
    this.aiming = this.selectedBerth = undefined;
    this.parking.hidden = true;
    this.resize();
    this.pinned = undefined;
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
    if (this.here === star && this.mode !== 'fly' && !(this.auto && info.scene && this.mode === 'trip')) return;
    if (this.tank <= 0) {
      this.hooks.dry();
      return;
    }
    // Only an uninterrupted trip from a real dock can complete a route.
    const origin = this.docked;
    if (origin && !this.play && this.freight === undefined) {
      const out = origin + char, back = char + origin;
      const label = info.word ?? (this.knownRoads.has(out) ? out : back);
      if ((label === out || label === back) && this.knownRoads.has(label)) info = { ...info, road: label };
    }
    if (this.auto && info.scene) return this.startRide(star, info, info.scene);
    const heading = unit(minus(star.pos, this.craft.pos));
    this.startTrip(star, info, this.pose(star, heading));
  }
  private startTrip(star: Star, info: Trip, pose: { pos: Vec; yaw: number; pitch: number }) {
    this.railContact = undefined;
    const from = this.craft.pos;
    const ahead = facing(this.craft.yaw, this.craft.pitch);
    // 등 뒤의 별이면 제자리에서 돌지 않고 크게 원을 그리며 돌아간다.
    const route = bend(from, pose.pos, ahead, facing(pose.yaw, pose.pitch), Math.round(star.seed * 9));
    this.mode = 'trip';
    this.here = star;
    this.dockPose = pose;
    this.trip = {
      route, t: 0, total: tripTime(route.span), yaw: this.craft.yaw, pitch: this.craft.pitch,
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
  /** 별과 별 사이에 철길을 놓고 달린다. 가운데에는 고른 풍경이 펼쳐진다. */
  private startRide(star: Star, info: Trip, zone: Zone) {
    const pose = this.pose(star, unit(minus(star.pos, this.craft.pos)), 0.3);
    const from = plus(this.craft.pos, [0, 1, 0], -seat);
    void this.library.group(zone.name).catch(() => {});
    this.leg = new Leg({
      road: info.road, level: info.road ? roadLevel((this.roads[info.road] ?? 0)+1) : 0,
      launch: plus(plus(this.craft.pos, this.eye.forward, ahead0), this.eye.up, -seat),
      from, heading: facing(this.craft.yaw, 0), to: plus(pose.pos, [0, 1, 0], -seat), landing: facing(pose.yaw, 0),
      stars: this.list.filter((s) => s !== star && s !== this.here).map((s) => s.pos), zone, seed: Math.floor(star.seed * 97) + this.scene % 7,
      rich: clamp((this.townSize(star) + (this.here ? this.townSize(this.here) : 0.5)) / 2, 0.2, 1),
    });
    this.screen.lay(this.leg.mesh);
    this.mode = 'ride';
    this.railContact = railAt(this.leg.rail, ahead0);
    this.lane = 0;
    this.railView = new RailView(this.leg.rail, this.leg.len, ahead0, this.craft, pose);
    this.here = star;
    this.dockPose = pose;
    this.trip = {
      route: bend(from, pose.pos, [0, 0, -1], [0, 0, -1], 0), t: 0, total: 1, yaw: this.craft.yaw, pitch: this.craft.pitch,
      end: { yaw: pose.yaw, pitch: pose.pitch }, info, star, hop: 0, first: !star.seen,
    };
    this.rings = [];
    this.trail = [];
    this.hold = undefined;
    this.pad.clear();
    this.root.classList.add('traveling', 'riding');
    this.hooks.sound('whistle');
  }
  townSize(star: Star) {
    return this.lights.find((l) => l.pos === star.pos)?.grow ?? 0;
  }
  private finishTrip(landed: boolean) {
    const trip = this.trip;
    this.trip = undefined;
    this.root.classList.remove('traveling', 'riding');
    this.craft.vel = [0, 0, 0];
    if (this.aiming && this.aiming === trip?.star && landed) {
      this.mode = 'fly';
      this.berth = this.aiming;
      this.aiming = this.here = undefined;
      this.hooks.leave();
      return;
    }
    this.aiming = undefined;
    if (!landed || !trip) {
      this.mode = 'fly';
      this.here = undefined;
      this.hooks.leave();
      return;
    }
    this.mode = 'dock';
    if (this.pinned !== undefined) this.pinnedAt = this.time;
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
    if (info.road) this.completeRoad(info.road);
    this.autoAt = this.time + stay + (first ? 2 : 0);
    this.hooks.arrived(star.char, first);
  }
  /** 이어지는 별들이 화면에 가장 많이 들어오는 자리를 골라 선다. */
  private pose(star: Star, coming: Vec, steep = 0.62) {
    const [w, h] = this.screen.dots;
    const f = h / 2 / Math.tan(this.baseFov / 2);
    const target = this.wide ? Math.min(h * 0.44, w * 0.3) : Math.min(w * 0.52, h * 0.28);
    const away = clamp((f * worldSize) / target, 14, 40);
    const near = this.lanes.flatMap((l) => (l.from === star ? [l.to] : l.to === star ? [l.from] : []));
    let best: Vec = [0, 0, -1], top = -1e9;
    for (let i = 0; i < 90; i++) {
      const y = 1 - (2 * (i + 0.5)) / 90, q = i * 2.399963, r = Math.sqrt(1 - y * y);
      if (Math.abs(y) > steep) continue;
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
  /** 퀴즈를 푸는 동안에는 별이 돌지 않고 열차도 기다린다. */
  study(on: boolean) {
    if (this.studying === on) return;
    this.studying = on;
    if (on && this.here) this.pinned ??= Math.max(0, this.here.face);
    this.pinnedAt = this.time;
    this.autoAt = on ? Infinity : this.time + 3.5;
  }
  /** 별빛을 받아 연료를 조금 채운다. */
  sip(amount: number) {
    this.tank = Math.min(1, this.tank + amount);
    this.root.dispatchEvent(new Event('voyage-fuel'));
    if (this.here) this.burst(this.here.pos, 'star', 14, 6);
    this.boat.joy = 1.2;
  }
  read() {
    if (this.here && !this.studying) {
      this.pinned ??= Math.max(0, this.here.face);
      this.pinnedAt = this.time;
      this.autoAt = Math.max(this.autoAt, this.time + 7);
    }
  }

  // ───────── 손가락 ─────────
  private listen() {
    const root = this.root;
    let box: DOMRect | undefined;
    const spot = (e: PointerEvent) => {
      const b = box ??= root.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height };
    };
    const release = () => {
      this.fingers.clear();
      this.pinch = this.hold = box = undefined;
      this.input.hold = false;
    };
    window.addEventListener('resize', release);
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', () => document.hidden && release());
    const aim = ({ x, y, w, h }: ReturnType<typeof spot>) => {
      const reach = Math.min(w, h) * 0.46;
      this.input.x = clamp((x - w / 2) / reach, -1, 1);
      this.input.y = clamp((h * 0.48 - y) / reach, -1, 1);
    };
    root.addEventListener('pointerdown', (e) => {
      if (this.parked || e.button || !(e.target instanceof Element) || e.target.closest('button:not(.voy-star), .voy-card, .voy-stick, a')) return;
      if (!this.fingers.size) box = undefined;
      const s = spot(e);
      if (this.play?.previewing) {
        this.tap(s.x, s.y);
        return;
      }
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
      aim(s);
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
        aim(s);
        if (!this.hold.fly && Math.hypot(s.x - this.hold.x, s.y - this.hold.y) > 8) this.startFlying();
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
    root.addEventListener('lostpointercapture', up);
    root.addEventListener('wheel', (e) => {
      if (this.parked || e.target instanceof Element && e.target.closest('.voy-card')) return;
      e.preventDefault();
      this.push(clamp(-e.deltaY, -90, 90) * 0.12);
    }, { passive: false });
  }
  private startFlying() {
    if (!this.hold) return;
    if (this.mode === 'ride' || (this.auto && this.mode === 'dock')) {
      this.hold.fly = this.mode === 'ride';
      return;
    }
    this.wake();
    this.hold.fly = true;
    this.input.hold = true;
  }
  private push(amount: number) {
    this.wake();
    if (this.mode !== 'fly') return;
    this.craft.vel = plus(this.craft.vel, facing(this.craft.yaw, this.craft.pitch), amount);
  }
  private tap(x: number, y: number) {
    const box = this.root.getBoundingClientRect();
    for (const s of this.list) {
      if (!s.label || s.label.hidden || !s.label.classList.contains('edge')) continue;
      const r = s.label.getBoundingClientRect();
      if (Math.hypot(r.x + r.width / 2 - box.x - x, r.y + r.height / 2 - box.y - y) > 34) continue;
      this.selectStar(s);
      return;
    }
    const k = 1 / this.dotSize;
    const [px, py] = toMap(x, y, box, this.screen.dots);
    const reach = 24 * k;
    if (this.play?.tap?.(px, py)) return;
    if (!this.featured && this.friends.tap(px, py, reach)) return;
    const near = this.nearest(px, py, reach);
    if (!this.featured && this.garden.tap(px, py, reach, near)) return;
    const passed = !this.featured && this.leg && this.legShown > 0.4 ? this.leg.tap(px, py, reach) : undefined;
    if (passed) return this.garden.touch(passed);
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
    if (this.mode === 'ride' && pick === this.here) return;
    if (!pick) {
      if (this.mode === 'trip' && this.trip) this.trip.total = Math.min(this.trip.total, 1.5);
      else this.friends.sparkle(this.ray(px, py, 26));
      return;
    }
    if (this.play || this.mode === 'ride') {
      pick.jelly = 1;
      this.hooks.sound('giggle');
      return;
    }
    if (this.mode === 'fly' || this.aiming) return this.selectStar(pick);
    if (pick !== this.here) this.settle();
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
  /** 그 점에서 가장 가까운 별까지의 거리. 볼거리와 별이 겹치면 앞의 것을 고른다. */
  nearest(px: number, py: number, reach: number) {
    let best = 1e9;
    for (const s of this.list) {
      const p = this.at(this.place(s));
      if (p[2] > 3 && Math.hypot(p[0] - px, p[1] - py) < Math.max(reach, (this.scale(p[2]) * worldSize) / 2)) best = Math.min(best, p[2]);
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
  private featured?: Vec;
  // Only move the drawn globe. Steering, the rail and the departure point
  // remain in world space. Reframe for the current card after orientation changes.
  private frameDock() {
    const [width,height] = this.screen.dots, k = this.dotSize, e = this.eye;
    const w = width*k, h = height*k, f = h*.5 / Math.tan(e.fov*.5);
    const panel = this.root.querySelector<HTMLElement>('.voy-card:is(.voy-route,.voy-cargo):not([hidden])');
    const compact = !this.wide && h < 735;
    const top = this.wide ? Math.max(100, h*.19) : compact ? 145 : Math.max(171,h*.19);
    const bottom = this.wide ? h-114 : (panel?.offsetTop || h*.63) - (compact ? 5 : 48);
    const y = (top+bottom)/2 + Math.max(0,bottom-top)*.042;
    const x = this.wide ? ((panel?.offsetLeft || w*.71)+104)/2 : w*.5;
    const size = Math.max(28, Math.min(this.wide ? w*.134 : w*.197, (bottom-top)*.335, h*.14));
    const z = radius*f/size;
    return plus(plus(plus(e.pos,e.forward,z),e.right,(x-w/2)*z/f),e.up,(h/2-y)*z/f);
  }
  place(s: Star): Vec {
    if (this.featured && s === this.here && this.mode === 'dock') return this.featured;
    const lift = Math.sin(this.time * (0.5 + s.seed * 0.5) + s.seed * 40) * 0.32;
    return [s.pos[0] + s.shift[0], s.pos[1] + s.shift[1] + lift, s.pos[2] + s.shift[2]];
  }
  private resize() {
    const w = this.root.clientWidth, h = this.root.clientHeight;
    if (!w || !h) return;
    this.wide = w > h * 1.05 && w >= 720;
    // 점 하나의 크기. 큰 화면에서는 점도 함께 커져 같은 도트 느낌을 지킨다.
    // Twice the samples in each dimension. Input and labels stay in CSS pixels.
    const dotSize = Math.max(2, Math.round(Math.min(h, w * 1.1) / 420)) / 4;
    this.dotSize = dotSize;
    this.displayScale = clamp(this.root.getBoundingClientRect().height / h, 0.5, 1);
    this.baseFov = this.wide ? 0.98 : 1.2;
    if (this.screen.resize(Math.ceil(w / dotSize), Math.ceil(h / dotSize), this.pace.scale * this.displayScale)) this.pace.resetWorld();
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
    const interval = now - this.last;
    const dt = clamp(interval / 1000, 0, 0.05);
    this.last = now;
    this.time += dt;
    if (this.scene++ % 30 === 0) this.resize();
    this.meter?.startFrame(interval);
    const steering = this.mode === 'fly' && !this.play &&
      (this.input.hold || !!(this.input.side || this.input.ahead || this.input.rise || this.kick));
    this.pace.sample(interval, steering, this.screen.takeRenderTime());
    if (this.hold && !this.hold.fly && this.time - this.hold.at > 0.22) this.startFlying();
    const c = this.craft;
    if (this.tank <= 0 && !this.play && this.mode === 'fly') this.stall();
    const start = this.mode === 'fly' && !this.play ? this.boat.pos : undefined;
    this.railTravel = 0;
    if (this.mode !== 'fly') this.crossing.reset();
    if (this.mode !== 'fly' && this.flow !== 1) {
      this.flow = 1;
      this.skyways.reset();
      this.root.classList.remove('voy-slipstream');
    }
    if (this.mode === 'fly') this.fly(dt);
    else if (this.mode === 'play') this.play?.frame(dt);
    else if (this.mode === 'ride') this.run(dt);
    else if (this.mode === 'trip') this.travel(dt);
    else this.rest(dt);

    const f = facing(c.yaw, c.pitch);
    const flat = unit(cross(f, [0, 1, 0])), over = cross(flat, f);
    // The ship leans with steering. Keep the horizon and labels upright.
    this.eye.forward = f;
    this.eye.right = flat;
    this.eye.up = over;
    this.eye.pos = c.pos;
    this.blow(dt);
    this.moveBoat(dt);
    if (start) this.collide(start, minus(this.boat.pos, start));
    this.offerParking();
    this.burn();
    this.breathe(dt);
    if (!this.auto && !this.play && this.mode !== 'ride') {
      this.impactVoices.warm(this.time, this.list, this.here ?? this.berth, this.contacts);
    }
    if (this.mode !== 'play') this.play?.frame(dt);
    if (this.auto && this.mode === 'dock' && this.time > this.autoAt) this.root.dispatchEvent(new Event('voyage-next'));
    // Keep the previous 3D frame for one beat on impact. Submit sound and
    // pixel feedback before the GPU starts another full sky render.
    if (this.justHit) {
      this.justHit = false;
      this.paintReply();
    } else this.paint(dt);
    this.hooks.drift(
      dt,
      this.mode === 'fly' && !this.parked && !this.play && !this.auto && this.freight === undefined && this.tank > 0,
      this.berth?.char,
    );
  }
  /** 간 만큼 연료를 쓴다. 미니게임은 놀이동산이 내 준 연료로 달린다. */
  private burn() {
    const p = this.craft.pos, d = this.railTravel || (this.odo ? size(minus(p, this.odo)) : 0);
    this.odo = [...p];
    if (this.play || this.freight !== undefined || this.mode === 'dock' || !d || d > 12) return;
    const was = this.tank;
    this.tank = Math.max(0, was - burnt(d, this.engine, this.mode === 'ride' ? 'ride' : this.kick > 0 ? 'boost' : 'fly'));
    if (Math.ceil(was * 40) !== Math.ceil(this.tank * 40) || (was > 0 && !this.tank)) this.root.dispatchEvent(new Event('voyage-fuel'));
    if (this.tank > 0.3) this.lowSaid = false;
    if (this.tank < 0.2 && this.tank > 0 && !this.lowSaid) {
      this.lowSaid = true;
      this.hooks.sound('empty');
      this.hooks.say('연료가 얼마 안 남았어! 글자별에 들러 별빛 퀴즈를 풀거나 차고에서 채우자!', 3.4);
    }
  }
  /** 연료가 떨어지면 스르르 멈추고 차고로 돌아간다. 여행이나 열차를 타는 중이면 도착한 다음에 멈춘다. */
  private stall() {
    this.hold = undefined;
    this.input.hold = false;
    this.input.ahead = this.input.rise = this.input.side = 0;
    if (this.time - this.dryAt < 6) return;
    this.dryAt = this.time;
    this.hooks.dry();
  }
  private selectStar(star: Star) {
    if (this.play || this.mode === 'ride' || this.aiming) return;
    if (this.mode !== 'fly' || this.auto) return this.hooks.land(star.char);
    this.craft.vel = [0,0,0];
    this.selectedBerth = star;
    if (size(minus(star.pos,this.craft.pos)) < 36) {
      this.berth = star;
    } else {
      if (this.tank <= 0) return this.hooks.dry();
      this.aiming = star;
      const toward = unit(minus(star.pos, this.craft.pos));
      const heading = angles(toward);
      this.startTrip(star, {theme:'star'}, { pos: plus(star.pos,toward,-25), yaw: heading.yaw, pitch: heading.pitch });
    }
    this.hooks.say('가까이 가서 주차하기를 눌러 줘!', 2);
  }
  private offerParking() {
    if (this.mode !== 'fly' || this.auto || this.play || this.parked) {
      this.parking.hidden = true;
      this.berth = undefined;
      return;
    }
    if (this.selectedBerth && size(minus(this.selectedBerth.pos,this.craft.pos)) > 39)
      this.selectedBerth = undefined;
    let nearest = this.selectedBerth, best = 36;
    if (!nearest) for (const star of this.list) {
      if (star.far > 52 && star !== this.berth) continue;
      const gap = minus(star.pos,this.craft.pos), d = size(gap);
      const forward = dot(gap, this.eye.forward) / Math.max(d, .001);
      const score = d - (star === this.berth ? 3 : 0) + 14 * (1 - Math.max(0,forward));
      if (score < best && forward > 0.14) {
        nearest = star;
        best = score;
      }
    }
    this.berth = nearest;
    if (this.parking.hidden !== !nearest) this.parking.hidden = !nearest;
    if (nearest) {
      const text = nearest.char + ' 행성 · 주차하기';
      if (this.parking.textContent !== text) this.parking.textContent = text;
    }
  }
  private fly(dt: number) {
    const before = this.craft.pos;
    const quick = this.kick > 0 ? this.engine.boost : this.boost > 0 ? 1.9 : 1;
    this.boost = Math.max(0, this.boost - dt);
    const manual = !this.play && !this.auto;
    const cruising = manual && this.freight === undefined && this.kick <= 0 && quick === 1;
    const was = this.flow;
    const moving = this.input.hold || this.input.ahead > 0;
    this.flow = cruising ? this.skyways.speed(this.boat.pos, this.eye.forward, dt, moving) : 1;
    if (!cruising) this.skyways.reset();
    if (!manual || this.freight !== undefined) this.crossing.reset();
    else {
      if (!cruising || !moving) this.skyways.strength(this.boat.pos, this.eye.forward);
      const lane = this.skyways.near;
      if (this.crossing.advance(moving ? lane : -1,this.skyways.progress,dt)) this.completeRoad(this.lanes[lane].word);
    }
    if ((was > 1.10) !== (this.flow > 1.10)) this.root.classList.toggle('voy-slipstream', this.flow > 1.10);
    const edge = step(this.craft, this.input, dt, this.limit, this.engine, manual, cruising ? this.flow : 1);
    if (quick > 1) this.craft.pos = plus(this.craft.pos, minus(this.craft.pos, before), quick - 1);
    if (edge > 0.25 && this.time - this.edgeAt > 12) {
      this.edgeAt = this.time;
      this.hooks.edge();
    }
    if (this.play) this.collide(this.boat.pos, [0, 0, 0]);
  }
  // Test the ship's actual path, including a turn or boost, before presenting
  // this frame. A mini-game keeps its own point-based touch and bounce rules.
  private collide(start: Vec, delta: Vec) {
    for (const s of this.list) {
      if (s.far > 30) {
        if (this.contacts.active) this.contacts.leave(s.char);
        continue;
      }
      const gap = minus(start, this.place(s));
      if (dot(gap, gap) > (radius + 2.4) ** 2) this.contacts.leave(s.char);
      const hit = contactFraction(gap, delta, radius + 1.5);
      if (hit === undefined) continue;
      const d = plus(gap, delta, hit);
      if (dot(d, d) < 1e-6) continue;
      const out = unit(d), speed = dot(this.craft.vel, out);
      if (speed >= 0 || (this.play && speed > -2)) continue;
      if (!this.play) {
        const force = -speed;
        this.craft.vel = plus(this.craft.vel, out, force + 1.2);
        // Leave tangential movement intact. Correct camera and ship together.
        const push = Math.max(0, -dot(delta, out)) * (1 - hit);
        if (push) {
          this.craft.pos = this.eye.pos = plus(this.craft.pos, out, push);
          this.boat.pos = plus(this.boat.pos, out, push);
          delta = minus(this.boat.pos, start);
        }
        this.berth = s;
        if (force >= 2 && !this.auto && !this.aiming) this.react(s, out, force);
        continue;
      }
      this.craft.vel = plus(plus(this.craft.vel, out, -speed * 1.75), out, 9);
      s.jelly = 1;
      s.spin = Math.max(s.spin, 0.5);
      this.boat.spin = 1;
      if (this.play?.touch && s.meanings.length) {
        this.play.touch(s.char);
        continue;
      }
      this.hooks.sound(s.meanings.length ? 'boing' : 'snore');
      this.burst(plus(this.place(s), out, radius), 'star', 14, 6);
      this.friends.chat(s.meanings.length ? 'bump' : 'bumpSleep');
    }
  }
  private react(s: Star, out: Vec, force: number) {
    const face = s.meanings[Math.max(0, s.face)];
    const hit = this.contacts.enter(s.char, face, this.time);
    if (!hit) return;
    this.meter?.impact();
    this.impactVoices.say(hit);
    this.justHit = true;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const strong = force > 14 || this.kick > 0;
    this.hush();
    this.contactPoint = plus(this.place(s), out, radius + 0.22);
    this.reply.show(s.char, face, hit, this.time, strong, reduced);
    this.hooks.sound(hit.sound, hit.seed % 5);
    if (!reduced) {
      s.jelly = strong ? 1 : 0.65;
      this.boat.hop = Math.max(this.boat.hop, strong ? 0.54 : 0.3);
      this.burst(this.contactPoint, hit.theme, strong ? 17 : 9, strong ? 6 : 3.7);
    }
  }
  private travel(dt: number) {
    const trip = this.trip!;
    const turnDuration = cameraTime(trip, trip.end);
    trip.t += dt / Math.max(turnDuration, trip.total / this.engine.speed / (this.kick > 0 ? 1.9 : 1));
    const t = clamp(trip.t, 0, 1), u = smooth(t);
    const c = this.craft, before = c.pos;
    c.pos = at(trip.route, u);
    c.vel = dt ? plus([0, 0, 0], minus(c.pos, before), 1 / dt) : c.vel;
    const turn = pan(t);
    const yaw = trip.yaw + (nearAngle(trip.yaw, trip.end.yaw) - trip.yaw) * turn;
    steady(c, yaw, trip.pitch + (trip.end.pitch - trip.pitch) * turn, dt);
    // 뜻에 어울리는 조각들이 길을 따라 흩날린다.
    if (t > 0.08 && t < 0.92) this.stream(trip.info.theme, dt);
    if (trip.t >= 1) this.finishTrip(true);
  }
  /** 미니게임을 시작하고 끝낸다. 끝나면 있던 자리에서 다시 난다. */
  enter(play: Play) {
    this.auto = false;
    if (this.mode === 'trip' || this.mode === 'ride') this.finishTrip(false);
    else this.depart();
    this.play = play;
    this.mode = play.camera ? 'play' : 'fly';
    this.lane = 0;
    this.trail = [];
    this.pad.clear();
    this.root.classList.add('playing');
    this.root.classList.toggle('guess', !!play.hides);
    this.root.dataset.pad = play.pad ?? '';
  }
  quit(back?: { pos: Vec; yaw: number; pitch: number }) {
    this.play = undefined;
    this.mode = 'fly';
    this.lane = 0;
    if (back) this.craft = newCraft(back.pos, back.yaw, back.pitch);
    this.craft.vel = [0, 0, 0];
    this.craft.bank = 0;
    this.boat.at = [0, 0, 0];
    this.pad.clear();
    this.point();
    this.root.classList.remove('playing', 'guess');
    this.root.dataset.pad = '';
  }
  get stance() {
    return { pos: [...this.craft.pos] as Vec, yaw: this.craft.yaw, pitch: this.craft.pitch };
  }
  get steering() {
    return this.input;
  }
  lay(leg: Leg) {
    this.leg = leg;
    this.legShown = 0;
    this.screen.lay(leg.mesh);
    void this.library.group(leg.zone.name).catch(() => {});
  }
  /** 역 없이 철길만 따라 달리는 놀이의 눈. */
  glide(leg: Leg, dt: number, wish: number) {
    const c = this.craft, done = leg.roll(this, dt, wish), before = c.pos;
    c.pos = plus(railAt(leg.rail, leg.s), [0, 1, 0], seat + 1.5);
    c.vel = dt ? plus([0, 0, 0], minus(c.pos, before), 1 / dt) : c.vel;
    const way = angles(minus(plus(railAt(leg.rail, leg.s + 17), [0, 1, 0], 1.6), c.pos));
    steady(c, way.yaw, clamp(way.pitch, -0.4, 0.35), dt);
    this.wheels.roll(leg.v * dt);
    return done;
  }
  /** 가만히 떠서 노는 놀이의 눈. */
  hover(dt: number) {
    const c = this.craft;
    c.vel = [0, 0, 0];
    c.bank = damp(c.bank, 0, 3, dt);
    c.turn = damp(c.turn, 0, 3, dt);
    c.pitch = damp(c.pitch, Math.sin(this.time * 0.3) * 0.03, 2, dt);
    c.yaw += Math.sin(this.time * 0.17) * 0.008 * dt;
  }
  /** 열차를 타고 철길을 달린다. */
  private run(dt: number) {
    const leg = this.leg!, trip = this.trip!, c = this.craft;
    const wish = 15 + this.engine.speed * 4 + (this.input.ahead > 0 ? 8 * this.input.ahead : this.input.ahead * 9) + (this.kick > 0 ? 12 + this.engine.boost * 5 : 0);
    const startS = leg.s;
    const view = this.railView!;
    const done = leg.roll(this, dt, wish, view);
    this.railTravel = leg.s - startS;
    trip.t = clamp(leg.s / leg.len, 0, 1);
    const here = railFrame(leg.rail, leg.s + ahead0);
    const aim = view.at(leg.s);
    c.yaw = aim.yaw;
    c.pitch = aim.pitch;
    c.turn = c.bank = c.tilt = 0;
    const rig = chase(leg.rail, leg.s, ahead0, c.yaw, c.pitch, seat);
    this.railContact = rig.contact;
    c.pos = rig.camera;
    c.vel = plus([0,0,0], here.way, leg.v);
    if (here.way[1] < -0.2 && leg.v > 20 && this.time - this.edgeAt > 5) {
      this.edgeAt = this.time;
      this.boat.joy = 1.3;
      this.hooks.sound('wheee');
      if (Math.random() < 0.55) this.friends.chat('ride');
    }
    this.wheels.roll(leg.v * dt);
    if (leg.depth() > 0.3) this.drizzle(leg.zone, dt * leg.depth());
    if (done) this.finishTrip(true);
  }

  /** 구역마다 다른 것이 살랑살랑 떠다닌다. */
  private drizzle(zone: Zone, dt: number) {
    let n = dt * 13;
    n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
    const e = this.eye;
    for (let i = 0; i < n; i++) {
      const name = zone.bits[Math.floor(Math.random() * zone.bits.length)];
      this.bit({
        p: plus(plus(plus(e.pos, e.forward, 14 + Math.random() * 34), e.right, (Math.random() - 0.5) * 46), e.up, (Math.random() - 0.35) * 24),
        frame: frame(name), w: frames[name][2] * (name === 'dot' ? 0.2 : 0.045), tint: hex(zone.tints[Math.floor(Math.random() * zone.tints.length)]),
        life: 3 + Math.random() * 2, spin: (Math.random() - 0.5) * 1.6, fall: zone.fall * 0.7, sway: zone.sway, glow: name === 'bee' || name === 'spark' ? 0.8 : 0,
      });
    }
  }
  /** 부스터. 별빛이 남아 있으면 무지개 불꽃을 뿜으며 쌩 달린다. */
  blast() {
    if (this.kick > 0.4) return;
    if (this.spark < 0.34) {
      this.hooks.sound('empty');
      this.hooks.say(this.lush > 0.15 ? '별빛을 모으는 중이야. 조금만 기다려!' : '여기는 별빛이 없어. 글자별 가까이 가면 빨리 찬대!', 2);
      return;
    }
    if (this.tank <= 0 && !this.play) return this.hooks.dry();
    if (this.mode === 'dock') {
      if (this.auto) return;
      this.depart();
    }
    this.spark -= 0.34;
    this.kick = this.engine.boostFor;
    this.boat.joy = 0.9;
    this.hooks.sound('boost');
    this.burst(this.boat.pos, 'light', 18, 8);
    if (this.mode === 'fly' && !this.input.hold && this.input.ahead <= 0) this.craft.vel = plus(this.craft.vel, facing(this.craft.yaw, this.craft.pitch), 20);
  }
  private blow(dt: number) {
    this.kick = Math.max(0, this.kick - dt);
    this.spark = Math.min(1, this.spark + dt * (0.025 + this.lush * 0.15));
    this.wind = damp(this.wind, this.kick > 0 ? 1 : this.mode === 'ride' && this.leg ? clamp((this.leg.v - 17) / 26, 0, 0.8) : clamp((this.flow - 1) * 1.3, 0, .55), 4, dt);
    // Convey boost with the existing wake and sparks, without a lens zoom.
    this.eye.fov = this.baseFov;
    if (this.kick <= 0) return;
    const e = this.eye, b = this.boat.pos;
    for (let i = 0; i < 2; i++) {
      const c = rainbow[Math.floor(Math.random() * rainbow.length)];
      this.bit({
        p: plus(plus(b, e.up, -0.55), e.right, (Math.random() - 0.5) * 0.9), frame: frame(Math.random() > 0.5 ? 'spark' : 'plus'), w: 0.7 + Math.random() * 0.5, tint: c,
        life: 0.55, v: plus(plus(plus([0, 0, 0], e.forward, -16), e.right, (Math.random() - 0.5) * 5), e.up, (Math.random() - 0.7) * 4), glow: 1,
      });
    }
  }
  cheer(t: number) {
    this.boat.joy = Math.max(this.boat.joy, t);
  }
  /** 별사탕 하나를 먹는다. 이어 먹을수록 소리가 높아진다. */
  nibble(p: Vec) {
    const t = this.time;
    this.sweetScale = t - this.sweetAt < 1.6 ? this.sweetScale + 1 : 0;
    this.sweetAt = t;
    this.sweeten(1);
    this.hooks.sound('candy', this.sweetScale);
    for (let k = 0; k < 4; k++)
      this.bit({ p: [...p], frame: frame('plus'), w: 0.4, tint: rainbow[(k * 2) % 7], life: 0.6, v: [(Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6] });
  }
  /** 서 있는 곳의 하늘빛과 풍경을 천천히 바꾼다. 글자별이 없는 곳은 빛깔이 빠지고 고요하다. */
  private breathe(dt: number) {
    const s = this.scenery, spot = this.boat.pos, leg = this.leg;
    const riding = leg && (this.mode === 'ride' || this.play?.steer) ? (this.play ? 1 : leg.depth()) : 0;
    const own = this.here && this.mode === 'dock' ? this.here.pos : spot;
    const blend = zoneAt(own), wish = zones.map((z) => (z === blend.a ? 1 - blend.k : z === blend.b ? blend.k : 0) * (1 - riding) + (leg && z === leg.zone ? riding : 0));
    this.mood = this.mood.map((v, i) => damp(v, wish[i], 1.5, dt));
    this.lush = damp(this.lush, Math.max(lushAt(own, this.lights), riding), 1.1, dt);
    const total = this.mood.reduce((a, b) => a + b, 0), lush = this.lush;
    for (let i = 0; i < 8; i++)
      for (let k = 0; k < 3; k++) {
        let a = 0, b = 0;
        zones.forEach((z, n) => {
          a += z.warm[i][k] * this.mood[n];
          b += z.cool[i][k] * this.mood[n];
        });
        const dull = hollow[i][k], on = 0.12 + 0.88 * lush;
        s.warm[i * 3 + k] = (dull + (a / total - dull) * on) / 255;
        s.cool[i * 3 + k] = (dull + (b / total - dull) * on) / 255;
      }
    s.mist = [0, 1, 2].map((k) => (hollow[1][k] + (zones.reduce((sum, z, n) => sum + z.mist[k] * this.mood[n], 0) / total - hollow[1][k]) * lush) / 255);
    s.lush = lush * (1 - 0.45 * (this.mood[0] / total));
    s.glow = this.glowing * (0.08 + 0.92 * lush);
    s.rays = (this.mood[zones.findIndex((z) => z.name === 'sea')] / total) * lush;
    const wet = s.rays, leafy = (this.mood[zones.findIndex((z) => z.name === 'jungle')] / total) * lush;
    s.haze = 1 - 0.58 * wet - 0.3 * leafy;
    s.dance = (this.mood[zones.findIndex((z) => z.name === 'snow')] / total) * lush;
    const top = this.mood.map((v, i) => ({ v: v / total, i })).sort((x, y) => y.v - x.v).slice(0, 2);
    s.wide = top.map(({ v, i }) => {
      const ready = this.library.has('w_' + zones[i].name);
      if (!ready && v > 0.2 && lush > 0.1) void this.library.group(zones[i].name).catch(() => {});
      return wideFor(zones[i], ready ? v * clamp(lush * 1.5 - 0.18, 0, 1) : 0);
    });
    this.legShown = damp(this.legShown, leg && (this.mode === 'ride' || this.auto || this.play?.steer) ? 1 : 0, this.mode === 'ride' || this.play ? 6 : 1.6, dt);
    if (leg && this.mode !== 'ride' && !this.auto && !this.play?.steer && this.legShown < 0.02) {
      this.leg = undefined;
      this.screen.lay();
    }
    s.shown = this.mode === 'dock' ? 0 : this.legShown;
    s.tile = this.leg?.tile;
    this.quietFor = this.mode === 'fly' && lush < 0.1 && !this.play ? this.quietFor + dt : 0;
    this.root.classList.toggle('quiet', this.quietFor > 3);
    if (this.quietFor > 5 && this.time - this.quietAt > 24) {
      this.quietAt = this.time;
      this.hooks.say(quietLines[Math.floor(Math.random() * quietLines.length)], 3.4);
    }
    if (this.mode === 'fly' && lush > 0.3) this.drizzle(zones[top[0].i], dt * lush * 0.35);
  }
  private quietAt = -99;
  private get onRail() {
    return this.mode === 'ride' || (this.auto && this.mode === 'dock' && !!this.railContact && !!this.leg);
  }
  private rest(dt: number) {
    const pose = this.dockPose!, c = this.craft;
    if (this.onRail && this.leg) {
      steady(c, pose.yaw, pose.pitch, dt);
      c.pos = chase(this.leg.rail, this.leg.s, ahead0, c.yaw, c.pitch, seat).camera;
      return;
    }
    // Let the ship bob on its own while the child reads a stationary planet.
    for (let i = 0; i < 3; i++) c.pos[i] = damp(c.pos[i], pose.pos[i], 2.2, dt);
    steady(c, pose.yaw, pose.pitch, dt);
  }
  private moveBoat(dt: number) {
    const b = this.boat, e = this.eye, dock = this.mode === 'dock';
    const wide = this.wide;
    const away = dock ? 15 : 9.2;
    if (this.leg && (this.onRail || this.play?.steer)) return this.moveCart(dt);
    const f = this.screen.dots[1] / 2 / Math.tan(this.baseFov / 2);
    const [w, h] = this.screen.dots;
    // 머물 때는 별 옆으로 비켜서 인사하고, 날 때는 앞장선다.
    const gx = dock ? (wide ? -0.36 * w : -0.31 * w) : 0;
    const gy = dock ? (wide ? -0.2 * h : 0.02 * h) : -0.2 * h;
    const manual = this.mode === 'fly' && !this.play && !this.auto;
    const lateral = manual && this.input.side ? 0.6 * this.craft.turn + 0.4 * this.input.side : this.craft.turn;
    const drift = this.mode === 'fly' ? clamp(lateral, -1, 1) * 0.11 * w : this.mode === 'trip' ? clamp(this.craft.turn, -1, 1) * 0.08 * w : 0;
    const climb = this.mode === 'fly' ? clamp(this.craft.tilt + this.input.rise * 0.6, -1, 1) * 0.08 * h : 0;
    b.at[0] = damp(b.at[0], ((gx + drift) / f) * away, manual ? 5 : 2.6, dt);
    b.at[1] = damp(b.at[1], ((gy + climb) / f) * away, manual && this.input.rise ? 6 : 2.6, dt);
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

  /** 수레는 철길 위에 딱 붙어 앞서 달린다. */
  private railHeight() {
    const box = frames[this.ship.back] ?? frames.boat;
    const [width,height] = this.screen.dots;
    const scale = this.scale(ahead0);
    return Math.min(this.wide ? 2.5 : 1.9, width*.36*box[3]/box[2]/scale, height*.21/scale);
  }
  private moveCart(dt: number) {
    if (this.onRail && this.railContact) {
      const b = this.boat;
      // Position the bottom of the sprite at the rail head. Do not move the
      // vehicle independently to fit the viewport, including during gate cheers.
      const lift = .155 + this.railHeight() * .49;
      b.pos = plus(this.railContact, this.eye.up, lift);
      b.at = [0, lift - seat, ahead0];
      b.joy = b.spin = b.hop = 0;
      return;
    }
    const b = this.boat, leg = this.leg!, s = leg.s + ahead0, f = railFrame(leg.rail, s), e = this.eye;
    const spot = plus(plus(railAt(leg.rail, s), f.up, 1.16 + Math.abs(Math.sin(leg.s * 1.9)) * 0.05 * clamp(leg.v / 20, 0, 1)), f.right, this.lane);
    // 역에 다다르면 별 옆으로 살며시 비켜선다.
    const start = smooth(clamp(leg.s / 12, 0, 1));
    b.pos = [0, 1, 2].map((i) => b.pos[i] + (spot[i] - b.pos[i]) * (start < 1 ? Math.max(0.08, start) : 1)) as Vec;
    const gap = minus(b.pos, e.pos), z = Math.max(1, dot(gap, e.forward));
    b.at = [dot(gap, e.right), dot(gap, e.up), z];
    b.hop = Math.max(0, b.hop - dt * 1.7);
    b.spin = Math.max(0, b.spin - dt * 1.15);
    b.joy = Math.max(0, b.joy - dt);
    b.pos = plus(b.pos, e.up, b.joy > 0 ? Math.abs(Math.sin(b.joy * 9)) * 0.2 : 0);
  }
  /** 선로 바꾸기 놀이에서 옆 선로로 옮긴 거리. */
  lane = 0;
  readonly laneGap = laneGap;

  // ───────── 이펙트 ─────────
  bit(b: Partial<Bit> & { p: Vec; frame: number; w: number }) {
    if (this.bits.length > (this.sparse ? 168 : 420)) this.bits.shift();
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
  private eclipse = document.createElement('div');
  private spotlight() {
    const focus = this.mode === 'dock' && !this.play && this.here;
    this.root.classList.toggle('voy-focused', !!focus);
    if (!focus) return;
    const [x, y, z] = this.at(this.place(focus)), k = this.dotSize;
    if (z <= 0) return;
    const r = Math.round(this.scale(z) * radius * k);
    this.eclipse.style.setProperty('--hot', Math.round(x * k) + 'px ' + Math.round(y * k) + 'px');
    this.eclipse.style.setProperty('--r', r + 'px');
  }
  private halfX = 0;
  private halfY = 0;
  private gardenElapsed = 0;
  private paint(dt: number) {
    const { solid, glow } = this.screen, e = this.eye, t = this.time;
    const aspect = this.screen.dots[0] / this.screen.dots[1];
    this.halfY = Math.tan(e.fov / 2);
    this.halfX = this.halfY * aspect;
    solid.reset(e, aspect);
    glow.reset(e, aspect);
    // During a drag the pilot and the physics have priority over scenery.
    // Reuse the previous backdrop only if the high-res pilot actually drew.
    const pilotFirst = this.mode === 'fly' && !this.auto && !this.play && this.freight === undefined &&
      (this.touch || this.sparse || this.pace.slowGraphics);
    const pilotVisible = pilotFirst && this.paintBoat();
    const fast = this.screen.freeFlight(pilotVisible && !this.leg, this.pace.slowGraphics);
    const draw = fast || (!(pilotVisible && this.screen.busy) && this.pace.drawWorld(this.last, pilotVisible));
    const front = plus([0, 0, 0], e.forward, -1);
    const alone = !!this.play?.solo;
    const focus = this.mode === 'dock' && !this.play ? this.here : undefined;
    this.featured = focus ? this.frameDock() : undefined;
    if (focus) this.paintStar(focus, dt, front, draw);
    const ownSolid = solid.count, ownGlow = glow.count;
    if (!alone) {
      for (const s of this.list) if (s !== focus) this.paintStar(s, dt, front, draw);
      this.paintLanes(draw);
    }
    for (const c of this.clouds) {
      const p = plus(e.pos, wrap(c.base, e.pos, sky)), d = size(minus(p, e.pos));
      if ((!draw && d >= 13) || d > sky / 2 || dot(minus(p, e.pos), e.forward) < -20) continue;
      if (this.list.some((s) => s.far < 260 && Math.abs(s.pos[0] - p[0]) < 17 && size(minus(s.pos, p)) < 17)) continue;
      if (d < 13 && t - c.hit > 6 && this.mode !== 'ride' && this.lush > 0.3) {
        c.hit = t;
        this.hooks.sound('puff');
        this.friends.chat('cloud');
        this.burst(plus(e.pos, e.forward, 12), 'snow', 16, 5);
      }
      if (!draw) continue;
      const art = boxes[c.frame];
      const fade = clamp((d - 9) / 22, 0, 1) * clamp((sky / 2 - d) / 40, 0, 1) * clamp(this.lush * 1.3, 0, 1) * (this.mode === 'ride' ? 0.25 : 1);
      if (fade < 0.03) continue;
      solid.add(p[0], p[1] + Math.sin(t * 0.07 + c.w) * 2, p[2], 0, c.w, (c.w * art[3]) / art[2], c.frame, c.w % 2 > 1 ? 10 : 0, 1, 1, 1, fade * 0.97);
    }
    if (!alone) {
      if (draw) {
        this.garden.paint(dt + this.gardenElapsed, solid, glow);
        this.gardenElapsed = 0;
      } else this.gardenElapsed = Math.min(0.1, this.gardenElapsed + dt);
      this.friends.paint(dt, solid, glow);
    } else this.garden.tags = [];
    if (draw && this.leg && !focus) this.leg.paint(this, solid, glow, this.legShown);
    this.play?.paint?.();
    if (this.mode === 'trip') this.paintRings();
    this.paintBits(dt, draw);
    if (draw && this.featured) {
      const [x,y,z] = this.at(this.featured), [w,h] = this.screen.dots;
      const f = this.scale(1), cx = (x-w/2)/f, cy = (h/2-y)/f, safe = radius*1.32/z;
      solid.clearAround(ownSolid, cx, cy, safe);
      glow.clearAround(ownGlow, cx, cy, safe);
    }
    if (!pilotFirst) this.paintBoat();
    this.pad.gauge(this.spark, this.kick > 0);
    if (!draw) {
      this.paintReply();
      return;
    }
    this.screen.resize(this.screen.dots[0], this.screen.dots[1], this.pace.scale * this.displayScale);
    const flow = plus([0, 0, 0], this.craft.vel, clamp(size(this.craft.vel) / 420, 0, 0.1) * (1 + this.wind * 1.4));
    if (this.screen.render(e, t, this.scenery, flow)) this.meter?.worldFrame();
    this.spotlight();
    this.placeLabels();
    this.paintReply();
  }
  private paintReply() {
    if (this.reply.active) {
      if (this.mode !== 'fly' || this.auto || this.play) {
        this.reply.clear();
        this.impactVoices.stop();
      } else {
        const [x, y, z] = this.at(this.contactPoint);
        this.reply.draw(this.time, z > 0 ? x * this.dotSize : -500, y * this.dotSize);
      }
    }
  }
  // This vector is consumed synchronously and never passed into a stored position.
  private readonly starDelta: Vec = [0, 0, 0];
  private paintStar(s: Star, dt: number, front: Vec, draw: boolean) {
    const { solid, glow } = this.screen, e = this.eye, t = this.time;
    s.jelly = Math.max(0, s.jelly - dt * 0.8);
    s.spin = Math.max(0, s.spin - dt * 0.55);
    const gap = this.starDelta;
    gap[0] = s.pos[0] - e.pos[0];
    gap[1] = s.pos[1] - e.pos[1];
    gap[2] = s.pos[2] - e.pos[2];
    s.far = Math.sqrt(dot(gap, gap));
    const inside = s !== this.here && s.far < 11;
    // 지나가는 배에게 길을 비켜 준다.
    if (inside && this.mode === 'trip') {
      const shy = unit(minus(gap, plus([0, 0, 0], e.forward, dot(gap, e.forward))));
      for (let i = 0; i < 3; i++) s.shift[i] = damp(s.shift[i], shy[i] * 8, 3, dt);
    } else if (s.shift[0] || s.shift[1] || s.shift[2]) {
      const decay = Math.exp(-3 * dt);
      for (let i = 0; i < 3; i++) s.shift[i] = Math.abs(s.shift[i]) < 1e-5 ? 0 : s.shift[i] * decay;
    }
    const many = s.meanings.length > 1;
    if (many) this.rotate(s, dt);
    if (!draw || s.far > (this.sparse ? 230 : 340)) return;
    const ahead = dot(gap, e.forward);
    if (ahead < -8) return;
    const depth = Math.max(0, ahead);
    if (s !== this.here && (Math.abs(dot(gap, e.right)) > depth * this.halfX + 14 ||
        Math.abs(dot(gap, e.up)) > depth * this.halfY + (s.far > 70 && !this.sparse ? 68 : 14))) return;
    const p = this.place(s);
    const q = Math.sin(s.jelly * 17) * s.jelly * 0.16;
    const fade = s === this.here ? 1 : clamp((s.far - 5) / 5, 0, 1);
    if (!s.meanings.length) {
      const f = frame(s.seed > 0.5 ? 'z_star' : 'z_moon'), box = frames[s.seed > 0.5 ? 'z_star' : 'z_moon'];
      const breath = 1 + Math.sin(t * 1.3 + s.seed * 20) * 0.025;
      const h = 6.6 * breath * (1 - q), w = ((6.6 * box[2]) / box[3]) * (1 + q);
      solid.add(...p, Math.sin(t * 0.6 + s.seed * 9) * 0.06, w, h, f, 0, 0.62, 0.66, 0.86, fade);
      if (s.far < (this.sparse ? 56 : 95)) {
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
    // 먼 별은 빛기둥을 세워 어디에 동네가 있는지 알려 준다.
    const detail = this.sparse && s !== this.here ? clamp((this.detailRange + 12 - s.far) / 24, 0, 1) : 1;
    if (s.far > 70 && this.mode !== 'ride' && !this.sparse) {
      const tall = 26 + Math.min(8, s.meanings.length) * 7, on = clamp((s.far - 70) / 50, 0, 1) * (0.32 + 0.3 * (1 - this.lush));
      glow.add(...plus(p, [0, 1, 0], tall * 0.3), 0, 3.4, tall, 0, 1, color[0], color[1], color[2], on);
    }
    if (detail) glow.add(...plus(p, e.forward, 1.5), 0, worldSize * 2.1, worldSize * 2.1, 0, 1, color[0], color[1], color[2], lit * (0.86 + 0.14 * Math.sin(t * 1.4 + s.seed * 30)) * fade * detail);
    if (many) {
      const d = radius * 2;
      solid.add(...p, s.turn, d * (1 + q), d * (1 - q), frame('land'), 3, 1, 1, 1, fade, s.meanings.length, s.row);
      // 뜻마다 작은 집이나 나무가 서 있어 별과 함께 돌다가 뒤로 넘어간다.
      if (!detail) return;
      s.meanings.slice(0, 8).forEach((m, i) => {
        const lon = (i / Math.min(8, s.meanings.length)) * tau - s.turn, lat = 0.96;
        const y0 = Math.sin(lat), x0 = Math.sin(lon) * Math.cos(lat), z = Math.cos(lon) * Math.cos(lat);
        const x = Math.cos(0.2) * x0 + Math.sin(0.2) * y0, y = -Math.sin(0.2) * x0 + Math.cos(0.2) * y0;
        const name = m.ride.art in frames && this.library.has(m.ride.art) ? m.ride.art : worldFor(m.gloss, m.id).prop, box = frames[name];
        const h = (3.1 * Math.min(1, box[3] / box[2])) * (1 - q), w = (h / (1 - q) / box[3]) * box[2];
        // 별을 건드리면 집과 나무도 깜짝 놀라 폴짝 뛴다.
        const jump = Math.abs(Math.sin(s.jelly * 11 + i)) * s.jelly * 1.1;
        const base = plus(plus(plus(p, e.right, x * radius * (1 + q)), e.up, y * radius * (1 - q) + h * 0.43 + jump), front, z * radius + 0.05);
        solid.add(...base, -x * 0.42, w, h, frame(name), 0, 1, 1, 1, fade * detail);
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
    if (!detail) return;
    const crown = plus(p, e.up, radius + (many ? 3.4 : 3.6) + Math.sin(t * 2.2 + s.seed * 9) * 0.25);
    if (!s.seen && s.far < 230 && s !== this.here) {
      const box = frames.gift;
      solid.add(...crown, Math.sin(t * 3 + s.seed * 5) * 0.12, 2.3, (2.3 * box[3]) / box[2], frame('gift'), 0, 1, 1, 1, fade * detail);
      glow.add(...crown, 0, 4.6, 4.6, 0, 1, 1, 0.86, 0.45, 0.7 * fade * detail);
    }
    if (s === this.here && this.mode === 'dock') this.orbit(p, color);
  }
  /** 뜻이 앞을 볼 때는 천천히, 넘어갈 때는 빠르게 돈다. */
  private rotate(s: Star, dt: number) {
    const n = s.meanings.length, part = tau / n;
    const here = s === this.here;
    if (here && this.pinned !== undefined && (this.studying || this.auto || this.time - this.pinnedAt < 13)) {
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
    // 아이가 고른 뜻으로 돌아가는 중에는 지나치는 뜻을 소개하지 않는다.
    if (here && this.mode === 'dock' && this.pinned === undefined) {
      this.hooks.facing(s.char, face);
      this.garden.show(s.char, face);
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
  private paintLanes(draw: boolean) {
    if (this.mode === 'ride' || (this.auto && this.mode === 'dock')) return;
    const { solid, glow } = this.screen, e = this.eye, t = this.time;
    const candy = frame('candy'), dim = frame('dot');
    const nearby = this.mode === 'fly' && !this.play ? this.lanes[this.skyways.near] : undefined;
    if (draw && this.library.has('way_lamp')) {
      if (nearby?.level) {
        if (this.nearbyArt?.word !== nearby.word || this.nearbyArt.level !== nearby.level)
          this.nearbyArt = new WayArt(nearby.points,nearby.word,nearby.level,1.9);
        this.nearbyArt.paint(e,solid,glow,t);
      } else if (this.mode === 'trip' && this.trip?.info.road) {
        const word = this.trip.info.road;
        paintFlyby(e,solid,glow,word,roadLevel((this.roads[word] ?? 0)+1),smooth(this.trip.t),this.trip.route.span);
      }
    }
    const marker = frame('way_crown'), post = frame('way_lamp');
    const reach = Math.min(130, this.detailRange), limit = reach * reach;
    for (const lane of this.lanes) {
      const { from, to, eaten, sweet, points } = lane, n = eaten.length;
      if (!n || (!draw && !sweet) || (from.far > 230 && to.far > 230)) continue;
      const { center, bound } = lane;
      const dx = center[0] - e.pos[0], dy = center[1] - e.pos[1], dz = center[2] - e.pos[2];
      if (dx * dx + dy * dy + dz * dz > (reach + bound) ** 2 ||
          dx * e.forward[0] + dy * e.forward[1] + dz * e.forward[2] < -3 - bound) continue;
      // Never cull pickups near the ship. Distant ribbons outside the
      // view need neither animated candy positions nor scenery stamps.
      const depth = dx*e.forward[0] + dy*e.forward[1] + dz*e.forward[2];
      if (dx*dx+dy*dy+dz*dz > (bound+18)**2 &&
          (!draw || Math.abs(dx*e.right[0]+dy*e.right[1]+dz*e.right[2]) > (depth+bound)*this.halfX+bound+4 ||
           Math.abs(dx*e.up[0]+dy*e.up[1]+dz*e.up[2]) > (depth+bound)*this.halfY+bound+4)) continue;
      const mine = this.here && (from === this.here || to === this.here);
      const stride = sweet && mine ? 1 : 2;
      const gold = lane.level >= 5;
      // At a distance one sign replaces the full landscape. Picking up all
      // the candy must not erase a landmark or affect its collision radius.
      if (draw && lane.level && lane !== nearby && lane.word !== this.trip?.info.road &&
          this.library.has('way_lamp') && (mine || dx*dx + dy*dy + dz*dz < 65*65)) {
        const k = Math.floor(n/2)*3;
        solid.add(points[k],points[k+1]+1.6,points[k+2],0,2.3,2.1,gold ? marker : post,0,1,1,1,.92);
      }
      for (let i = 0; i < n; i += stride) {
        if (sweet && t - eaten[i] < 24) continue;
        const x = points[3*i], y = points[3*i+1], z = points[3*i+2];
        if (!draw && (Math.abs(x - this.boat.pos[0]) >= 2.1 || Math.abs(z - this.boat.pos[2]) >= 2.1)) continue;
        const gx = x - e.pos[0], gy = y - e.pos[1], gz = z - e.pos[2];
        const dist2 = gx * gx + gy * gy + gz * gz;
        if (dist2 > limit || dist2 < 16 || gx * e.forward[0] + gy * e.forward[1] + gz * e.forward[2] < -3) continue;
        const zEye = gx*e.forward[0] + gy*e.forward[1] + gz*e.forward[2];
        if (dist2 > 18**2 &&
            (Math.abs(gx*e.right[0]+gy*e.right[1]+gz*e.right[2]) > zEye*this.halfX+3 ||
             Math.abs(gx*e.up[0]+gy*e.up[1]+gz*e.up[2]) > zEye*this.halfY+3)) continue;
        const far = Math.sqrt(dist2);
        const detail = this.sparse ? clamp((reach - far) / 20, 0, 1) : 1;
        if (!sweet) {
          solid.add(x, y, z, 0, 0.3, 0.3, dim, 0, 0.36, 0.42, 0.78, clamp((150 - far) / 90, 0, 0.7) * detail);
          continue;
        }
        const p: Vec = [x, y + Math.sin(t * 1.7 + i * 0.8) * 0.16, z];
        const c = gold ? goldTone : sweets[(i + from.row) % 5];
        const current = this.flow > 1.06 && far < 34;
        const w = current ? 0.83 : mine ? 0.72 : 0.58;
        if (current && !this.sparse && (i & 3) === 0)
          glow.add(...p, 0, 2.5, 2.5, 0, 1, .24, .94, 1, .52);
        solid.add(...p, Math.sin(t + i) * 0.3, w, w, candy, 0, c[0], c[1], c[2], clamp((130 - far) / 60, 0, 1) * clamp((far - 4) / 5, 0, 1) * detail);
        if (mine && detail === 1 && far < 70 && (Math.floor(t * 5) + i) % 7 === 0) glow.add(...p, 0, 2.2, 2.2, 0, 1, c[0], c[1], c[2], 0.75);
        if (dist2 < 18**2 && this.mode !== 'dock' && (x-this.boat.pos[0])**2 +
            (p[1]-this.boat.pos[1])**2 + (z-this.boat.pos[2])**2 < 2.1**2) {
          eaten[i] = t;
          this.nibble(p);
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
  private paintBits(dt: number, draw: boolean) {
    const { solid, glow } = this.screen, t = this.time;
    this.bits = this.bits.filter((b) => (b.age += dt) < b.life);
    for (const b of this.bits) {
      b.v = [b.v[0] * (1 - dt * 1.3), b.v[1] * (1 - dt * 1.3) - b.fall * dt, b.v[2] * (1 - dt * 1.3)];
      b.p = plus(b.p, b.v, dt);
      b.turn += b.spin * dt;
      const x = b.sway * Math.sin(t * 2.4 + b.spin * 9) * dt;
      b.p = plus(b.p, this.eye.right, x);
      if (!draw) continue;
      // 눈앞을 스치는 조각은 화면을 가리지 않게 흩어진다.
      const a = clamp((b.life - b.age) / 0.7, 0, 1) * clamp(b.age / 0.12, 0, 1) * clamp((size(minus(b.p, this.eye.pos)) - 4) / 4, 0, 1);
      solid.add(...b.p, b.turn, b.w, b.h, b.frame, 0, b.tint[0], b.tint[1], b.tint[2], a);
      if (b.glow) glow.add(...b.p, 0, b.w * 3.2, b.w * 3.2, 0, 1, b.tint[0], b.tint[1], b.tint[2], a * b.glow * 0.8);
    }
  }
  private paintBoat(feedbackOnly = false) {
    const { solid, glow } = this.screen, b = this.boat, t = this.time, e = this.eye;
    const manual = this.mode === 'fly' && !this.play && !this.auto;
    // A small immediate bank before the camera follows the pilot.
    const turn = manual && this.input.side ? 0.68 * this.craft.turn + 0.32 * this.input.side : this.craft.turn;
    const dock = this.mode === 'dock';
    const cart = this.mode === 'ride' || (this.auto && dock) || !!this.play?.steer;
    const own = this.ship;
    const name = wingView(shipView(own, dock, cart, b.joy, turn), t);
    const box = frames[name] ?? frames.boat;
    let h = (dock ? 4.1 : 2.5) * (this.wide ? 1 : 0.76) * (cart && !dock ? 1 : b.at[2] / (dock ? 15 : 9.2));
    const ratio = box[2] / box[3];
    let shown = b.pos;
    if (this.onRail) h = this.railHeight();
    else if (cart && !this.play?.steer) {
      // At rest only, frame wide ships next to the planet.
      const [width, height] = this.screen.dots;
      const [x, y, depth] = this.at(b.pos);
      const z = Math.max(4, depth);
      const k = this.scale(z);
      h = Math.min(h, width * (dock ? 0.32 : 0.36) / (ratio * k), height * (dock ? 0.28 : 0.21) / k);
      const padX = h * ratio * k * 0.59 + width * 0.025;
      const padY = h * k * 0.59 + height * 0.04;
      const cx = depth > 0 ? clamp(x, padX, width - padX) : width / 2;
      // The site header overlays the top of the canvas in both orientations.
      const cy = depth > 0 ? clamp(y, padY + height * 0.18, height - padY) : height * 0.7;
      if (cx !== x || cy !== y || z !== depth) {
        shown = plus(plus(plus(e.pos, e.forward, z), e.right, (cx - width / 2) / k), e.up, (height / 2 - cy) / k);
      }
    }
    const w = h * ratio;
    // 배 그림은 왼쪽을 본다. 머물 때는 별이 있는 오른쪽으로 돌려세운다.
    const flip = this.auto ? false : name === 'boatL' ? turn > 0 : dock && !name.startsWith('bug') && name === own.front;
    const squash = Math.sin(b.hop * 12) * b.hop * 0.12 - (manual ? this.input.ahead * 0.035 : 0);
    const lean = this.auto ? 0 : (cart ? 0 : Math.sin(t * 1.3) * 0.045) - clamp(turn, -1, 1) * (cart ? 0.09 : 0.14) + b.spin * b.spin * tau * 2;
    let separate = false;
    if (manual && this.freight === undefined && (this.touch || this.sparse || this.pace.slowGraphics)) {
      const [x, y, z] = this.at(b.pos), k = this.scale(z) * this.dotSize;
      const pet = own.mascot && this.library.has(own.mascot) ? own.mascot : undefined;
      this.pilot.prepare(own.back, own.front, own.hue, pet);
      separate = z > 0 && this.pilot.show(name, pet, x * this.dotSize, y * this.dotSize, w * k, h * k, lean, flip, squash, t);
    }
    if (feedbackOnly) return separate;
    if (!separate) this.pilot.hide();
    if (!separate && this.library.has(name)) solid.add(...shown, lean, w * (1 + squash), h * (1 - squash), frame(name), 6 + (flip ? 10 : 0), 1, 1, 1, 1, own.hue);
    if (this.freight && !dock && !cart) {
      // Pods bob on opposite tethers, in the ship's own frame of reference.
      for (let i = 0; i < this.freight; i++) {
        const side = (i ? 1 : -1) * (w * 0.48 + 0.72);
        const lift = -h * 0.18 + Math.sin(t * 4 + i * 1.9) * 0.09;
        const pod = plus(plus(b.pos, e.right, side), e.up, lift);
        for (let j = 1; j < 8; j++) {
          const cord = plus(plus(b.pos, e.right, side*j/8), e.up, lift - Math.sin(j * Math.PI / 8) * 0.12);
          solid.add(...cord,0,0.09,0.09,frame('dot'),0,1,0.87,0.5,1);
        }
        solid.add(...pod, lean, 0.95, 1.04, frame(i ? 'a_chest' : 'r_crystal'), 0, 1, 1, 1, 1);
        glow.add(...pod, 0, 2.2, 2.2, 0, 1, 0.4, 0.95, 1, 0.5);
      }
    }
    if (!separate && own.mascot && frames[own.mascot] && this.library.has(own.mascot)) {
      // 도감에서 고른 마스코트가 배 옆에서 통통거린다.
      const m = frames[own.mascot], long = h * 0.4, k = long / Math.max(m[2], m[3]), jump = Math.abs(Math.sin(t * 2.6)) * h * 0.05;
      solid.add(...plus(plus(plus(shown, e.right, w * 0.46), e.up, jump - h * 0.2), e.forward, -0.12), Math.sin(t * 1.7) * 0.08, m[2] * k, m[3] * k, frame(own.mascot), 0);
    }
    const lamp = own.lamp;
    glow.add(...plus(shown, e.forward, 0.3), 0, h * 2, h * 2, 0, 1, lamp[0], lamp[1], lamp[2], 0.66 + 0.1 * Math.sin(t * 5));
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
    return separate;
  }

  // ───────── 글자와 말풍선 ─────────
  private lastLabels = new Set<Star>();
  private placeLabels() {
    const k = this.dotSize, [w, h] = this.screen.dots;
    const shown: { s: Star; p: Vec }[] = [];
    if (!this.play?.solo) for (const s of this.list) {
      if (this.featured && s !== this.here) continue;
      if (!s.meanings.length || s.far >= 190 || (s !== this.here && s.far <= 9)) continue;
      const p = this.at(this.place(s));
      if (p[2] > 5 && p[0] > -10 && p[0] < w + 10 && p[1] > -10 && p[1] < h + 10) shown.push({ s, p });
    }
    shown.sort((a, b) => Number(b.s === this.here) - Number(a.s === this.here) || a.p[2] - b.p[2]);
    const taken: { x: number; y: number; r: number }[] = [];
    const labels: { x: number; y: number; w: number; h: number }[] = [];
    // Reserve the actual vehicle silhouette before placing any floating
    // planet names. Use the same projection as the rear sprite, not DOM reads.
    if (this.onRail) {
      const [x, y, depth] = this.at(this.boat.pos);
      const art = frames[wingView(this.ship.back, this.time)] ?? frames.boat;
      const half = this.railHeight() * this.scale(depth) * k / 2;
      labels.push({ x: x*k, y: y*k, w: half*art[2]/art[3] + 6, h: half + 6 });
    }
    // 고래나 거북 뒤로 지나가는 별은 글자도 함께 가려진다.
    const covers = this.friends.shapes();
    // 별 옆으로 나온 놀이기구 뒤의 별 글자도 가려진다.
    const front = this.docked ? this.garden.tags[0]?.p.seen : undefined;
    if (front) covers.push({ x: front.x, y: front.y, z: front.z, w: front.w * 0.95, h: front.h * 0.95 });
    const live = new Set<Star>();
    if (!this.play?.solo) for (const { s, p } of shown) {
      if (live.size >= (this.sparse ? 12 : 26)) break;
      const r = (this.scale(p[2]) * radius) | 0;
      const here = s === this.here && this.mode === 'dock';
      if (r * k < 12 && !here) continue;
      // Reserve the ink and the gloss in screen space, independent of buffer scale.
      const size12 = clamp(Math.round(r * k * (here ? .84 : 1.05) / 12), 2, 8) * 12;
      const small = !here && r * k < 21;
      const gloss = s.meanings[Math.max(0, s.face)]?.gloss ?? '';
      const gx = Math.round(p[0] * k), gy = Math.round((p[1] + r * (s.meanings.length > 1 ? 0.12 : 0.2)) * k);
      const em = clamp(Math.round(size12 * 0.36), 15, 24);
      const box = {x: gx, y: gy, w: Math.max(size12, small ? 0 : gloss.length * em) / 2 + 7, h: (size12 + (small ? 0 : em + 10)) / 2 + 5};
      if (!here && (gy < (this.wide ? 84 : 119) + box.h || labels.some(b => Math.abs(b.x-gx) < b.w + box.w && Math.abs(b.y-gy) < b.h + box.h))) continue;
      // 앞에 있는 별과 그 위의 집, 나무에 가린 별은 글자도 숨긴다.
      if (!here && this.leg && this.legShown > 0.5 && this.leg.hides(this.eye.pos, s.pos)) continue;
      if (!here && covers.some((o) => o.z < p[2] && Math.abs(o.x - p[0]) < o.w && Math.abs(o.y - p[1]) < o.h)) continue;
      if (!here && taken.some((o) => {
        const dx = p[0] - o.x, dy = p[1] - o.y;
        return Math.hypot(dx, dy) < o.r + r * 0.4 + 3 || (Math.abs(dx) < o.r * 0.9 && dy < 0 && dy > -o.r * 2.1);
      })) continue;
      labels.push(box);
      taken.push({ x: p[0], y: p[1], r });
      live.add(s);
      const el = this.visibleLabel(s);
      // 도트 글꼴이 깨지지 않도록 크기를 열두 점 단위로 맞춘다.
      const font = size12 + 'px';
      if (el.style.fontSize !== font) el.style.fontSize = font;
      if (el.hidden) el.hidden = false;
      if (el.classList.contains('edge')) el.classList.remove('edge');
      el.classList.toggle('here', here);
      el.classList.toggle('small', small);
      const y = p[1] + r * (s.meanings.length > 1 ? 0.12 : 0.2);
      el.style.transform = `translate3d(${Math.round(p[0] * k)}px,${Math.round(y * k)}px,0) translate(-50%,-50%)`;
      el.style.opacity = String(clamp((200 - s.far) / 60, 0.25, 1));
    }
    if (this.mode === 'fly' && !this.play?.solo) this.guide(live, k, w, h);
    this.placeTags(k);
    this.scent(k, w, h);
    for (const s of this.lastLabels) if (s.label && !live.has(s)) s.label.hidden = true;
    this.lastLabels = live;
    if (!this.bubble.hidden) {
      // 머물 때는 별 글자를 가리지 않게 배 옆에서 말한다.
      const dock = this.mode === 'dock', beside = dock || this.wide;
      this.bubble.classList.toggle('beside', beside);
      const p = this.at(plus(this.boat.pos, this.eye.up, beside ? 0 : 1.7));
      if (beside) {
        const [wide, tall] = this.bubbleSize;
        if (dock && this.wide && this.here) {
          const [cx,cy,depth] = this.at(this.place(this.here));
          const x = clamp(cx*k - wide/2, 104, Math.max(104,w*k*.70-wide-10));
          const y = Math.min(h*k-tall-14, (cy+this.scale(depth)*radius*1.35)*k+10);
          this.bubble.style.transform = 'translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
          return;
        }
        if (dock && !this.wide && this.here) {
          const [,cy,depth] = this.at(this.place(this.here));
          const card = this.root.querySelector<HTMLElement>('.voy-card:not([hidden])');
          const edge = (card?.offsetTop ?? h*k - 110) - (this.bubble.offsetHeight || tall) - 10;
          const y = Math.min(edge, (cy + this.scale(depth) * radius * 1.21)*k + 18);
          const x = Math.min(w*k-wide-8, Math.max(94,(w*k-wide)/2));
          this.bubble.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
          return;
        }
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
  /** 놀이기구 아래의 뜻 이름표. 머물 때는 하나, 날 때는 가까운 셋까지 붙인다. */
  private tagPool: HTMLElement[] = [];
  private placeTags(k: number) {
    const [w, h] = this.screen.dots;
    const list = this.play?.hides || this.featured ? [] : this.garden.tags.filter(({ p }) => p.seen && p.seen.x > 10 && p.seen.x < w - 10 && p.seen.y > 30 && p.seen.y < h - 20).slice(0, this.docked ? 1 : 3);
    while (this.tagPool.length < 3) {
      const el = document.createElement('div');
      el.className = 'voy-tag';
      el.setAttribute('aria-hidden', 'true');
      this.labels.append(el);
      this.tagPool.push(el);
    }
    this.tagPool.forEach((el, i) => {
      const tag = list[i];
      if (el.hidden !== !tag) el.hidden = !tag;
      if (!tag) return;
      const m = tag.star.meanings[tag.meaning], text = m.gloss + tag.star.char;
      if (el.dataset.text !== text) {
        el.dataset.text = text;
        el.style.setProperty('--spot', m.color);
        el.replaceChildren();
        for (const [name, value] of [['b', m.gloss], ['i', tag.star.char]]) el.append(Object.assign(document.createElement(name), { textContent: value }));
      }
      const s = tag.p.seen!;
      el.style.transform = `translate3d(${Math.round(s.x * k)}px,${Math.round((s.y + s.h) * k + 4)}px,0) translate(-50%,0)`;
    });
  }
  /** 가까운 별이 화면 밖에 있으면 가장자리에서 방향을 알려 준다. 아이가 길을 잃지 않게 한다. */
  private guide(live: Set<Star>, k: number, w: number, h: number) {
    const near: Star[] = [], count = live.size > 4 ? 1 : 3;
    for (const s of this.list) {
      if (!s.meanings.length || live.has(s) || (live.size && s.far >= 150)) continue;
      let i = near.length;
      while (i && s.far < near[i - 1].far) i--;
      if (i >= count) continue;
      near.splice(i, 0, s);
      if (near.length > count) near.pop();
    }
    // 아무리 멀리 나와도 가장 가까운 글자별 하나는 늘 가리킨다.
    for (const s of near) {
      if (s.far >= 150 && live.size) break;
      const el = this.visibleLabel(s);
      live.add(s);
      if (el.hidden) el.hidden = false;
      if (!el.classList.contains('edge')) el.classList.add('edge');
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
  private hunt?: { kind: string; el: HTMLElement; where: () => Vec | undefined };
  seek(kind: string, el: HTMLElement) {
    this.point({ kind, el, where: () => this.friends.where(kind) });
    this.depart();
  }
  /** 화면 안팎의 한 곳을 가리킨다. 인수가 없으면 거둔다. */
  point(hunt?: { kind: string; el: HTMLElement; where: () => Vec | undefined }) {
    this.hunt?.el.remove();
    this.hunt = hunt;
    if (!hunt) return;
    hunt.el.classList.add('voy-star', 'edge', 'voy-hunt');
    this.labels.append(hunt.el);
  }
  found(kind: string) {
    if (this.hunt?.kind !== kind) return;
    this.hunt.el.remove();
    this.hunt = undefined;
  }
  private scent(k: number, w: number, h: number) {
    if (!this.hunt) return;
    const { el, where } = this.hunt, pos = where();
    if (!pos) return;
    const p = this.at(pos);
    const inside = p[2] > 0 && p[0] > 30 && p[0] < w - 30 && p[1] > 80 && p[1] < h - 90;
    el.hidden = this.mode === 'dock';
    el.classList.toggle('spot', inside);
    if (inside) el.style.transform = `translate3d(${Math.round(p[0] * k)}px,${Math.round((p[1] - this.scale(p[2]) * 5) * k - 40)}px,0) translate(-50%,-50%)`;
    else this.toEdge(el, pos, k, w, h);
  }
  // Rotation keeps advancing offscreen, but only rebuild visible ink.
  private visibleLabel(s: Star) {
    const el = s.label ?? this.makeLabel(s);
    const face = Math.max(0, s.face);
    if (s.labelFace !== face) {
      this.hooks.paint(el, s.char, face);
      s.labelFace = face;
    }
    return el;
  }
  private makeLabel(s: Star) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'voy-star';
    // 손가락은 별 그림을 바로 누르고, 글쇠와 화면 낭독기는 이 단추를 쓴다.
    el.onclick = () => {
      const current = this.stars.get(s.char);
      if (current && current !== this.here) this.selectStar(current);
    };
    this.labels.append(el);
    s.label = el;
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
