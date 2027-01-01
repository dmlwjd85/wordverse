import type { Backdrop, Place } from './course';
import { Dots, wheel } from './fairArt';
import { zoneOf } from './zones';
import { scenery } from './railWords';
import { paint } from './pixelModel';
const { round: R, sin: S, cos: C, floor: F, min, max } = Math;
const fract = (x: number) => x - F(x);
const wave = (i: number) => fract(S(i * 613 + 17) * 45281);
const color = {
  sea: ['#041336', '#093770', '#107e9e', '#68ffe6', '#1d577b', '#073657', '#91fff8'],
  river: ['#211249', '#663877', '#db6979', '#ffcc85', '#bc5777', '#4b285d', '#ffedbd'],
  star: ['#050622', '#170f4c', '#46248a', '#bf74d9', '#302778', '#110e41', '#75eafd'],
  grass: ['#16296b', '#4669aa', '#74d4da', '#ffec96', '#429973', '#12545c', '#fff09b'],
  jungle: ['#061936', '#0d505b', '#1b8481', '#91e79a', '#21694f', '#0a313d', '#b6ff85'],
  snow: ['#0d1645', '#274984', '#3d96c9', '#bdf8fd', '#7eaced', '#244188', '#aafffc'],
  tale: ['#2b1249', '#673495', '#c563ad', '#ffb6ab', '#783fa0', '#2b2360', '#ffbdf6'],
  sand: ['#260f4f', '#813176', '#ef7249', '#ffd484', '#b34d47', '#522351', '#fbe374'],
  sky: ['#191d68', '#4e6fca', '#66cceb', '#ffeeba', '#d4eeff', '#555694', '#ffdfb8'],
  lava: ['#170f28', '#421034', '#a4293b', '#ff8628', '#911b33', '#290e26', '#ffcb4d'],
  cave: ['#150c36', '#3f145d', '#752c99', '#78b9e3', '#442b86', '#160e39', '#66fdea'],
  park: ['#090c28', '#17104c', '#532783', '#ff979d', '#6e428b', '#1a173f', '#ffe871'],
  city: ['#0e0c30', '#27285c', '#5947a2', '#fa83ae', '#372470', '#161337', '#62ebff'],
  storm: ['#090b30', '#22224b', '#504e8b', '#ffbcab', '#444677', '#211447', '#afc9ff'],
};
type Region = keyof typeof color;
type Sprite = (id: string, x: number, y: number, width: number) => void;
export type RunFrame = {
  distance: number;
  rear: HTMLCanvasElement;
  quiet: boolean;
  intro: number;
  approaching?: Place;
};
const sights: Partial<Record<Region, string[]>> = {
  river: ['r_light', 'r_palm', 'a_bridge', 'r_light', 'a_island'],
  sky: ['c_teal', 'c_pink', 'a_pinwheel', 'c_pink', 'c_teal'],
  lava: ['a_fire', 'a_rock', 'a_mount', 'r_crystal'],
  cave: ['a_mine', 'r_crystal', 'a_rock', 'r_crystal'],
  city: ['a_lamp', 'a_bulb', 'a_train', 'a_lamp'],
  park: ['a_firework', 'a_rocket', 'a_carousel', 'a_wheel'],
  storm: ['a_bolt', 'c_teal', 'a_umbrella', 'c_pink'],
};
// The car rides a continuous forward distance, independent of the per-word
// story clock. Depth is reciprocal. The horizon never rolls with a bend.
export class StarRun {
  private sky = document.createElement('canvas');
  private stamp = '';
  private model = document.createElement('canvas');
  private colors: string[] = [];
  private rim = document.createElement('canvas');
  constructor() {
    this.model.width = 96;
    this.model.height = 72;
    this.rim.width = this.rim.height = 200;
    const g = new Dots(this.rim);
    for (const [r, c, b] of [
      [94, '#952aff35', 6],
      [90, '#7338eb', 4],
      [89, '#d49fff', 1],
      [82, '#2f6ecb', 3],
      [81, '#7ffcf9', 1],
    ] as const)
      g.ring(99, 99, r, c, b);
    for (let j = 0; j < 48; j++) {
      const a = (j * Math.PI) / 24;
      g.line(99 + 83 * C(a), 99 + 83 * S(a), 99 + 90 * C(a), 99 + 90 * S(a), j % 3 ? '#e2cdff' : '#ffcc62', 2);
    }
  }
  private background(w: number, h: number, region: Region) {
    const stamp = region + '-' + w + 'x' + h;
    if (stamp === this.stamp) return;
    this.stamp = stamp;
    this.sky.width = w;
    this.sky.height = h;
    const d = new Dots(this.sky),
      p = color[region],
      m = min(w, h);
    this.colors = p;
    const band = region === 'sea' ? 0.64 : 0.51;
    for (let y = 0; y < 32; y++) {
      const u = (y / 32) * 3,
        n = F(u);
      const hex =
        'rgb(' +
        [1, 3, 5]
          .map((i) =>
            R(
              parseInt(p[n].slice(i, i + 2), 16) * (1 - fract(u)) +
                parseInt(p[n + 1].slice(i, i + 2), 16) * fract(u),
            ),
          )
          .join(' ') +
        ')';
      d.box(0, (h * band * y) / 32, w, (h * band) / 32 + 2, hex);
    }
    d.box(0, h * band, w, h, p[5]);
    for (let i = 0; i < 260; i++) {
      const x = wave(i + 23) * w,
        y = wave(i - 160) * h * 0.52;
      if (i % 24 === 0) d.star(x, y, p[6], 2);
      else d.box(x, y, 1, 1, i % 3 ? '#d6e3ff65' : '#fffcd4');
    }
    if (region === 'sea') {
      for (let i = 0; i < 12; i++)
        for (let k = 0; k < h * 0.58; k += 3)
          d.box(
            w * (i * 0.11 + 0.05) - k * 0.37,
            k,
            7 + (i % 3) * 6 + k * 0.06,
            3,
            k < 0.34 * h ? '#78e6fc17' : '#70faff09',
          );
      for (let i = 0; i < 180; i++) d.box(wave(i + 8) * w, wave(i) * 0.15 * h, 15 * wave(i + 55), 2, '#91fffa33');
    } else if (region !== 'cave' && region !== 'lava') {
      const x = w * 0.76,
        y = h * 0.26,
        r = m * (region === 'river' ? 0.126 : 0.076);
      for (let l = 5; l > 0; l--) d.oval(x, y, r * (1 + 0.32 * l), r * (1 + 0.32 * l), '#ffd37c0f');
      if (region === 'star') d.line(x - 2 * r, y + r * 0.6, x + 2 * r, y - 0.6 * r, '#a882d9', 3);
      d.oval(x, y, r, r, region === 'star' ? '#ffa394' : '#fff6c5');
      if (region === 'star') {
        for (let k = -3; k < 4; k++) d.box(x - r * 0.64, y + k * 4, r * 1.27, 2, '#ea688a66');
        d.line(x - 1.7 * r, y + r * 0.73, x + 2.1 * r, y - 0.43 * r, '#ffe5bc', 2);
      }
    }
    if (region === 'lava' || region === 'cave') {
      for (let x = 0; x < w; x += 3) {
        const depth =
          h * (0.075 + S(x * 0.034) * 0.025 + 0.055 * wave(F(x / 12)) + 0.11 * (1 - Math.abs((x % 18) - 9) / 9));
        d.box(x, 0, 4, depth, p[5]);
        d.box(x, depth, 4, 4, p[4]);
      }
    }
    if (region === 'star' || region === 'sky' || region === 'sea') return;
    for (let j = 0; j < 2; j++)
      for (let x = 0; x < w; x += 3) {
        const y =
          h * 0.485 +
          j * h * 0.044 -
          m * (0.07 + 0.03 * S(0.041 * x + j * 12) + 0.038 * S(x * 0.017 + j) + 0.018 * wave(x));
        d.box(x, y, 3, h * 0.56 - y, j ? p[5] : p[4]);
        if (region === 'snow') d.box(x, y, 3, 6 + wave(x) * 6, '#dcffff');
      }
    if (region === 'city' || region === 'park') {
      for (let i = 0; i < w / 12; i++) {
        const y = h * 0.47 - m * (0.035 + wave(i + 7) * 0.165);
        d.box(i * 12, y, 11, h * 0.5 - y, '#191742');
        for (let row = 0; row < 9 && y + row * 5 < h * 0.48; row++)
          for (let j = 0; j < 3; j++)
            if (wave(row * 3 + j + 221 * i) > 0.41)
              d.box(i * 12 + j * 3 + 1, y + row * 5 + 2, 2, 2, (i + j) % 3 ? '#fcbc7e' : '#83fcf7');
      }
    }
    if (region === 'lava') {
      for (let x = -100; x <= 100; x += 2) {
        const y = 0.265 * h + max(0, Math.abs(x) - 14) * m * 0.0024 + 3 * wave(x);
        d.box(w * 0.64 + (x * m) / 300, y, m / 150 + 1, h * 0.5 - y, '#3b102a');
        d.box(w * 0.64 + (x * m) / 300, y, m / 150 + 1, Math.abs(x) < 18 ? 9 : 3, '#ff6436');
      }
      for (let j = 0; j < 3; j++)
        for (let t = 0; t < 70; t++)
          d.box(
            w * 0.64 + (((j - 1) * t * 0.76 + S(t * 0.26 + 2 * j) * 3) * m) / 300,
            0.265 * h + t * h * 0.003,
            4,
            h * 0.004 + 1,
            t % 7 ? '#ff652b' : '#ffcc5a',
          );
    }
  }
  draw(d: Dots, w: number, h: number, place: Place, land: Backdrop, run: RunFrame, gate: number, sprite: Sprite) {
    const region = scenery(place, land),
      m = min(w, h),
      t = run.distance;
    this.background(w, h, region);
    d.g.drawImage(this.sky, 0, 0);
    const p = this.colors,
      light = p[6],
      dim = p[4],
      ink = '#0a0c2a';
    const curve = S(0.69 * t) * 0.18 + C(0.34 * t) * 0.055,
      base = h * (0.455 + 0.035 * S(0.85 * t));
    const bend = (k: number) => w * (0.5 + (1 - k) * (1 - k) * (curve + 0.054 * S(t * 0.91 + 5 * k)));
    const rail = (k: number) => base + h * (0.603 * k + 0.041 * S(t * 1.16 + k * 7) * (1 - k));
    const width = min(w * 0.433, h * 0.71);
    const hx = bend(0),
      hy = rail(0);
    if (region === 'sky' || region === 'river' || region === 'grass') {
      for (let i = 0; i < 5; i++)
        sprite(
          i % 2 ? 'c_pink' : 'c_teal',
          w * fract(i * 0.234 - t * 0.017),
          h * (0.21 + 0.11 * (i % 3)),
          m * 0.23,
        );
    }
    if (region === 'park') wheel(d, w * 0.24, base - h * 0.115, m * 0.135, t, 1);
    if (region === 'sea') {
      sprite('s_ray', w * (1.2 * fract(t * 0.053 + 0.17) - 0.1), h * 0.28 + S(t * 0.94) * 9, m * 0.29);
      for (let i = 0; i < 10; i++) {
        const x = fract(0.065 * t - 0.05 * i + 0.4) * w,
          y = h * (0.33 + 0.024 * S(i * 2 + 0.96 * t));
        d.oval(x, y, 5, 2, i % 2 ? '#ffbc60' : '#76e7ff');
        d.box(x - 7, y - 2, 3, 5, '#ffc88a');
        d.box(x + 2, y - 1, 1, 1, ink);
      }
    }
    // Flowing water, lava, points of light and ground run towards the viewer.
    for (let j = 0; j < 135; j++) {
      const z = fract(wave(j * 17 + 9) - 0.155 * t),
        k = 0.052 / (z + 0.044);
      const x = hx + (wave(j) * 2 - 1) * w * k * 2.9,
        y = hy + h * 0.66 * k;
      if (x < 0 || x > w) continue;
      if (region === 'river' || region === 'lava') {
        d.box(
          x,
          y,
          1 + m * 0.25 * k,
          1 + 2 * k,
          region === 'lava' ? (j % 3 ? '#df3428' : '#ff9c28') : j % 3 ? '#ec8f9c' : '#ffe0a7',
        );
      } else d.box(x, y, 1 + 7 * k, 1 + 2 * k, j % 4 ? dim : light);
    }
    if (region === 'star' || region === 'cave' || region === 'storm') {
      for (let j = 0; j < 104; j++) {
        const a = j * 2.4,
          k = fract(wave(j + 43) + t * 0.42) ** 2;
        const x = hx + w * 0.79 * C(a) * k,
          y = hy + h * 0.68 * S(a) * k;
        if (k > 0.05 && x > 0 && x < w)
          d.line(x, y, x + 13 * C(a) * k, y + 13 * S(a) * k, j % 3 ? '#cbd9ff' : light);
      }
    }
    const zone = zoneOf(land === 'river' ? 'grass' : land === 'park' ? 'star' : land);
    const things = sights[region];
    // Every object advances along the track at the same rate as each sleeper.
    for (let i = 17; i >= 0; i--) {
      const z = (i + 1 - fract(t * 2.9)) / 2.9,
        k = 1 / (1 + z * 2.2);
      const id = F(t * 2.9) + i,
        side = id % 2 ? 1 : -1;
      const x = bend(k) + side * k * width * (1.48 + wave(id) * 0.78);
      const y = rail(k) - k * m * (0.12 + wave(id + 12) * 0.39);
      if (x < -m || x > w + m) continue;
      if (id % 6 === 2 && place.model) {
        paint(this.model, place.model, fract(0.42 * t), true);
        d.g.drawImage(this.model, R(x - 0.41 * k * m), R(y - 0.31 * k * m), R(0.82 * k * m), R(0.62 * k * m));
      } else {
        const art =
          id % 6 === 2 && place.art
            ? place.art
            : things
              ? things[id % things.length]
              : zone.sights[id % zone.sights.length].art;
        sprite(art, x, y, m * k * (0.39 + 0.52 * wave(id + 2)));
      }
    }
    // Rasterized curved rails. Each scan line and each cross tie is pixel aligned.
    const stride = t * 8.0;
    for (let i = 0; i < 96; i++) {
      const k = 1 / (1 + (i + 1 - fract(stride)) * 0.158);
      const x = bend(k),
        y = rail(k),
        r = k * width;
      if (y > h) continue;
      d.box(x - 1.1 * r, y, r * 2.2, 1 + 12 * k, ink);
      d.box(x - 1.09 * r, y, r * 2.18, 1 + 5 * k, '#485790');
      d.box(x - 0.88 * r, y, 1.76 * r, 1 + 2 * k, i % 3 ? dim : light);
    }
    let last = R(hy);
    for (let i = 0; i <= R(h * 0.62); i += 2) {
      const k = i / (h * 0.61),
        x = bend(k),
        r = k * width,
        y = R(rail(k)),
        b = max(1, y - last);
      for (const side of [-1, 1]) {
        const q = x + side * r * 0.77;
        d.box(q - 16 * k, last, 2 + 32 * k, b, ink);
        d.box(q - 12 * k, last, 1 + 24 * k, b, dim);
        d.box(q - 5 * k, last, 1 + 12 * k, b, light);
        d.box(q - 4 * k, last, 1 + 4 * k, b, '#fff9df');
        d.box(x + side * r * 1.06 - 3 * k, last, 1 + 6 * k, b, light);
      }
      last = y;
      if (y > h) break;
    }
    // Lamps and light arches recede into the bend. A larger ring surrounds
    // the vanishing point before the word opens the actual portal.
    for (let j = 10; j >= 0; j--) {
      const k = 1 / (1 + (j + 1 - fract(t * 1.7)) * 1.25),
        x = bend(k),
        y = rail(k),
        r = width * k * 1.18;
      const n = F(t * 1.7) + j;
      if (n % 4 === 0) {
        d.g.globalAlpha = 0.46;
        d.g.drawImage(this.rim, R(x - r * 1.12), R(y - 1.83 * r), R(r * 2.24), R(2.24 * r));
        d.g.globalAlpha = 1;
      }
      for (const side of [-1, 1]) {
        const u = x + side * r * 0.94;
        d.box(u - 5 * k, y - 36 * k, 11 * k + 1, 39 * k, ink);
        d.box(u - 2 * k, y - 34 * k, 4 * k + 1, 34 * k, dim);
        d.box(u - 7 * k, y - 45 * k, 14 * k + 1, 14 * k + 1, light);
        d.box(u - 3 * k, y - 42 * k, 6 * k + 1, 6 * k + 1, '#fffef3');
      }
    }
    if (region === 'lava' || region === 'sea' || region === 'snow' || region === 'storm') {
      for (let i = 0; i < 64; i++) {
        const x = w * fract(wave(i) + 0.02 * S(0.75 * t + 0.4 * i)),
          y = h * fract(wave(i + 43) + t * (region === 'snow' ? 0.14 : region === 'storm' ? 0.54 : -0.115));
        if (region === 'sea') d.ring(x, y, 1 + (i % 3), '#71ebff9f');
        else if (region === 'storm') d.line(x, y, x - 2, y + 9, '#9bd8ff99');
        else d.box(x, y, 1 + (i % 3), 1 + (i % 3), region === 'snow' ? '#ffffff' : i % 2 ? '#ffc349' : '#ff6648');
      }
    }
    if (region === 'lava') {
      for (let j = 0; j < 23; j++) {
        const a = fract(t * 0.61 + wave(j));
        d.box(
          w * 0.64 + (j % 2 ? 1 : -1) * a * m * 0.23 * wave(j - 42),
          h * 0.26 - m * 0.11 * 4 * a * (1 - a),
          2,
          4,
          '#ffcb45',
        );
      }
    }
    const portal = 1 - Math.abs(gate),
      factor = portal * portal;
    const carSize = m * 0.295 * factor,
      carX = bend(0.41) * portal + hx * (1 - portal),
      carY = rail(0.41) * portal + hy * (1 - portal) - carSize * 0.35;
    if (carSize >= 2) {
      for (let j = 0; j < 6; j++) {
        const u = fract(t * 2.25 + 0.193 * j);
        d.box(
          carX + (j % 2 ? 1 : -1) * carSize * (0.185 + 0.08 * u),
          carY + carSize * (0.34 + 0.139 * u),
          1 + carSize * 0.027,
          2 + u * carSize * 0.07,
          j % 2 ? light : '#ffda85',
        );
      }
      d.g.drawImage(run.rear, R(carX - carSize / 2), R(carY - carSize / 2), R(carSize), R(carSize));
    }
    return [hx, hy];
  }
}
