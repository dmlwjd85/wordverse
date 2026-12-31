// 글자별 동네. 깨운 별의 둘레에만 뜻 놀이기구와 볼거리가 자란다. 별이 없는 곳에는 아무것도 없다.
import { keep } from './keep';
import { known, draw, pick, play, ahead, type Prop } from './props';
import type { Batch } from './screen';
import { clamp, minus, plus, size, smooth, type Vec } from './steer';
import type { Star, Voyage } from './voyage';
import { zoneAt } from './zones';

const store = () => {
  const list = keep.json('finds');
  return new Set<string>(Array.isArray(list) ? list : []);
};
type Ride = Prop & { meaning: number; base: Vec; near: number };
type Town = { star: Star; rides: Ride[]; sights: (Prop & { base: Vec })[]; grow: number };
const chance = (s: string) => {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 13;
  return ((Math.imul(h, 1540483477) >>> 0) % 100003) / 100003;
};
/** 배운 낱말과 뜻이 많은 별일수록 동네가 커진다. 0에서 1까지. */
export const growth = (words: number, meanings: number, seen: boolean) =>
  meanings ? clamp(0.34 + words * 0.1 + (meanings - 1) * 0.09 + (seen ? 0.12 : 0), 0, 1) : 0;
/** 그 자리에 닿는 글자별 동네의 기운. 가까울수록, 큰 동네일수록 세다. */
export function lushAt(p: Vec, towns: { pos: Vec; grow: number }[]) {
  let sum = 0;
  for (const { pos, grow } of towns) {
    if (!grow) continue;
    const dx = pos[0] - p[0], dy = pos[1] - p[1], dz = pos[2] - p[2];
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 >= 86 * 86) continue;
    sum += (0.35 + grow * 0.75) * (1 - smooth(clamp((Math.sqrt(d2) - 24) / 62, 0, 1)));
    if (sum >= 1) return 1;
  }
  return clamp(sum, 0, 1);
}

