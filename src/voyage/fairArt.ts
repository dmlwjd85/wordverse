import { clamp, ease, rideAt, streetLightAt, cabinLightAt, wheelAngle, wheelStart, litAt } from './power';
import type { Port } from './voyage';
const { round: R, sin: S, cos: C, PI, floor: F } = Math,
  tau = PI * 2;
const ink = '#0b1030',
  deep = '#172251',
  blue = '#304787',
  steel = '#6789c5',
  ice = '#bdfaff',
  teal = '#26bccc',
  mint = '#6bfce4',
  gold = '#ffb43d',
  sun = '#ffe48d',
  white = '#fffce5',
  pink = '#ff709c',
  red = '#dc404c',
  wine = '#882e65',
  violet = '#9759ce',
  coal = '#362552';
const tones = [pink, gold, mint, '#74bfff', '#d7a0ff', sun];
const noise = (i: number) => {
  const n = S(i * 379.93 + 47) * 6633;
  return n - F(n);
};
// Pixel primitives. All drawing is aligned to the logical pixel grid.
export class Dots {
  g: CanvasRenderingContext2D;
  constructor(c: HTMLCanvasElement) {
    this.g = c.getContext('2d')!;
    this.g.imageSmoothingEnabled = false;
  }
  box(x: number, y: number, w: number, h: number, color: string) {
    this.g.fillStyle = color;
    this.g.fillRect(R(x), R(y), R(w), R(h));
  }
  line(x: number, y: number, X: number, Y: number, c: string, b = 1) {
    const dx = X - x,
      dy = Y - y,
      n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
    for (let i = 0; i <= n; i++) this.box(x + (i * dx) / n, y + (i * dy) / n, b, b, c);
  }
  oval(x: number, y: number, w: number, h: number, c: string) {
    h = Math.max(1, R(h));
    for (let j = -h; j <= h; j++) {
      const d = R(w * Math.sqrt(1 - (j / (h + 0.2)) ** 2));
      this.box(x - d, y + j, d * 2 + 1, 1, c);
    }
  }
  ring(x: number, y: number, r: number, c: string, b = 1) {
    const n = R(7 * r);
    for (let i = 0; i < n; i++) this.box(x + r * C((i * tau) / n), y + r * S((i * tau) / n), b, b, c);
  }
  tri(x: number, y: number, r: number, h: number, c: string) {
    for (let i = 0; i < h; i++) {
      const w = R((r * i) / h);
      this.box(x - w, y + i, 1 + w * 2, 1, c);
    }
  }
  panel(x: number, y: number, w: number, h: number, c: string, rim = steel) {
    this.box(x - 1, y - 1, w + 2, h + 2, ink);
    this.box(x, y, w, h, c);
    this.box(x, y, w, 1, rim);
    this.box(x, y, 1, h, rim);
    this.box(x, y + h - 2, w, 2, '#0b123b77');
  }
  glow(x: number, y: number, r: number, c: string) {
    const g = this.g;
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 3; i > 0; i--) {
      g.globalAlpha = 0.045 + (3 - i) * 0.042;
      this.oval(x, y, (r * i) / 3, (r * i) / 3, c);
    }
    g.restore();
  }
  star(x: number, y: number, c: string, r = 2) {
    this.box(x - r, y, 2 * r + 1, 1, c);
    this.box(x, y - r, 1, r * 2 + 1, c);
    this.box(x, y, 1, 1, white);
  }
  lamp(x: number, y: number, on: boolean, c = sun, r = 2) {
    if (on) {
      this.glow(x, y, r * 3 + 2, c);
      this.oval(x, y, r, r, c);
      this.box(x - 1, y - 1, 2, 2, white);
    } else {
      this.oval(x, y, r, r, blue);
      this.box(x - 1, y - 1, 1, 1, steel);
    }
  }
  rotor(x: number, y: number, r: number, a: number, n = 8) {
    this.oval(x, y, r + 2, r + 2, ink);
    this.ring(x, y, r + 1, steel);
    for (let i = 0; i < n; i++) {
      const z = a + (i * tau) / n;
      this.line(x, y, x + (r - 2) * C(z), y + (r - 2) * S(z), blue, 3);
      this.line(x, y, x + (r - 2) * C(z), y + (r - 2) * S(z), i ? ice : gold);
      this.line(x + r * 0.56 * C(z), y + r * 0.56 * S(z), x + (r - 1) * C(z + 0.34), y + (r - 1) * S(z + 0.34), i ? teal : gold, 2);
    }
    this.oval(x, y, R(r * 0.24), R(r * 0.24), gold);
    this.box(x - 1, y - 1, 2, 2, white);
  }
  car(x: number, y: number, t: number, head = true) {
    this.oval(x, y + 1, 30, 2, ink);
    this.box(x - 23, y - 14, 46, 11, ink);
    this.box(x - 20, y - 16, 30, 6, red);
    this.box(x - 12, y - 23, 21, 12, ink);
    this.box(x - 15, y - 21, 28, 10, red);
    this.box(x - 11, y - 22, 19, 2, sun);
    for (let k = 0; k < 7; k++) {
      this.box(x - 10 - k * 0.55, y - 20 + k, 8 + k * 0.5, 1, ice);
      this.box(x + 1, y - 20 + k, 6 + k, 1, teal);
    }
    this.box(x - 22, y - 13, 46, 9, red);
    this.box(x - 22, y - 13, 46, 2, gold);
    this.box(x - 24, y - 10, 5, 4, pink);
    this.box(x + 19, y - 11, 6, 3, head ? white : steel);
    this.box(x - 8, y - 6, 16, 2, blue);
    this.box(x - 5, y - 11, 10, 3, mint);
    for (const k of [-14, 14]) {
      this.oval(x + k, y - 4, 6, 6, ink);
      this.oval(x + k, y - 4, 4, 4, steel);
      this.oval(x + k, y - 4, 2, 2, deep);
      this.box(x + k + 3 * C(t), y - 4 + 3 * S(t), 2, 2, white);
    }
    if (head) this.glow(x + 25, y - 10, 8, gold);
  }
}
function backdrop(d: Dots, w: number, h: number) {
  const cut = R(0.72 * h);
  const c = ['#080f30', '#10163e', '#181e53', '#262463', '#343078', '#4c3582', '#743e8c', '#a3488c', '#df6486', '#ff9b7d'];
  for (let i = 0; i < c.length; i++) d.box(0, (cut * i) / 10, w, Math.ceil(cut / 10) + 2, c[i]);
  for (let i = 0; i < w * 0.83; i++) {
    const x = noise(i) * w,
      y = noise(i + 81) * cut;
    if (i % 12 === 0) d.star(x, y, i % 2 ? ice : sun, i % 5 ? 1 : 2);
    else d.box(x, y, 1, 1, i % 3 ? steel : ice);
  }
  const mx = R(w * 0.15),
    my = R(h * 0.144);
  d.glow(mx, my, 34, gold);
  d.oval(mx, my, 14, 14, sun);
  d.oval(mx + 5, my - 5, 13, 13, '#151b4b');
  d.star(mx + 17, my - 5, white, 3);
  for (let j = 0; j < 28; j++) {
    const x = noise(j + 4) * w,
      y = (0.21 + noise(j + 354) * 0.37) * h;
    d.box(x, y, 12 + noise(j + 2) * 54, 2, '#f89dde30');
    d.box(x + 11, y - 3, 16 + noise(j) * 20, 3, '#f797de1c');
  }
  for (let k = 0; k < 3; k++)
    for (let x = 0; x < w; x += 2) {
      const y = R(cut - h * (0.18 - k * 0.062) + h * (0.043 * S(x * 0.055 + k) + 0.045 * C(x * 0.023 - k * 2) + 0.012 * noise(x)));
      d.box(x, y, 2, cut - y + 1, ['#573878', '#362d66', '#1e2654'][k]);
    }
  for (let i = 0; i < w; i += 9) {
    const y = cut - 12 - R(noise(i) * h * 0.17);
    d.box(i, y, 8 + R(noise(i + 10) * 6), cut - y, deep);
    for (let j = y + 3; j < cut; j += 5)
      for (let k = i + 2; k < i + 8; k += 3) if (noise(j * k) > 0.52) d.box(k, j, 1, 2, (j + k) % 3 ? steel : sun);
  }
  d.box(0, cut, w, h - cut, deep);
  for (let j = 0; j < 60; j++) d.box(noise(j) * w, cut + noise(j + 22) * (h - cut), 3 + R(noise(j + 10) * 23), 1, blue);
}
function water(d: Dots, x: number, y: number, w: number, h: number, t: number) {
  d.box(x, y, w, h, '#156caa');
  d.box(x, y, w, 2, ice);
  for (let i = 0; i < h * 1.9; i++) {
    const p = (noise(i + 90) + t * 0.13) % 1;
    d.box(x + p * (w - 9), y + 2 + noise(i + 2) * (h - 3), 2 + noise(i) * 7, 1, [teal, ice, blue][i % 3]);
  }
}
function plant(d: Dots, x: number, y: number, t: number, on: number) {
  const open = ease(on / 0.9),
    p = on >= 1.95;
  water(d, 0, y - 50, x + 4, 52, t);
  d.panel(x - 8, y - 66, 20, 69, blue, steel);
  d.panel(x - 13, y - 70, 30, 7, deep, ice);
  for (let j = 0; j < 4; j++) d.box(x - 8 + j * 5, y - 62, 2, 53, steel);
  d.panel(x + 9, y - 58, 11, 55, deep);
  d.panel(x + 7, y - 61, 15, 5, steel, ice);
  d.panel(x + 11, y - 47 - 11 * open, 8, 12, red, gold);
  if (open > 0) {
    for (let i = 0; i < 36 * open; i++) {
      const v = i / 35;
      d.box(x + 13 + 18 * v, y - 44 + 38 * v * v, 7, open * 9 + 1, i % 5 === 0 ? ice : teal);
      if ((i + R(t * 28)) % 5 < 2) d.box(x + 13 + 18 * v, y - 44 + 38 * v * v, 3, 2, white);
    }
    for (let i = 0; i < 16; i++) d.box(x + 26 + 16 * noise(i), y - 4 + 7 * S(t * 7 + i), 2, 2, i % 2 ? white : mint);
  }
  d.panel(x + 39, y - 29, 24, 30, blue);
  d.panel(x + 37, y - 33, 28, 6, red, pink);
  for (let i = 0; i < 3; i++) d.box(x + 41 + i * 7, y - 23, 5, 8, p ? sun : deep);
  d.box(x + 31, y - 12, 20, 4, steel);
  const shaft = Math.max(0, t - on + Math.max(0, on - 0.62)) * ease((on - 0.62) / 0.6);
  d.rotor(x + 29, y - 11, 13, shaft * 3);
  d.ring(x + 29, y - 11, 13, p ? gold : steel);
  if (p) {
    d.box(x + 39, y - 32, 25, 2, gold);
    const v = (on - 1.95) / 0.54;
    d.glow(x + 51, y - 23, 13, sun);
    if (v < 1) d.ring(x + 51, y - 15, 4 + 13 * v, mint);
  }
  d.lamp(x + 52, y - 8, p, mint, 3);
  if (p) d.star(x + 52, y - 8, white, 4);
}
function tower(d: Dots, x: number, y: number) {
  for (const side of [-1, 1]) {
    d.line(x - 2 * side, y, x + side * 10, y + 42, ink, 3);
    d.line(x - 2 * side, y, x + side * 10, y + 42, steel);
  }
  for (let j = 0; j < 4; j++) {
    const v = j * 9;
    d.line(x - j * 2, y + v + 6, x + j * 2 + 2, y + v + 15, steel);
    d.line(x + j * 2, y + v + 6, x - j * 2 - 2, y + v + 15, blue);
  }
  d.box(x - 10, y + 3, 22, 3, deep);
  d.box(x - 6, y - 3, 13, 2, steel);
}
function beam(d: Dots, x: number, y: number, X: number, Y: number, u: number, lights = false) {
  const n = Math.ceil(Math.max(Math.abs(X - x), Math.abs(Y - y)));
  for (let i = 0; i <= n; i++) {
    const f = i / n,
      xx = x + (X - x) * f,
      yy = y + (Y - y) * f + S(PI * f) * (lights ? 9 : 6);
    d.box(xx, yy, 2, 2, ink);
    d.box(xx, yy, 1, 1, lights ? steel : u >= f ? mint : blue);
    if (lights && i % 11 === 0) {
      d.box(xx, yy, 1, 4, ink);
      d.lamp(xx, yy + 5, f <= u, tones[F(i / 11) % 6], 2);
    }
  }
  if (!lights && u > 0 && u < 1) {
    const xx = x + (X - x) * u,
      yy = y + (Y - y) * u + 6 * S(u * PI);
    d.glow(xx, yy, 15, mint);
    d.star(xx, yy, white, 6);
  }
}

