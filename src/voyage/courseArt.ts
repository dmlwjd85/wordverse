import { StarRun, type RunFrame } from './starRun';
import { frames } from './atlas';
import { picture } from './shipArt';
import { pixels } from './pixels';
import { Dots, ParkPicture, wheel } from './fairArt';
import { DockArt } from './subseaArt';
import { paint } from './pixelModel';
import { zoneOf } from './zones';
import { worldFor } from './theme';
import type { Voyage } from './voyage';
import type { Backdrop, Place } from './course';

const { round: R, sin: S, cos: C, PI } = Math;
const mod = (v: number, n: number) => ((v % n) + n) % n;
const spark = ['#71f5ff', '#fffbe6', '#ffcf6b', '#ff9edc', '#a195ff'];
const step = (x: number) => {
  const a = Math.min(1, Math.max(0, x));
  return a * a * (3 - 2 * a);
};
const make = () => document.createElement('canvas');
const skies: Record<Backdrop, string[]> = {
  river: ['#170f40', '#553584', '#ad5889', '#ff9665', '#ffe884'],
  sea: ['#07224c', '#095b85', '#1fa7be', '#146093', '#0d3158'],
  star: ['#070829', '#121244', '#2e2172', '#6740a1', '#cc78b4'],
  grass: ['#141f62', '#2658a2', '#3e9ddd', '#7be0f5', '#ffeeb0'],
  tale: ['#2b1653', '#5839a0', '#915acf', '#ee91cd', '#ffdfa5'],
  snow: ['#0d1941', '#113675', '#146a97', '#5fd9c8', '#b8ecff'],
  jungle: ['#062240', '#194f63', '#228582', '#64c174', '#ffef96'],
  sand: ['#2f1549', '#602053', '#b03857', '#e76b44', '#ffde85'],
  park: ['#060727', '#1e1452', '#42277f', '#6231a2', '#ff8ac1'],
};
function size(c: HTMLCanvasElement, w: number, h: number) {
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
}