export class Garden {
  private sea: Voyage;
  private towns = new Map<string, Town>();
  private drawn: Prop[] = [];
  found = store();
  constructor(sea: Voyage) {
    this.sea = sea;
  }
  get lights() {
    return [...this.towns.values()].map((t) => ({ pos: t.star.pos, grow: t.grow }));
  }
  /** 새로 깨어났거나 낱말이 늘어난 별의 동네만 다시 꾸민다. */
  settle(list: Star[]) {
    const old = this.towns;
    this.towns = new Map();
    for (const star of list) {
      const grow = growth(star.words, star.meanings.length, star.seen);
      const was = old.get(star.char);
      if (was && Math.abs(was.grow - grow) < 0.01 && was.rides.length === (star.meanings.length || star.dreams.length)) {
        was.star = star;
        this.towns.set(star.char, was);
      } else this.towns.set(star.char, this.build(star, grow, list));
    }
  }
  private build(star: Star, grow: number, list: Star[]): Town {
    const { char } = star, rides: Ride[] = [], sights: Town['sights'] = [];
    const all = star.meanings.length ? star.meanings.map((m) => m.ride) : star.dreams;
    all.slice(0, 8).forEach((r, i, a) => {
      const q = (i / a.length) * Math.PI * 2 + chance(char) * 6;
      const base: Vec = [Math.cos(q) * 9.4, Math.sin(i * 2.4 + chance(char) * 9) * 2.4 - 0.4, Math.sin(q) * 9.4];
      rides.push({
        art: r.art, act: r.act, line: r.line, name: star.meanings[i]?.gloss ?? '', p: plus(star.pos, base), base, w: 4.5,
        flip: false, seed: chance(char + i), at: -9, meaning: i, near: 0, dream: !star.meanings.length,
      });
    });
    if (grow) {
      const { a: zone } = zoneAt(star.pos);
      // 별이 촘촘한 곳은 놀이기구만으로도 북적이니 볼거리를 줄인다.
      const crowd = list.filter((o) => o !== star && size(minus(o.pos, star.pos)) < 40).length;
      const count = Math.round((1 + grow * 6) * clamp(1.15 - crowd * 0.13, 0.25, 1)), spots: Vec[] = [];
      for (let i = 0; spots.length < count && i < 90; i++) {
        const y = (chance(char + '높' + i) * 2 - 1) * 0.6, q = chance(char + '쪽' + i) * Math.PI * 2, r = Math.sqrt(1 - y * y);
        const far = 15 + 17 * chance(char + '멀' + i);
        const base: Vec = [Math.cos(q) * r * far, y * far, Math.sin(q) * r * far], p = plus(star.pos, base);
        if (spots.some((o) => size(minus(o, base)) < 9) || list.some((o) => o !== star && size(minus(o.pos, p)) < 19)) continue;
        spots.push(base);
        const s = zone.sights[Math.floor(chance(char + i) * zone.sights.length + sights.length * 3) % zone.sights.length];
        sights.push({
          art: s.art, act: s.act, line: s.line, name: s.name, p, base, w: 5.6 + 2 * chance(char + '큰' + i),
          flip: chance(char + '돌' + i) > 0.5, seed: chance(char + '씨' + i), at: -9,
        });
      }
      // 많이 자란 동네 뒤에는 큰 풍경이 펼쳐진다.
      const views = grow > 0.92 ? 2 : grow > 0.6 ? 1 : 0;
      for (let k = 0; k < views; k++) {
        const q = chance(char + '풍경' + k) * Math.PI * 2 + k * Math.PI;
        for (const far of [42, 48, 54]) {
          const base: Vec = [Math.cos(q) * far, -7 - 5 * chance(char + '밑' + k), Math.sin(q) * far], p = plus(star.pos, base);
          if (list.some((o) => size(minus(o.pos, p)) < 27)) continue;
          sights.push({
            art: `v_${zone.name}${(k + Math.round(chance(char))) % 2}`, act: 'calm', line: '', name: zone.title, p, base, w: 40,
            flip: chance(char + '면' + k) > 0.5, seed: chance(char + k), at: -9, big: true,
          });
          break;
        }
      }
    }
    return { star, rides, sights, grow };
  }
  count(names: Iterable<string>) {
    let n = 0;
    for (const name of names) if (this.found.has(name)) n++;
    return n;
  }
  /** 다른 기기에서 모은 도감이 오면 바꾼다. */
  recall() {
    this.found = store();
  }
  collect(o: Prop) {
    if (this.found.has(o.art) || o.big || o.dream) return false;
    this.found.add(o.art);
    keep.set('finds', JSON.stringify([...this.found].sort()));
    this.sea.sweeten(2);
    this.sea.sounds.sound('found');
    this.sea.root.dispatchEvent(new CustomEvent('voyage-found', { detail: o.name }));
    return true;
  }
  /** 뜻이 앞으로 돌아오면 그 뜻의 놀이기구가 저절로 한 번 움직인다. */
  show(char: string, meaning: number) {
    const ride = this.towns.get(char)?.rides[meaning];
    if (ride && !ride.dream) play(this.sea, ride, false);
  }
  focus(char: string, meaning: number) {
    return this.towns.get(char)?.rides[meaning];
  }
  tap(x: number, y: number, reach: number, nearer: number) {
    const hit = pick(this.drawn, x, y, reach);
    if (!hit || hit.seen!.z > nearer) return false;
    this.touch(hit);
    return true;
  }
  touch(o: Prop) {
    play(this.sea, o);
    this.collect(o);
    this.sea.sounds.say(o.line, 2.6);
  }
  tags: { p: Prop; star: Star; meaning: number }[] = [];
  paint(dt: number, solid: Batch, glow: Batch) {
    const sea = this.sea, e = sea.view, here = sea.here, dock = sea.docked;
    this.drawn.length = 0;
    this.tags.length = 0;
    // All rides share the same easing constants for this frame.
    const cruising = 1 - Math.exp(-1.6 * dt), landing = 1 - Math.exp(-3.4 * dt), focus = 1 - Math.exp(-4 * dt);
    const [sw, sh] = sea.dots, f = sh / 2 / Math.tan(e.fov / 2);
    const range = sea.detailRange;
    for (const { star, rides, sights } of this.towns.values()) {
      if (star.far > 168) continue;
      const mine = star === here && (dock || sea.landing);
      if (!mine && star.far > range + 22) continue;
      const n = rides.length;
      for (const o of rides) {
        let goal: Vec | undefined, wish = 0;
        if (mine && !o.dream) {
          const face = Math.max(0, star.face), turn = (o.meaning - face + n) % n;
          if (!turn) {
            // 지금 보이는 뜻의 놀이기구는 별과 소개판 사이로 나온다.
            const z = star.far - (sea.wide ? 3 : 2.5);
            const x = sea.wide ? 0.062 * sw : 0.33 * sw, y = sea.wide ? -0.045 * sh : 0.17 * sh;
            goal = plus(plus(plus(e.pos, e.forward, z), e.right, (x / f) * z), e.up, (y / f) * z);
            wish = 1;
          } else {
            const q = n > 2 ? ((turn - 1) / (n - 2)) * 2 - 1 : 0.4;
            goal = plus(plus(plus(star.pos, e.right, q * 13 - 3), e.forward, 13 - Math.abs(q) * 5), e.up, 4.6 - Math.abs(q) * 6);
          }
        }
        const blend = mine ? landing : cruising;
        for (let i = 0; i < 3; i++) {
          const target = goal ? goal[i] : star.pos[i] + o.base[i];
          o.p[i] += (target - o.p[i]) * blend;
        }
        o.near += (wish - o.near) * focus;
        const { d, z } = ahead(sea, o.p);
        if (z < 3 || d > 150 || (!mine && d > range) || (!mine && sea.leg?.hides(e.pos, o.p))) continue;
        const small = sea.wide ? 1 : 0.62;
        draw(sea, o, solid, glow, (mine || range >= 150 ? 1 : clamp((range - d) / 16, 0, 1)) * clamp((150 - d) / 40, 0, 1) * clamp((d - 4) / 5, 0, 1), 1 + o.near * (mine ? 1.4 * small - 1 : 0));
        if (o.dream) continue;
        this.drawn.push(o);
        if ((mine && wish) || (!dock && d < 40)) this.tags.push({ p: o, star, meaning: o.meaning });
      }
      for (const o of sights) {
        const { d, z } = ahead(sea, o.p), reach = Math.min(range, o.big ? 168 : 128);
        if (z < (o.big ? 9 : 3) || d > reach) continue;
        // 머무는 별과 소개판을 가리는 볼거리는 잠깐 흩어진다.
        const block = mine && z < star.far + 5 ? 0 : 1;
        const near = o.near2 ?? 1;
        o.near2 = near + (block - near) * focus;
        if (o.near2 < 0.04) continue;
        draw(sea, o, solid, glow, clamp((reach - d) / 40, 0, 1) * clamp((d - (o.big ? 12 : 4)) / (o.big ? 12 : 5), 0, 1) * o.near2);
        if (!o.big) this.drawn.push(o);
      }
    }
    this.tags.sort((a, b) => (a.p.seen?.z ?? 99) - (b.p.seen?.z ?? 99));
  }
}
export { known };