export function cabin(d: Dots, x: number, y: number, c: string, lit: boolean, selected: boolean) {
  d.box(x - 1, y, 3, 6, ink);
  d.box(x, y, 1, 4, steel);
  d.panel(x - 8, y + 5, 17, 14, lit ? c : blue, lit ? white : steel);
  d.panel(x - 6, y + 2, 13, 4, lit ? c : blue);
  d.box(x - 6, y + 7, 13, 7, ink);
  d.box(x - 5, y + 8, 5, 5, lit ? sun : deep);
  d.box(x + 1, y + 8, 5, 5, lit ? sun : deep);
  d.box(x - 5, y + 17, 11, 2, lit ? wine : deep);
  d.box(x - 6, y + 15, 13, 1, lit ? white : steel);
  if (lit) {
    d.glow(x, y + 11, 9, c);
    if (selected) d.star(x, y + 11, white, 4);
  }
}
export function wheel(d: Dots, x: number, y: number, r: number, t: number, on: number, turn = 0) {
  // Rotation decelerates to an exact docking position before boarding.
  const z = wheelAngle(on) + PI / 2 + turn,
    lit = on >= 7.4,
    N = 12;
  for (const side of [-1, 1]) {
    const X = x + side * r * 0.55,
      Y = y + r + 19;
    d.line(x - 4, y, X - 4, Y, ink, 9);
    d.line(x - 2, y, X - 3, Y, blue, 6);
    d.line(x - 2, y, X - 3, Y, lit ? gold : steel, 2);
    d.panel(X - 10, Y, 22, 6, blue);
  }
  for (const v of [1, 0.82, 0.49]) {
    d.ring(x, y, r * v, ink, 4);
    d.ring(x, y, r * v, lit ? (v === 1 ? pink : gold) : steel, 2);
  }
  for (let i = 0; i < N; i++) {
    const q = z + (tau * i) / N,
      X = x + r * C(q),
      Y = y + r * S(q);
    for (const k of [-1, 1]) {
      const u = q + (PI * k) / N;
      d.line(x + r * 0.82 * C(u), y + r * 0.82 * S(u), X, Y, lit ? sun : steel);
      d.line(x + r * 0.5 * C(u), y + r * 0.5 * S(u), X, Y, lit ? pink : blue);
    }
    d.line(x, y, X, Y, blue, 3);
    d.line(x, y, X, Y, lit ? ice : steel);
    for (const v of [0.37, 0.6, 0.77]) {
      const a = on >= 6.53 + (i / 12) * 0.88;
      d.lamp(x + r * v * C(q), y + r * v * S(q), a, i % 2 ? mint : sun, 1);
    }
  }
  for (let i = 0; i < 72; i++) {
    const q = z + (tau * i) / 72;
    if (on >= 6.3 + i * 0.016) {
      const X = x + r * C(q),
        Y = y + r * S(q);
      const flash = (i + F(t * 7)) % 12 === 0;
      d.box(X, Y, 2, 2, flash ? white : gold);
      if (flash) d.glow(X, Y, 6, sun);
    }
  }
  for (let i = 0; i < N; i++) {
    const q = z + (tau * i) / N;
    cabin(d, x + r * C(q), y + r * S(q), tones[i % 6], on >= cabinLightAt(i), i === 9);
  }
  d.oval(x, y, 14, 14, ink);
  d.oval(x, y, 12, 12, lit ? red : blue);
  d.ring(x, y, 10, lit ? sun : steel);
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 - PI / 2;
    d.line(x + 8 * C(a), y + 8 * S(a), x + 8 * C(a + (tau * 2) / 5), y + 8 * S(a + (tau * 2) / 5), lit ? sun : steel, 2);
  }
  if (lit) d.glow(x, y, 20, gold);
}
function tent(d: Dots, x: number, y: number, r: number, lit: boolean, c: string, t: number) {
  const a = lit ? c : blue;
  d.box(x - 1, y - r - 29, 2, 17, steel);
  for (let j = 0; j < 12; j++) d.box(x + j, y - r - 29 + S(j * 0.4 - t * 3) * 1.5, j ? 1 : 2, 8 - F(j / 2), pink);
  d.panel(x - r + 4, y - 20, 2 * r - 8, 20, a);
  for (let j = 0; j < r; j++) {
    const q = j / r,
      v = R(r * (q * 0.5 + 0.5 * q * q));
    d.box(x - v, y - r - 17 + j, 2 * v + 1, 1, a);
    for (const s of [-1, 1]) d.box(x + s * v * 0.6 - v * 0.16, y - r - 17 + j, v * 0.32, 1, lit ? sun : steel);
  }
  d.panel(x - r, y - 19, r * 2, 5, a);
  for (let j = -r + 3; j <= r - 2; j += 6) d.lamp(x + j, y - 16, lit, sun, 1);
  for (let i = -1; i <= 1; i++) d.panel(x + i * 10 - 3, y - 11, 6, 10, lit ? sun : deep);
}
// A short celebration above the town. Each rocket rises before it opens,
// and the sparks fall away before the selected cabin arrives.
function festival(d: Dots, w: number, h: number, on: number) {
  for (const [start, pos, height, color] of [
    [7.72, 0.32, 0.27, pink],
    [8.46, 0.88, 0.18, mint],
    [9.43, 0.42, 0.225, gold],
  ] as const) {
    const u = (on - start) / 1.88;
    if (u <= 0 || u >= 1) continue;
    const x = R(w * pos),
      y = R(h * height),
      r = Math.min(w, h) * 0.091;
    if (u < 0.28) {
      const p = ease(u / 0.28),
        Y = y + (1 - p) * h * 0.33;
      d.line(x, Y, x, Y + 10, color);
      d.star(x, Y, white, 2);
      continue;
    }
    const age = (u - 0.28) / 0.72;
    const reach = r * (1 - (1 - age) ** 3);
    if (age < 0.25) d.glow(x, y, r * (1 - 4 * age), color);
    for (let i = 0; i < 26; i++) {
      const a = (tau * i) / 26,
        v = reach * (i % 2 ? 0.67 : 1);
      const X = x + C(a) * v,
        Y = y + S(a) * v + age * age * r * 0.6;
      if (age > 0.67 + noise(i) * 0.33) continue;
      d.line(X, Y, X - C(a) * r * 0.14 * (1 - age), Y - S(a) * r * 0.14 * (1 - age), color);
      if (i % 3 === 0 && age < 0.74) d.star(X, Y, white, 1);
    }
  }
}
function castle(d: Dots, x: number, y: number, t: number, on: number) {
  d.panel(x - 22, y - 34, 43, 34, blue);
  for (let k = -1; k <= 1; k++) {
    const X = x + 17 * k,
      top = y - (k ? 38 : 53),
      lit = on > 5.5 + k * 0.18;
    d.panel(X - 7, top, 14, y - top, lit ? '#cf82ae' : blue);
    d.tri(X, top - 22, 11, 23, lit ? violet : coal);
    d.line(X, top - 21, X - 9, top - 1, lit ? pink : steel);
    for (let j = 0; j < 3; j++) {
      const onAt = 5.22 + (k + 1) * 0.19 + (2 - j) * 0.08;
      d.panel(X - 3, top + 4 + 11 * j, 5, 7, on >= onAt ? sun : deep);
      if (on >= onAt) {
        d.box(X - 1, top + 4 + 11 * j, 1, 7, gold);
        d.glow(X, top + 7 + 11 * j, on - onAt < 0.24 ? 12 : 6, sun);
      }
    }
    d.lamp(X, top - 23, lit, sun, 2);
  }
  d.oval(x, y - 10, 7, 8, ink);
  d.box(x - 7, y - 10, 15, 11, ink);
  if (on > 5.9) d.star(x, y - 26, gold, 4 + R(S(t * 3)));
}
type ParkPort = Pick<Port, 'pos' | 'seen' | 'char'> & { meanings: { color: string }[] };
export class ParkPicture {
  scene = document.createElement('canvas');
  private bg = document.createElement('canvas');
  private rideBg = document.createElement('canvas');
  private world = document.createElement('canvas');
  private stars: { x: number; y: number; p: ParkPort }[] = [];
  private built: { x: number; y: number; c: HTMLCanvasElement }[] = [];
  private view: HTMLCanvasElement;
  private ports: ParkPort[];
  private objects: HTMLCanvasElement[];
  constructor(view: HTMLCanvasElement, ports: ParkPort[], objects: HTMLCanvasElement[]) {
    this.view = view;
    this.ports = ports;
    this.objects = objects;
  }
  resize(w: number, h: number) {
    if (this.bg.width === w && this.bg.height === h && this.view.width === w && this.view.height === h) return;
    for (const c of [this.view, this.scene, this.bg, this.rideBg, this.world]) {
      c.width = w;
      c.height = h;
    }
    backdrop(new Dots(this.bg), w, h);
    this.map(w, h);
  }
  private map(w: number, h: number) {
    const d = new Dots(this.rideBg);
    d.box(0, 0, w, h, '#080d2c');
    for (let i = 0; i < 70; i++) {
      const X = noise(i + 10) * w,
        Y = h * (0.47 + 0.17 * S((X / w) * 4) + 0.21 * noise(i));
      d.g.globalAlpha = 0.12;
      d.oval(X, Y, 30 + noise(i) * 42, 13 + noise(i + 1) * 25, ['#224f9c', '#8d49a6', '#433895'][i % 3]);
      d.g.globalAlpha = 1;
    }
    for (let i = 0; i < 320; i++) d.box(noise(i) * w, noise(i + 91) * h, 1, 1, i % 3 ? steel : ice);
    // The same x/z coordinates as the child's 3D chart, projected from above.
    const a = new Dots(this.world);
    const pts = this.ports.map((p) => ({
      p,
      x: w * (0.5 + p.pos[0] / 715),
      y: h * (0.415 + p.pos[2] / 880 + p.pos[1] / 2600),
    }));
    for (const { x, y, p } of pts) {
      if (!p.meanings.length) continue;
      a.box(x, y, 2, 2, p.meanings[0].color);
    }
    this.stars = [];
    for (const pt of pts.filter((q) => q.p.meanings.length).sort((a, b) => Number(b.p.seen) - Number(a.p.seen))) {
      if (this.stars.length >= Math.min(10, F(w / 48))) break;
      if (pt.y < h * 0.16 || pt.y > h * 0.68 || pt.x < 34 || pt.x > w - 34) continue;
      if (this.stars.every((v) => Math.hypot(pt.x - v.x, pt.y - v.y) > Math.min(68, w / 5.8))) this.stars.push(pt);
    }
    for (const [i, v] of this.stars.entries()) {
      const near = this.stars.slice(0, i).sort((a, b) => Math.hypot(v.x - a.x, v.y - a.y) - Math.hypot(v.x - b.x, v.y - b.y))[0];
      if (near) a.line(v.x, v.y, near.x, near.y, '#899dff75');
    }
    for (const { x, y, p } of this.stars) {
      const c = p.meanings[0].color;
      a.glow(x, y, 25, c);
      a.oval(x, y, 14, 14, ink);
      a.oval(x, y, 12, 12, c);
      a.oval(x - 2, y - 3, 10, 9, '#1a3860');
      a.oval(x - 2, y - 6, 7, 3, '#3c6390');
      a.box(x - 5, y - 10, 5, 1, ice);
      a.ring(x, y, 13, ice);
      a.g.fillStyle = white;
      a.g.font = 'bold 15px Galmuri11,sans-serif';
      a.g.textAlign = 'center';
      a.g.textBaseline = 'middle';
      a.g.fillText(p.char, R(x), R(y + 1));
    }
    this.built = this.objects
      .slice(0, 4)
      .map((c, i) => ({ x: ((i + 0.5) * w) / Math.min(4, this.objects.length), y: h * 0.765, c }));
  }
  draw(t: number, on: number, ride: number, car: number, charge: number) {
    const w = this.view.width,
      h = this.view.height,
      g = this.view.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    // Inside the gondola the opaque cabin view replaces the entire park.
    if (ride >= 0) return this.cabinView(g, w, h, t, ride);
    const d = new Dots(this.scene);
    const y = R(h * 0.713),
      r = R(Math.min(w * 0.218, h * 0.28)),
      x = R(w * 0.718);
    d.g.drawImage(this.bg, 0, 0);
    festival(d, w, h, on);
    const plantX = R(w * 0.082);
    plant(d, plantX, y, t, on);
    const left = plantX + 51,
      right = R(w * 0.48),
      center = R((left + right) / 2);
    for (const [xx, yy] of [
      [left, y - 76],
      [center, y - 100],
      [right, y - 83],
    ])
      tower(d, xx, yy);
    // The bright front follows the conductor continuously from the generator.
    beam(d, left, y - 36, left, y - 76, (on - 2.7) / 0.42);
    beam(d, left, y - 76, center, y - 100, (on - 3.12) / 0.69);
    beam(d, center, y - 100, right, y - 83, (on - 3.81) / 0.68);
    beam(d, right, y - 83, right, y - 12, (on - 4.49) / 0.47);
    for (const [X, Y, start] of [
      [left, y - 76, 3.12],
      [center, y - 100, 3.81],
      [right, y - 83, 4.49],
    ]) {
      const age = on - start;
      d.lamp(X, Y, age >= 0, mint, 2);
      if (age >= 0 && age < 0.4) {
        d.star(X, Y, white, 7 - 12 * age);
        d.ring(X, Y, 4 + age * 29, ice);
      }
    }
    castle(d, R(w * 0.39), y, t, on);
    wheel(d, x, y - r - 20, r, t, on);
    // The motor sits on the right support. The ring lights before the gears turn.
    const motorX = x + R(r * 0.51);
    d.panel(motorX - 8, y - 17, 19, 18, teal, ice);
    d.rotor(motorX, y - 8, 7, -wheelAngle(on) * 8, 6);
    d.lamp(motorX + 8, y - 16, on >= wheelStart, mint, 2);
    if (on >= wheelStart && on < litAt) {
      const f = (on - wheelStart) / 0.78;
      if (f < 1) d.star(motorX + 8, y - 16, white, 7 * (1 - f));
    }
    d.panel(x - 14, y - 2, 29, 6, steel, ice);
    for (let i = 0; i < 5; i++) d.box(x - 11 + i * 5, y - 1, 3, 2, on >= litAt ? mint : gold);
    d.panel(0, y + 2, w, 11, blue, steel);
    for (let i = 0; i < w; i += 11) d.box(i, y + 3, 2, 5, ink);
    tent(d, R(w * 0.52), y + 7, 20, on > 5.96, red, t);
    tent(d, w - 22, y + 10, 24, on > 6.25, violet, t);
    for (let k = 0; k < 7; k++) {
      const xx = R(w * (0.08 + k * 0.14)),
        yy = y + 21;
      d.box(xx - 1, yy - 20, 3, 20, ink);
      d.box(xx, yy - 18, 1, 17, steel);
      const since = on - streetLightAt(k);
      d.panel(xx - 4, yy - 26, 9, 3, blue, ice);
      d.lamp(xx, yy - 21, since >= 0, sun, 3);
      if (since >= 0) {
        if (since < 0.32) d.star(xx, yy - 21, white, 9 - since * 18);
        d.glow(xx, yy - 17, 12, sun);
        for (let row = 0; row < 5; row++) {
          const v = S(t * 2 + row + k) * 2;
          d.box(xx - 7 + row + v, yy + 4 + row * 2, 14 - 2 * row, 1, row % 2 ? '#f4a05777' : '#ffea8c99');
        }
      }
    }
    beam(d, -5, y + 7, w * 0.5, y + 8, (on - 5.2) / 0.65, true);
    beam(d, w * 0.5, y + 8, w, y + 7, (on - 5.85) / 0.65, true);
    const bottom = h - 7;
    d.box(0, bottom - 22, w, 27, '#263260');
    d.box(0, bottom - 24, w, 3, steel);
    d.box(0, bottom - 2, w, 2, steel);
    for (let j = 0; j < w; j += 22) d.box(j, bottom - 11, 11, 2, sun);
    if (car >= 0) {
      d.panel(9, bottom - 42, 16, 32, teal);
      d.panel(11, bottom - 39, 12, 13, ink);
      for (let j = 0; j < 4; j++) d.box(13, bottom - 31 - j * 2, 8, 1, j < charge * 4 ? mint : steel);
      const xx = 52 + (w - 100) * car;
      if (car === 0) beam(d, 20, bottom - 27, 36, bottom - 23, charge);
      d.car(xx, bottom - 9, xx / 5, charge > 0);
      d.box(w - 16, bottom - 21, 3, 18, white);
    } else {
      for (let j = 0; j < 4; j++) {
        const xx = (w * (j + 0.15)) / 4;
        for (let k = 0; k < 6; k++) d.oval(xx + 4 * k, bottom - 3 + 2 * S(k), 6, 4, k % 2 ? deep : blue);
        for (let k = 0; k < 3; k++) d.lamp(xx + k * 8, bottom - 6, on > 6 + j * 0.12, tones[(j + k) % 6], 1);
      }
    }
    if (on > 5.25 && car < 0 && bottom - y > 56) {
      // Ripples below each newly lit district reflect the same colour.
      for (let j = 0; j < 32; j++) {
        const u = j / 32;
        if (on < 5.25 + u * 2.07) break;
        const x0 = u * w + 4;
        for (let n = 0; n < 4; n++) {
          const yy = y + 34 + n * 3;
          if (yy >= bottom - 25) break;
          d.box(x0 + S(t * 2 + j + n) * 3, yy, 3 + 9 * noise(j * n + 1), 1, tones[j % 6] + ['a8', '7a', '56', '35'][n]);
        }
      }
    }
    g.drawImage(this.scene, 0, 0);
  }