export class CourseArt {
  private racer?: StarRun;
  private stage: HTMLCanvasElement;
  private overlay: HTMLCanvasElement;
  private sprites = new Map<string, HTMLCanvasElement | null>();
  private object = make();
  private bg = make();
  private sky = '';
  private tunnel = make();
  private ship: HTMLCanvasElement;
  private park: ParkPicture;
  private rail: DockArt;
  private burst?: { x: number; y: number; t: number };
  constructor(root: HTMLElement, sea: Voyage, ship: HTMLCanvasElement, models: HTMLCanvasElement[]) {
    this.stage = make();
    this.overlay = make();
    root.append(this.stage, this.overlay);
    this.ship = ship;
    this.park = new ParkPicture(this.stage, sea.ports(), models);
    this.rail = new DockArt(this.stage);
    this.rail.prepare(sea.ship);
    size(this.object, 96, 72);
  }
  private sprite(d: Dots, id: string, x: number, y: number, width: number, height?: number) {
    const box = frames[id];
    if (!box) return;
    if (!this.sprites.has(id)) {
      this.sprites.set(id, null);
      void picture(box[4])
        .then((img) => this.sprites.set(id, pixels(img, box)))
        .catch(() => this.sprites.delete(id));
    }
    const c = this.sprites.get(id);
    if (c)
      d.g.drawImage(
        c,
        R(x - width / 2),
        R(y - (height ?? (width * box[3]) / box[2]) / 2),
        R(width),
        R(height ?? (width * box[3]) / box[2]),
      );
  }
  private skyLayer(w: number, h: number, land: Backdrop) {
    if (this.sky === land + w + 'x' + h) return;
    this.sky = land + w + 'x' + h;
    size(this.bg, w, h);
    const d = new Dots(this.bg),
      inks = skies[land];
    d.box(0, 0, w, h, inks[0]);
    for (let j = 1; j < 16; j++) {
      const y = R(h * (0.05 + 0.035 * j)),
        a = Math.floor(j / 4);
      const band =
        'rgb(' +
        [1, 3, 5]
          .map((i) =>
            R(
              (parseInt(inks[a].slice(i, i + 2), 16) * (4 - (j % 4)) +
                parseInt(inks[a + 1].slice(i, i + 2), 16) * (j % 4)) /
                4,
            ),
          )
          .join(' ') +
        ')';
      d.box(0, y, w, h - y, band);
      for (let i = 0; i < 14; i++) d.box(mod(j * 47 + i * 231, w), y - mod(317 * i, 9), 2 + i * 2, 1, band);
    }
    if (land !== 'sea') {
      const sun = land === 'river' || land === 'sand';
      const x = w * 0.74,
        y = h * (sun ? 0.39 : 0.275),
        r = Math.min(w, h) * (sun ? 0.107 : 0.065);
      for (let i = 5; i > 0; i--) d.oval(x, y, r * (1 + 0.26 * i), r * (1 + 0.26 * i), '#ffd87a12');
      d.oval(x, y, r, r, sun ? '#ffe694' : '#ffebbe');
      if (!sun) d.oval(x + r * 0.35, y - r * 0.32, r * 0.9, r * 0.9, inks[1]);
    }
    for (let i = 0; i < 190; i++) {
      const x = mod(7919 * i + S(i) * 75, w),
        y = h * (0.05 + mod(i * 17, 127) / 240);
      d.box(x, y, 1, 1, i % 3 ? '#f6fcff97' : '#ffefbb');
      if (i % 21 === 0) {
        d.box(x - 2, y, 5, 1, '#fff8da');
        d.box(x, y - 2, 1, 5, '#fff8da');
      }
    }
  }
  // Distant ridge, changing midground, then the close, faster-moving foreground.
  private landscape(d: Dots, w: number, h: number, t: number, p: Place, land: Backdrop) {
    const z = zoneOf(land === 'river' ? 'grass' : land === 'park' ? 'star' : land),
      m = Math.min(w, h),
      horizon = R(h * 0.605);
    this.skyLayer(w, h, land);
    d.g.drawImage(this.bg, 0, 0);
    const draw = (id: string, x: number, y: number, b: number) => this.sprite(d, id, x, y, b);
    if (land === 'sea' || land === 'snow') {
      for (let j = 0; j < 6; j++) {
        const x = R(w * mod(j * 0.21 + 0.025 * S(t * 0.45 + j), 1));
        if (land === 'sea') {
          for (let k = 0; k < 90; k++)
            d.box(x - k, 3 * k, 12 + (j % 3) * 7 + k * 0.3, 3, k < 50 ? '#a1fcff18' : '#a1fcff0a');
        } else
          for (let k = 0; k < 50; k++)
            d.box(x + 2 * k, h * 0.27 + 9 * S(k * 0.1 + j + t * 0.5), 2, h * 0.17 - k * 0.6, '#99fff12c');
      }
    } else
      for (let i = 0; i < 4; i++)
        draw(
          i % 2 ? 'c_pink' : 'c_teal',
          mod(i * w * 0.35 + 20 - t * 6, w + 120) - 60,
          h * (0.27 + i * 0.07),
          m * (0.2 + i * 0.043),
        );
    const band = R(m * 0.275),
      wide = 'w_' + z.name,
      b = frames[wide],
      span = Math.round((band * b[2]) / b[3]);
    d.box(0, horizon, w, h, skies[land][1]);
    for (let x = -mod(t * 13, span); x < w; x += span)
      this.sprite(d, wide, x + span * 0.5, horizon - band * 0.48, span + 1, band);
    if (land === 'river') {
      for (let j = 0; j < 30; j++)
        d.box(
          0,
          horizon + j * h * 0.014,
          w,
          h * 0.015 + 1,
          ['#ee827b', '#bf5876', '#993973', '#713467', '#422466'][Math.min(4, Math.floor(j / 4))],
        );
      for (let i = 0; i < 130; i++) {
        const y = mod(i * 43, h * 0.34),
          x = mod(i * 173 - t * (18 + y * 0.5), w + 37) - 19;
        d.box(
          x,
          horizon + y,
          5 + (i % 27),
          1 + (i % 2),
          Math.abs(x - w * 0.74) < w * 0.095 ? '#ffe690' : '#ffa0aa88',
        );
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const x = mod((i * (w + 150)) / 5 - t * 24, w + 150) - 75,
          y = h * (0.64 + (i % 2) * 0.052) + S(t + i) * 3;
        if (land === 'park') wheel(d, x, y - 20, 37, t, 1);
        else draw(z.sights[i].art, x, y, m * (0.18 + (i % 2) * 0.065));
      }
    }
    const bob = S(t * 1.7) * 4;
    const px = w * (0.57 + 0.055 * S(t * 0.65)),
      py = h * (p.char ? 0.436 : land === 'river' ? 0.571 : 0.46) + bob;
    if (p.char) {
      const world = worldFor(p.name.split(' ')[0], p.key);
      const diam = m * 0.34;
      draw(world.planet, px, py, diam);
      draw(p.art, px + diam * 0.32, py - diam * 0.33, diam * 0.43);
      const g = d.g;
      g.font = `bold ${R(m * 0.136)}px Galmuri11, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.strokeStyle = '#0b1036';
      g.lineWidth = R(m * 0.027);
      g.strokeText(p.char, R(px), R(py + 2));
      g.fillStyle = p.color;
      g.fillText(p.char, R(px), R(py + 2));
    } else if (p.model) {
      paint(this.object, p.model, mod(t * 0.36, 1), true);
      d.g.drawImage(this.object, R(px - m * 0.245), R(py - m * 0.18), R(m * 0.49), R(m * 0.368));
    } else draw(p.art, px, py, m * 0.37);
    if (land === 'sea') draw('s_ray', mod(t * 32, w + 130) - 65, h * 0.28 + S(t) * 9, m * 0.19);
    for (let j = 0; j < 4; j++) {
      const x = mod((j * (w + 180)) / 4 - t * 56, w + 180) - 90,
        y = h * 0.83 + S(j * 27) * 15;
      if (land === 'river') {
        d.oval(x, y, m * 0.08, 6, '#23485e');
        d.oval(x, y - 3, m * 0.06, 4, '#5ea674');
        draw('petal', x + 2, y - 9, 16);
      } else draw(z.sights[(j + 5) % z.sights.length].art, x, y, m * 0.31);
    }
    for (let i = 0; i < 19; i++)
      draw(
        z.bits[i % z.bits.length],
        mod(i * 123 - t * (20 + i), w + 25) - 12,
        mod(91 * i + z.fall * t * 12 + S(i + t) * 6, h),
        4 + (i % 7),
      );
  }
  hit(x: number, y: number, t: number) {
    this.burst = { x, y, t };
  }
  private finish(d: Dots, w: number, h: number, t: number, places: Place[], quiet: boolean) {
    this.skyLayer(w, h, 'star');
    d.g.drawImage(this.bg, 0, 0);
    const count = places.length,
      m = Math.min(w, h);
    const r = Math.min(m * 0.101, w / (count > 4 ? 10 : 8), h * 0.09);
    const path = places.map((p, i) => {
      const across = count > 4 ? Math.ceil(count / 2) : count;
      const length = i < across ? across : count - across;
      const j = i < across ? i : count - i - 1;
      const x = w * (0.5 + ((j + 0.5) / length - 0.5) * 0.88);
      const y = h * ((count > 4 ? (i < across ? 0.306 : 0.548) : 0.415) + 0.047 * S(i * 3.2 + 1));
      return { x, y, p };
    });
    for (const [i, { x, y }] of path.entries()) {
      if (!i) continue;
      const a = path[i - 1];
      d.line(a.x, a.y, x, y, '#877bd7', 3);
      d.line(a.x, a.y, x, y, '#ffe995');
      const u = mod(t * 0.62, 1);
      d.oval(a.x + u * (x - a.x), a.y + u * (y - a.y), 2, 2, '#fff');
    }
    for (const [i, { x, y, p }] of path.entries()) {
      d.oval(x, y, r + 4, r + 4, '#302467');
      d.oval(x, y, r + 1, r + 1, p.color);
      d.oval(x, y, r - 2, r - 2, '#101632');
      if (p.word) {
        const letters = p.word.parts;
        const g = d.g;
        g.font = 'bold ' + R((r * 1.7) / letters.length) + 'px Galmuri11,sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        letters.forEach((letter, j) => {
          g.fillStyle = letter.color;
          g.fillText(letter.char!, R(x + ((j - (letters.length - 1) / 2) * r * 1.68) / letters.length), R(y));
        });
      } else if (p.char) {
        const g = d.g;
        g.fillStyle = p.color;
        g.font = `bold ${R(r * 1.12)}px Galmuri11, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(p.char, R(x), R(y));
      } else if (p.model) {
        paint(this.object, p.model, 0.4, true);
        d.g.drawImage(this.object, R(x - r), R(y - r * 0.77), R(2 * r), R(r * 1.5));
      } else this.sprite(d, p.art, x, y, r * 1.55);
      const a = t + i * 1.9;
      d.oval(x + C(a) * (r + 3), y + S(a) * (r + 3), 2, 2, '#fff8bf');
    }
    if (!quiet)
      for (let i = 0; i < 3; i++) {
        const u = mod(t * 0.52 + i * 0.37, 1),
          x = w * (0.19 + i * 0.305),
          y = h * (0.2 + (i % 2) * 0.37);
        d.g.globalAlpha = 1 - u;
        for (let j = 0; j < 18; j++) {
          const a = (j * PI) / 9,
            l = m * 0.19 * (1 - (1 - u) ** 3);
          d.box(x + C(a) * l, y + S(a) * l + u * u * 31, 2, 3, spark[(i + j) % 5]);
        }
        d.g.globalAlpha = 1;
      }
  }
  draw(p: Place, land: Backdrop, time: number, gate: number, quiet: boolean, finish?: Place[], run?: RunFrame) {
    const { stage, overlay } = this,
      W = stage.clientWidth,
      H = stage.clientHeight;
    if (!W || !H) return;
    const scale = Math.max(0.65, Math.min(W / 354, H / 268)),
      w = R(W / scale),
      h = R(H / scale),
      m = Math.min(w, h);
    size(overlay, w, h);
    const rail = !finish && p.key === 'item:train' && land === 'sea',
      park = !finish && p.key === 'item:park' && land === 'park';
    const t = quiet ? 1.2 : time;
    let vanishing: number[] | undefined;
    if (run && !finish) {
      size(stage, w, h);
      const d = new Dots(stage);
      d.g.resetTransform();
      this.racer ??= new StarRun();
      vanishing = this.racer.draw(d, w, h, p, land, run, gate, (id, x, y, b) => this.sprite(d, id, x, y, b));
    } else if (rail) this.rail.draw('ride', t, 0, 4, t * 0.98, 99, quiet, false, true);
    else if (park) {
      this.stage.getContext('2d')!.resetTransform();
      this.park.resize(w, h);
      this.park.draw(t, Math.min(10.5, t * 3.6), t < 3 ? -1 : (t - 3) * 1.7, -1, 0);
    } else {
      size(stage, w, h);
      const d = new Dots(stage);
      d.g.resetTransform();
      if (finish) this.finish(d, w, h, t, finish, quiet);
      else this.landscape(d, w, h, t, p, land);
    }
    const d = new Dots(overlay);
    d.g.clearRect(0, 0, w, h);
    const jump = this.burst ? time - this.burst.t : 99;
    if (this.burst && jump >= 0 && jump < 1 && !quiet)
      for (let j = 0; j < 24; j++) {
        const r = (20 + 8 * (j % 5)) * Math.sqrt(jump),
          a = (j * PI) / 12,
          x = this.burst.x * w + r * C(a),
          y = this.burst.y * h + r * S(a) + jump * jump * 30;
        d.box(x, y, 3, 3, spark[j % 5]);
        if (jump < 0.5) {
          d.box(x - 2, y + 1, 7, 1, '#fff');
          d.box(x + 1, y - 2, 1, 7, '#fff');
        }
      }
    // gate goes from 0 to +1. Only swap scenery at full occlusion. Then -1 to 0.
    const u = Math.abs(gate),
      gx = vanishing?.[0] ?? w * 0.52,
      gy = vanishing?.[1] ?? h * 0.455;
    if (u > 0) {
      if (quiet) {
        d.box(0, 0, w, h, `rgba(14,12,52,${u})`);
        return;
      }
      const r = m * 0.235 * step(u * 2.8) + Math.hypot(w, h) * step((u - 0.69) / 0.31);
      if (this.tunnel.width !== 241) {
        size(this.tunnel, 241, 241);
        const stamp = new Dots(this.tunnel);
        for (let i = 0; i < 7; i++)
          stamp.oval(
            120,
            120,
            120 - i * 6,
            120 - i * 6,
            ['#482883', '#af6bff', '#fff8f0', '#61fffd', '#417cf7', '#7158ca', '#17153d'][i],
          );
        for (let i = 1; i <= 6; i++) stamp.ring(120, 120, i * 13, ['#bd9bff', '#7750cb', '#4a79ef'][i % 3], 2);
        for (let i = 0; i < 48; i++) {
          const a = (i * PI) / 24;
          stamp.line(120 + 93 * C(a), 120 + 93 * S(a), 120 + 109 * C(a), 120 + 109 * S(a), spark[i % 5], 2);
        }
      }
      d.g.drawImage(this.tunnel, R(gx - r), R(gy - r), R(r * 2), R(r * 2));
      const reach = Math.min(m * 0.6, r);
      for (let i = 0; i < 60; i++) {
        const q = mod(i * 0.383 + gate, 1),
          a = i * 2.4 + gate * 0.28;
        const k = reach * q * q * 0.69;
        d.line(
          gx + k * C(a),
          gy + k * S(a),
          gx + 1.18 * k * C(a + 0.03),
          gy + 1.18 * k * S(a + 0.03),
          spark[i % 5],
          1 + (i % 2),
        );
      }
      for (let j = 0; j < 72; j++) {
        const a = (j * PI) / 18 + gate * 3,
          dist = r * (0.3 + 0.88 * mod(j * 0.057 - gate, 1));
        d.box(gx + dist * C(a), gy + dist * S(a), (j % 3) + 1, (j % 3) + 1, spark[j % 5]);
      }
    }
    if (run && !finish) {
      const letters = (gate > 0 ? run.approaching : p)?.word?.parts;
      if (letters && (gate || run.intro < 2.8)) {
        const g = d.g,
          fs = R(m * 0.118),
          atGate = gate !== 0;
        const spread = gate > 0 && !quiet ? 1 - step(gate * 1.6) : 0;
        const cy = atGate ? gy : Math.max(h * 0.214, fs * 1.5);
        const cx = atGate ? gx : w * 0.5;
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.lineJoin = 'round';
        g.font = 'bold ' + fs + 'px Galmuri11, sans-serif';
        g.globalAlpha = atGate ? step(u * 4.8) : step(1 - run.intro / 2.8) * 0.94;
        letters.forEach((letter, i) => {
          const x = R(cx + (i - (letters.length - 1) / 2) * fs * (1.04 + 2.64 * spread));
          const y = R(cy);
          g.lineWidth = R(fs * 0.27);
          g.strokeStyle = '#090e35';
          g.strokeText(letter.char!, x, y);
          g.fillStyle = letter.color;
          g.fillText(letter.char!, x, y);
        });
        g.restore();
      }
      return;
    }
    if (!quiet || !gate) {
      const y0 = h * (finish ? 0.172 : rail ? 0.34 : park ? 0.37 : 0.56);
      const x = w * 0.26 + (gx - w * 0.26) * step(u * 1.48),
        y = y0 + (gy - y0) * step(u * 1.48) + S(t * 2.4) * 3;
      const a =
        m * (finish ? 0.12 : 0.216) * (1 - step((u - 0.23) / 0.47)) * (1 + 0.07 * S(Math.min(1, jump) * PI));
      if (a > 1 && (!park || t < 3 || gate)) {
        for (let j = 1; j < 22; j++)
          d.box(
            x - a * 0.24 - j * a * 0.018,
            y + a * 0.27 + S(t * 5 - j * 0.2) * 3,
            2 + (j % 3),
            1 + (j % 3),
            spark[j % 5],
          );
        d.g.drawImage(this.ship, R(x - a / 2), R(y - a / 2), R(a), R(a));
      }
    }
  }
}