  private cabinView(g: CanvasRenderingContext2D, w: number, h: number, t: number, ride: number) {
    const q = rideAt(ride),
      a = q.altitude,
      side = q.side;
    g.drawImage(this.rideBg, 0, 0);
    // Viewed from the cabin, the park falls away in three depth layers.
    const city = new Dots(this.view),
      horizon = R(h * (0.34 + a * 0.47)),
      slide = R(side * w * 0.08);
    for (let j = 0; j < 3; j++) {
      const b = R(horizon + j * h * (0.17 - 0.116 * a));
      city.box(0, b, w, h - b, ['#342c69', '#242956', '#161e49'][j]);
      for (let k = -16; k < w / 10 + 17; k++) {
        const x = 10 * k - R(slide * (0.25 + j * 0.37)),
          dy = R((11 + noise(k + j * 31) * 34) * (1 - a * 0.67));
        city.panel(x, b - dy, 10, dy + 3, j % 2 ? blue : deep, steel);
        for (let p = 3; p < dy - 1; p += 4)
          for (let q = 0; q < 2; q++) if (noise(k * p + q) > 0.28) city.box(x + 2 + 4 * q, b - dy + p, 2, 1, q ? gold : mint);
      }
    }
    const floor = R(h * (0.73 + a * 0.55));
    for (let j = -1; j < 5; j++) tent(city, R((j * w) / 4 + 28 - slide * 1.2), floor, 32, true, j % 2 ? red : violet, t);
    castle(city, R(w * 0.5 - slide), floor, t, 10);
    for (let j = -1; j < 5; j++) beam(city, (j * w) / 4 - slide, floor + 24, ((j + 1) * w) / 4 - slide, floor + 24, 1, true);
    const m = new Dots(this.view),
      ox = R(side * w * 0.035),
      oy = R(-h * (1 - a) * 0.8);
    g.drawImage(this.world, ox, oy);
    for (const [i, v] of this.built.entries()) {
      const xx = R(v.x + ox),
        yy = R(v.y + oy + S(t + i) * 3);
      m.oval(xx, yy, 24, 6, deep);
      m.oval(xx, yy - 2, 21, 4, teal);
      g.drawImage(v.c, xx - 24, yy - 34, 48, 36);
    }
    for (let j = 0; j < 13; j++) m.star(noise(j * 11) * w, h * noise(j + 18), j % 2 ? ice : sun, 1 + R(Math.abs(S(t + j))));
    // First-person gondola. The window stays upright through the whole orbit.
    for (const k of [0, 1]) {
      const xx = k ? w - 10 : 0;
      m.panel(xx, 0, 10, h, wine, pink);
      m.box(xx + 4, 0, 3, h, red);
      for (let i = 0; i < 4; i++) m.oval(xx + 5, 18 + (h * i) / 4, 2, 2, sun);
      const tx = k ? w - 1 : 0;
      m.line(tx, 43, k ? w - 42 : 41, 0, wine, 6);
      m.box(k ? w - 18 : 10, h - 59, 8, 56, blue);
    }
    m.panel(0, 0, w, 10, red, sun);
    m.panel(0, h - 23, w, 23, wine, red);
    m.panel(4, h - 28, w - 8, 7, blue, ice);
    for (let j = 0; j < w; j += 15) m.box(j, h - 16, 9, 3, gold);
    // sliding doors only at stops
    const close = 0.19 * (1 - Math.min(ease(ride / 1.15), ease((27 - ride) / 1.15)));
    if (close > 0.01) {
      const f = R(close * w * 0.5);
      for (const a of [0, w - f]) {
        m.panel(a, 0, f, h, blue);
        m.box(a + 3, 15, Math.max(1, f - 6), h - 30, deep);
      }
    }
  }
}

export function demonstrate(c: HTMLCanvasElement, key: string, f: number) {
  const d = new Dots(c),
    u = ease(f),
    ang = 2 * tau * u;
  d.g.clearRect(0, 0, c.width, c.height);
  const motor = (x: number, y: number) => {
    d.panel(x - 20, y - 17, 40, 34, blue);
    d.panel(x - 16, y - 12, 33, 24, teal);
    for (let j = 0; j < 6; j++) d.box(x - 12 + j * 4, y - 10, 2, 19, blue);
    d.box(x + 17, y - 3, 23, 6, ice);
    d.rotor(x + 39, y, 14, ang, 5);
  };
  const battery = (x: number, y: number, v: number) => {
    d.panel(x, y, 54, 30, deep, ice);
    d.panel(x + 54, y + 7, 5, 16, steel);
    for (let i = 0; i < 5; i++) d.box(x + 4 + i * 9, y + 4, 7, 21, i < 5 * v ? mint : blue);
  };
  switch (key.split('/')[0]) {
    case '저수지':
    case '수위':
    case '방류': {
      const release = key.startsWith('방류');
      const high = release ? 3.8 - 3.4 * u : 0.25 + 3.6 * u,
        top = 84 - R(13 * high);
      for (let j = 0; j < 8; j++) d.tri(20 + j * 10, 12 + R(8 * S(j * 2.2)), 13, 36, j % 2 ? '#469c78' : '#295e62');
      d.panel(10, 27, 97, 60, '#874e4c');
      water(d, 11, top, 96, 85 - top, f);
      d.panel(103, 20, 16, 73, steel);
      d.panel(98, 18, 26, 6, gold);
      d.panel(109, 58 - (release ? u * 18 : 0), 7, 25, red);
      d.panel(33, 20, 9, 66, white);
      for (let i = 0; i < 5; i++) d.box(33, 83 - 13 * i, 7, 2, red);
      d.oval(48, top - 3, 6, 3, red);
      d.box(43, top - 4, 11, 2, sun);
      if (release) {
        d.line(118, 82, 188, 93, deep, 8);
        d.line(118, 82, 118 + 70 * u, 82 + 11 * u, teal, 6);
        d.line(118, 82, 118 + 70 * u, 82 + 11 * u, ice);
        for (let i = 0; i < 5; i++) d.box(119 + ((i / 5 + f * 2) % 1) * 64 * u, 85 + ((i / 5 + f * 2) % 1) * 10 * u, 3, 1, white);
      } else
        for (let i = 0; i < 13; i++)
          d.line(14 + 7 * i, 5 + ((i * 11 + f * 80) % 22), 13 + 7 * i, 10 + ((i * 11 + f * 80) % 22), ice);
      break;
    }
    case '부력':
      water(d, 0, 48, 196, 57, f);
      d.oval(98, 79 - 31 * u, 45, 11, red);
      d.oval(98, 79 - 31 * u, 27, 5, deep);
      for (const x of [66, 122]) d.box(x, 69 - 31 * u, 9, 21, white);
      d.line(98, 86, 98, 80 - 19 * u, mint, 2);
      d.tri(99, 74 - 19 * u, 5, 7, mint);
      break;
    case '수문':
    case '발전기':
    case '송전':
      plant(d, 56, 90, ang * 0.6, key.startsWith('수문') ? u : key.startsWith('발전기') ? 2.8 * u : 2.8 + 3 * u);
      d.panel(159, 39, 9, 51, blue);
      beam(d, 110, 75, 163, 39, key.startsWith('송전') ? u - 0.01 : -1);
      d.lamp(164, 35, key.startsWith('송전') && u > 0.94, gold, 9);
      break;
    case '회전':
    case '관람차':
      wheel(d, 98, 43, 34, u, wheelStart + (litAt - wheelStart) * u);
      d.oval(98 + 34 * S(u * PI), 43 + 34 * C(u * PI), 4, 4, red);
      d.star(98 + 34 * S(u * PI), 43 + 34 * C(u * PI), white, 3);
      if (key.startsWith('회전')) {
        d.box(52, 5, 94, 96, '#0d234a');
        d.rotor(98, 49, 39, PI * 2 * u, 7);
        d.lamp(98 + 35 * C(tau * u), 49 + 35 * S(tau * u), true, gold, 3);
      }
      break;
    case '충전':
    case '전동기':
    case '축전지': {
      const charging = key.startsWith('충전'),
        light = key.startsWith('축');
      if (charging) {
        d.panel(18, 27, 33, 57, teal);
        d.panel(22, 32, 24, 19, ink);
        d.star(34, 41, gold, 7);
        battery(112, 46, u);
      } else {
        battery(10, 44, 1 - u * 0.38);
        if (light) {
          d.panel(138, 58, 12, 22, steel);
          d.lamp(144, 46, u > 0.36, sun, 14);
        } else motor(133, 53);
      }
      for (let j = 0; j < 2; j++) {
        const x = charging ? 51 : 65,
          Y = 54 + j * 10;
        d.line(x, Y, x + 21, Y + (j ? 8 : -9), j ? blue : red, 3);
        d.line(x + 21, Y + (j ? 8 : -9), x + 21 + R((light ? 56 : 28) * clamp(u * 3)), Y, j ? blue : red, 3);
      }
      break;
    }
    case '차축':
    case '차륜': {
      const shaft = key.startsWith('차축');
      if (shaft) {
        motor(47, 53);
        d.panel(96, 49, 42, 7, steel);
        d.rotor(162 - u * 24, 52, 21, ang, 7);
      } else {
        const x = 42 + R(104 * u);
        d.car(x, 65, u * 4 * PI);
        d.box(0, 68, 196, 2, ice);
        d.lamp(x + 14 + 5 * C(u * 4 * PI), 61 + 5 * S(u * 4 * PI), true, gold, 2);
      }
      break;
    }
    case '차체':
      d.car(98, 66, 0);
      d.box(63, 39, 62, 20, deep);
      d.panel(76, 21 + 23 * u, 40, 14, teal);
      d.panel(84, 11 + 23 * u, 23, 13, ice);
      d.box(96, 12 + 23 * u, 2, 11, blue);
      break;
    case '조향': {
      d.box(52, 27, 144, 36, blue);
      d.box(52, 27, 36, 79, blue);
      const a = (u * PI) / 2,
        x = 70 + 45 * (1 - C(a)),
        y = 90 - 45 * S(a);
      d.line(115, 45, 196, 45, sun);
      for (let j = 0; j < 5; j++) {
        const X = x + j * 5 * S(a),
          Y = y - j * 5 * C(a);
        d.line(X - 8 * C(a), Y - 8 * S(a), X + 8 * C(a), Y + 8 * S(a), j === 3 ? ice : red, 6);
      }
      break;
    }
    default: {
      const brake = key.startsWith('제동'),
        x = 32 + 100 * (brake ? 1 - (1 - f) ** 2 : u);
      d.box(0, 67, 196, 18, blue);
      d.box(164, 55, 4, 30, white);
      for (let i = 0; i < 11; i++) d.box(i * 18, 76, 10, 2, gold);
      d.car(x, 64, x * 0.2);
      if (brake && u > 0) d.lamp(x - 20, 53, true, pink, 3);
      if (!brake) {
        d.line(x - 4, 40, x - 4, 25, gold, 2);
        for (const k of [-1, 1]) d.ring(x - 4 + k * 8 * C(ang), 24, 5, sun, 2);
      }
    }
  }
}

/** Cross-section of the basin. The marked scale and the floating buoy share the same waterline. */
export function drawReservoir(c: HTMLCanvasElement, t: number, f: ReturnType<typeof import('./reservoir').waterFrame>) {
  const d = new Dots(c),
    w = c.width,
    h = c.height;
  const x0 = F((w - 288) / 2),
    y0 = F((h - 191) * 0.57);
  const { rain, flow, level, plant: power, plots, spill } = f;
  const pine = (x: number, y: number, k: number) => {
    d.box(x - 1, y - k, 3, k, '#593a53');
    for (let i = 0; i < 3; i++) {
      const Y = y - R(k * (1.1 + i * 0.36)),
        r = R(k * 0.72 - i);
      d.tri(x, Y, r, k, '#11455c');
      d.tri(x - 1, Y, r - 1, k - 2, i === 2 ? '#57b969' : '#1e8561');
      d.line(x, Y, x - r + 1, Y + k - 3, '#99dd73');
    }
  };
  d.g.save();
  d.g.translate(x0, y0);
  const left = -x0,
    top = -y0;
  d.box(left, top, w, h, '#95644c');
  // High valley and distant ridges.
  for (let i = 0; i < 12; i++)
    d.box(
      left,
      top + F((i * (104 + y0)) / 12),
      w,
      Math.ceil((104 + y0) / 12),
      [
        '#3260b1',
        '#3972c1',
        '#458bd8',
        '#529ee2',
        '#62b6ed',
        '#7ecaf1',
        '#9bdef5',
        '#b4f1ec',
        '#ffefba',
        '#ffce87',
        '#ffaa78',
        '#ed9777',
      ][i],
    );
  const sunX = 231,
    sunY = 38 + R(top * 0.46);
  d.oval(sunX, sunY, 16, 16, '#ffcb75');
  d.oval(sunX, sunY, 13, 13, '#fff4b9');
  for (let row = 0; row < 3; row++)
    for (let x = left; x < left + w; x += 2) {
      const y = F(60 + 18 * row + 14 * S(x * 0.037 + row * 2) + 4 * S(x * 0.11) + 3 * noise(x));
      d.box(x, y, 2, 133 - y, ['#826cb5', '#40689a', '#247477'][row]);
      d.box(x, y, 2, 2 + (x % 4 === 0 ? 1 : 0), ['#ffd6b5', '#97c4ca', '#61b782'][row]);
    }
  for (let i = 0; i < 6; i++) {
    const x = left + ((i * 93 + t * 1.7) % (w + 65)) - 32,
      y = top + (82 - top) * (0.22 + 0.46 * noise(33 + i));
    d.oval(x, y, 20, 3, '#fff3ce');
    d.oval(x + 6, y - 3, 9, 5, '#fff3ce');
    d.oval(x - 4, y - 1, 8, 3, white);
  }
  for (let x = left; x < w + left; x += 5) {
    const y = x < 145 ? 69 + R(6 * S(x * 0.1)) : 116 + R(8 * S(x * 0.057));
    d.box(x, y, 5, 171 - y, '#186969');
    if (x < 141 || x > 244) pine(x, y + 3, R(6 + noise(x) * 8));
  }
  // Far bank, farm buildings and delivery channel.
  d.box(left, 127, w, 140 + y0, '#533551');
  d.box(left, 127, w, 34, '#ba744e');
  d.box(left, 126, w, 4, '#8cbf50');
  d.box(left, 130, w, 3, '#40685b');
  d.box(left, 161, w, 3, '#dd9560');
  for (let i = 0; i < 90; i++)
    d.box(left + noise(i + 2) * w, 165 + noise(i + 10) * (h - y0 - 168), 2 + noise(i + 19) * 6, 2, i % 2 ? '#744451' : '#3e324f');
  for (const x of [210, 237]) {
    d.panel(x, 111, 21, 16, '#fcb36a', white);
    d.box(x + 4, 117, 6, 10, wine);
    d.panel(x + 13, 115, 5, 5, ice);
    d.box(x + 14, 116, 2, 4, blue);
    d.box(x + 15, 101, 4, 9, coal);
    for (let i = 0; i < 10; i++) d.box(x + 7 - i, 101 + i, 8 + 2 * i, 1, i < 6 ? red : wine);
    d.box(x - 3, 110, 28, 2, ink);
  }
  // Exposed basin. Four equal steps are a model scale, not metres.
  d.box(left, 75, 145 - left, 51, '#98605d');
  d.box(left, 92, 145 - left, 34, '#714557');
  d.box(left, 111, 145 - left, 15, '#523359');
  d.box(left, 72, 145 - left, 3, '#9fcd49');
  for (let i = 0; i < 50; i++) d.box(noise(i) * 136, 77 + noise(i + 91) * 46, 3, 1, '#d38c62');
  const line = 126 - R(12 * level);
  if (line < 126) {
    water(d, 14, line, 127, 126 - line, t * 0.39);
    if (line < 114) {
      d.box(20, line + 6, 118, 119 - line, '#198cb8');
      for (let i = 0; i < 18; i++)
        d.box(23 + ((noise(i) * 104 + t * 2) % 104), line + 6 + noise(i + 20) * (119 - line), 3 + noise(i) * 6, 1, '#3bd2de');
    }
    d.box(16, line, 124, 1, white);
  }
  for (let y = 60; y < 127; y++) {
    const shore = R(7 + (y - 60) * 0.54 + S(y) * 1.5);
    d.box(left, y, shore - left, 1, '#94583e');
    d.box(shore - 4, y, 4, 1, '#e9ab67');
  }
  for (let i = 1; i < 5; i++) pine(i * 5, 70 + i * 4, 14 - i);
  // Gauge with a bright bobber.
  d.panel(49, 68, 7, 59, white, white);
  for (let j = 0; j <= 4; j++) {
    d.box(49, 125 - 12 * j, 6, 2, red);
    d.box(49, 119 - 12 * j, 3, 1, blue);
  }
  d.oval(65, line - 2, 5, 3, red);
  d.box(61, line - 3, 9, 2, white);
  d.box(65, line - 10, 1, 7, ink);
  d.box(66, line - 10, 7, 4, gold);
  // Sluice, hoist and two outlets.
  d.panel(136, 67, 16, 68, steel, ice);
  d.panel(140, 76, 8, 46, deep);
  d.panel(134, 64, 20, 5, '#e5844b', sun);
  d.panel(139, 55, 10, 8, blue);
  d.ring(144, 59, 4, sun);
  d.line(144, 68, 144, 108 - 11 * (power + flow), ice, 2);
  d.panel(139, 109 - 11 * (power + flow), 10, 15, '#d95745', gold);
  d.box(146, 121, 11, 7, ink);
  for (let j = 0; j < 3; j++) {
    const x = 166 + 39 * j;
    d.panel(x, 140, 36, 16, '#845b42', '#d59959');
    const wet = clamp(plots - j);
    if (wet > 0) d.box(x, 141, 36 * wet, 14, '#45b6c0');
    for (let k = 0; k < 6; k++) {
      const X = x + 4 + (k % 3) * 12,
        Y = 146 + F(k / 3) * 7;
      const green = wet > (k % 3) / 3;
      d.line(X, Y, X - 3, Y - (green ? 5 : 2), green ? '#225b43' : '#cc8d3c', 2);
      d.line(X, Y, X + 3, Y - (green ? 6 : 2), green ? '#b1f24d' : '#ffcc63');
      if (green) d.line(X, Y, X, Y - 6, '#66ce40');
    }
  }
  d.box(151, 133, 137 + x0, 5, deep);
  d.line(151, 122, 163, 133, deep, 5);
  d.line(149, 124, 174, 166, deep, 7);
  const pour = (x: number, y: number, X: number, Y: number, r: number, z: number) => {
    if (z <= 0) return;
    const thickness = Math.max(1, R(z * r));
    d.line(x, y, X, Y, '#209edf', thickness);
    d.line(x, y, X, Y, ice);
    for (let j = 0; j < 6; j++) {
      const p = (j / 6 + t * 1.6) % 1;
      d.box(x + (X - x) * p, y + (Y - y) * p + 1, 2, 2, white);
    }
  };
  pour(152, 123, 163, 133, 4, flow);
  pour(163, 133, 181 + 39 * F(Math.max(0, plots - 0.01)), 133, 4, flow);
  if (flow > 0) d.box(181 + 39 * F(Math.max(0, plots - 0.01)), 136, 4, 8, ice);
  pour(150, 124, 175, 167, 6, power);
  if (spill > 0) {
    pour(134, 78, 156, 78, 4, spill);
    pour(156, 78, 170, 133, 4, spill);
    pour(170, 133, w + left, 133, 4, spill);
  }
  // Turbine house at the foot of the dam.
  d.panel(181, 159, 41, 22, blue);
  d.box(178, 157, 47, 4, '#b85063');
  d.rotor(185, 171, 12, power > 0 ? t * 4 : 0);
  for (let i = 0; i < 3; i++) d.panel(200 + i * 7, 165, 4, 9, power > 0.12 ? sun : deep);
  d.box(166, 183, 130 + x0, 5, '#214483');
  pour(173, 183, 291 + x0, 183, 4, power);
  if (power > 0.1) d.glow(209, 168, 17, '#ffc858');
  const cy = R(28 + top * 0.53);
  for (let i = 0; i < 5; i++) {
    const x = 43 + i * 16;
    d.oval(x, cy - 6 * S(i * 0.8), 18, 11, rain ? '#6174a2' : '#e6faff');
    d.oval(x - 1, cy - 6 * S(i * 0.8) - 4, 15, 7, rain ? '#9bbce0' : white);
  }
  if (rain > 0)
    for (let i = 0; i < 47; i++) {
      const x = 33 + noise(i + 1) * 87,
        y = cy + 8 + ((noise(i + 22) + t * 1.38) % 1) * (line - cy - 10);
      d.line(x, y, x - 1, y + 3 * rain, ice);
      if (y > line - 6) d.box(x - 2, line - 1, 5, 1, white);
    }
  d.g.restore();
}
