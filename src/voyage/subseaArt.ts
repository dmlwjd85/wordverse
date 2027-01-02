// All positions are in the same side-view world. The couplers, crane, particles,
// wheels and the ocean outside the windows move independently of the camera.
import { frames } from './atlas';
import { pixels } from './pixels';
import { picture, repaint } from './shipArt';
import type { Voyage } from './voyage';

export type Scene = 'plan' | 'flight' | 'port' | 'load' | 'cargo' | 'dock' | 'build' | 'ready' | 'ride' | 'end';
const { sin, cos, round, floor, PI } = Math;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const ease = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const part = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const mod = (v: number, w: number) => ((v % w) + w) % w;
const random = (i: number) => mod(sin(i * 174.71 + 15.23) * 571.45, 1);
const ink = '#0d1539',
  ruby = '#a32849',
  red = '#ff584d',
  gold = '#ffbc46',
  glow = '#ffed97',
  snow = '#fffadb',
  mint = '#7bffdc';
const stepper = (t: number) => (t < 1 ? 1 - (1 - t) ** 3 : 1);

export class DockArt {
  private canvas: HTMLCanvasElement;
  private c: CanvasRenderingContext2D;
  private pages = new Map<number, HTMLImageElement>();
  private custom?: HTMLCanvasElement;
  private craft = 'boatF';
  private w = 0;
  private h = 0;
  private t = 0;
  private ox = 0;
  private oy = 0;
  constructor(canvas: HTMLCanvasElement, transparent = false) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d', { alpha: transparent })!;
  }
  prepare(ship: Voyage['ship']) {
    this.custom = undefined;
    this.craft = ship.front;
    const [, , sw, sh, key] = frames[ship.front];
    for (const layer of new Set([key, 0, 1, 2, 5])) {
      void picture(layer)
        .then((img) => {
          this.pages.set(layer, img);
          if (this.craft !== ship.front || key !== layer || !ship.hue) return;
          const buffer = document.createElement('canvas');
          buffer.width = sw * 2;
          buffer.height = sh * 2;
          const ctx = buffer.getContext('2d')!;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(pixels(img, frames[ship.front]), 0, 0);
          const px = ctx.getImageData(0, 0, sw * 2, sh * 2);
          repaint(px.data, ship.hue);
          ctx.putImageData(px, 0, 0);
          this.custom = buffer;
        })
        .catch(() => {
          /* Keep the other sprite sheets usable while offline. */
        });
    }
  }
  private rect(x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
    const c = this.c;
    c.fillStyle = color;
    c.fillRect(round(x * 2) / 2, round(y * 2) / 2, round(w * 2) / 2, round(h * 2) / 2);
  }
  private polygon(color: string, ...pts: number[]) {
    this.fillRows(this.c, color, pts);
  }
  private fillRows(c: CanvasRenderingContext2D, color: string, pts: number[]) {
    // Even-odd scan conversion at the new half-unit pitch. Select an entire
    // pixel row at a time, including the diagonals, without blended edges.
    const ys = pts.filter((_, i) => i % 2);
    const end = Math.ceil(Math.max(...ys) * 2);
    c.fillStyle = color;
    const xs: number[] = [];
    for (let py = floor(Math.min(...ys) * 2); py < end; py++) {
      const y = (py + 0.5) / 2;
      xs.length = 0;
      for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
        const a = pts[i + 1],
          b = pts[j + 1];
        if (a > y === b > y) continue;
        xs.push(round((pts[i] + ((y - a) * (pts[j] - pts[i])) / (b - a)) * 2));
      }
      if (xs.length === 2 && xs[0] > xs[1]) xs.reverse();
      else if (xs.length > 2) xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) c.fillRect(xs[i] / 2, py / 2, (xs[i + 1] - xs[i]) / 2, 0.5);
    }
  }
  // Reuse the original half-unit scanlines for the seabed and train parts.
  // No downscaling, interpolation, or per-frame allocation of large paths.
  private ovals = new Map<string, HTMLCanvasElement>();
  private rays: HTMLCanvasElement[] = [];
  private oval(x: number, y: number, w: number, h: number, color: string) {
    if (h <= 0 || w <= 0) return;
    const left = round(x * 2), top = round(y * 2);
    const hh = Math.max(1, round(2 * h));
    if (hh >= 8 && hh <= 180 && w <= 100 && Number.isInteger(w)) {
      const key = w + '/' + hh + color;
      let tile = this.ovals.get(key);
      if (!tile && this.ovals.size < 88) {
        tile = document.createElement('canvas');
        tile.width = w * 4;
        tile.height = hh * 2;
        const ctx = tile.getContext('2d')!;
        ctx.scale(2, 2);
        this.ovalRows(ctx, 2 * w, hh, w, hh, color);
        this.ovals.set(key, tile);
      }
      if (tile) {
        this.c.drawImage(tile, left / 2 - w, (top - hh) / 2, 2 * w, hh);
        return;
      }
    }
    this.ovalRows(this.c, left, top, w, hh, color);
  }
  private ovalRows(c: CanvasRenderingContext2D, left: number, top: number, w: number, hh: number, color: string) {
    c.fillStyle = color;
    for (let i = 0; i < hh; i++) {
      const half = Math.max(1, round(2 * w * Math.sqrt(1 - ((i + 0.5) / hh) ** 2)));
      c.fillRect((left - half) / 2, (top + i) / 2, half, 0.5);
      c.fillRect((left - half) / 2, (top - i - 1) / 2, half, 0.5);
    }
  }
  private light(x: number, y: number, r: number, color: string) {
    const g = this.c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    this.rect(x - r, y - r, 2 * r, 2 * r, g);
  }
  private spark(x: number, y: number, r: number, color: string) {
    this.rect(x - r, y, 2 * r + 1, 1, color);
    this.rect(x, y - r, 1, r * 2 + 1, color);
    if (r >= 3) this.rect(x - 1, y - 1, 3, 3, snow);
  }
  private sprite(name: string, x: number, y: number, size: number, flip = false, angle = 0) {
    const f = frames[name];
    if (!f) return;
    const [, , sw, sh, k] = f,
      img = this.pages.get(k);
    if (!img) return;
    const c = this.c,
      scale = size / Math.max(sw, sh),
      w = round(sw * scale),
      h = round(sh * scale);
    c.save();
    c.translate(round(x), round(y));
    if (angle) c.rotate(angle);
    if (flip) c.scale(-1, 1);
    if (this.custom && name === this.craft) c.drawImage(this.custom, -round(w / 2), -round(h / 2), w, h);
    else c.drawImage(pixels(img, f), -round(w / 2), -round(h / 2), w, h);
    c.restore();
  }
  private band(x: number, y: number, w: number, h: number, base: string, hi: string, lo: string) {
    this.rect(x - 1, y - 1, w + 2, h + 2, ink);
    this.rect(x, y, w, h, base);
    this.rect(x, y, w, 2, hi);
    this.rect(x, y + h - 2, w, 2, lo);
  }
  private sky(port: number) {
    const { c, w, h, t, ox, oy } = this,
      g = c.createLinearGradient(0, -oy, 0, h - oy);
    g.addColorStop(0, '#060b28');
    g.addColorStop(0.36, port === 1 ? '#29195a' : '#141750');
    g.addColorStop(0.58, port === 1 ? '#a04e89' : '#5862b6');
    g.addColorStop(0.78, '#21184b');
    g.addColorStop(1, '#070d2a');
    this.rect(-ox, -oy, w, h, g);
    this.light(-80, -84, 185, '#8b49cc67');
    this.light(140, -5, 145, '#009fe661');
    for (let i = 0; i < 275; i++) {
      const x = mod(random(i) * w - t * (1 + random(i + 9) * 2), w) - ox,
        y = random(i + 347) * h - oy;
      const a = sin(i * 2 + t * 2.2);
      if (i % 18 === 0 && a > 0.22) this.spark(x, y, 2, '#ffeeac');
      else this.rect(x, y, i % 7 ? 1 : 2, i % 7 ? 1 : 2, a > 0.2 ? '#d2f5ff' : '#807cc5');
    }
    const moonX = Math.min(ox * 0.69, 240);
    this.light(moonX, -92, 56, '#a494ff5d');
    this.sprite(port === 1 ? 'p_snow' : 'p_crystal', moonX, -90 + sin(t) * 3, 62);
    this.sprite('z_moon', -moonX - 21, -75 + sin(t * 0.8) * 4, 30);
    for (let i = 0; i < 3; i++) {
      const u = mod(t * 0.15 + i * 0.38, 1);
      const x = ox - u * w,
        y = -oy * 0.88 + u * 160 + i * 31;
      for (let j = 0; j < 16; j++) this.rect(x + j * 2, y - j, 2, 1, j < 4 ? '#ffecc7' : '#b4b9ff5a');
    }
    // A distant port, gantries and rows of warm windows.
    for (let i = -Math.ceil(ox / 13); i < ox / 13; i++) {
      const y = round(55 - random(i) * 46);
      this.rect(i * 13, y, 14, h, '#171e50');
      this.rect(i * 13, y, 12, 1, '#9e7cb9');
      if (i % 3 === 0) {
        this.rect(i * 13 + 3, y - 16, 2, 16, '#141746');
        this.rect(i * 13 + 3, y - 17, 2, 2, '#ff877e');
      }
      for (let j = 0; j < 4; j++)
        this.rect(i * 13 + 3, y + 6 + j * 6, 5, 2, random(i + j) > 0.6 ? '#faf097' : '#675992');
    }
    this.rect(-ox, 48, w, h, '#181c45');
    for (let i = 0; i < 55; i++)
      this.rect(-ox + random(i) * w, 54 + random(i + 20) * 86, 5 + random(i) * 20, 2, '#45427b');
  }
  private fish(x: number, y: number, size: number, i: number) {
    const c = this.c;
    const fill = ['#ff9560', '#ffe76b', '#78f3ed', '#ffa6d6'][i % 4];
    c.save();
    c.translate(round(x), round(y));
    c.scale(size / 12, size / 12);
    this.polygon(fill, 4, 0, 10, -4, 10, 4);
    this.oval(0, 0, 6, 4, fill);
    this.rect(-1, -3, 2, 6, '#fffad3');
    this.rect(-5, -1, 2, 2, ink);
    this.rect(6, 0, 2, 1, '#f86d55');
    c.restore();
  }
  private sea(d: number, horn: number) {
    const { c, w, h, t, ox, oy } = this;
    const g = c.createLinearGradient(0, -oy, 0, h - oy);
    g.addColorStop(0, '#8ffff1');
    g.addColorStop(0.14, '#1ec6dc');
    g.addColorStop(0.4, '#0979b6');
    g.addColorStop(0.6, '#12498d');
    g.addColorStop(0.84, '#112659');
    g.addColorStop(1, '#070e30');
    this.rect(-ox, -oy, w, h, g);
    const violet = part(d, 5.7, 8) - part(d, 12.8, 15),
      deep = part(d, 13.8, 16) - part(d, 20, 23);
    if (violet + deep > 0) {
      c.save();
      c.globalAlpha = violet * 0.75 + deep * 0.4;
      this.rect(-ox, -oy, w, h, violet > deep ? '#452073' : '#061040');
      c.restore();
    }
    for (let i = 0; i < 9; i++) {
      const x = mod((i * w) / 7 + sin(t * 0.3 + i) * 25 - d * 6, w + 160) - ox;
      if (x - 162 > ox || x + 34 < -ox) continue;
      const id = i % 4;
      let ray = this.rays[id];
      if (!ray || ray.height !== (oy + 70) * 2) {
        ray = this.rays[id] = document.createElement('canvas');
        ray.width = 392;
        ray.height = (oy + 70) * 2;
        const ctx = ray.getContext('2d')!;
        ctx.scale(2, 2);
        this.fillRows(ctx, '#9affef17', [162, 0, 175 + id * 7, 0, 52, oy + 70, 0, oy + 70]);
      }
      c.drawImage(ray, round(x * 2) / 2 - 162, -oy, 196, oy + 70);
    }
    for (let i = 0; i < 65; i++) {
      const x = mod(random(i) * w + sin(t + i) * 4 - d * 12, w) - ox;
      this.rect(x, -oy + random(i + 17) * h * 0.14, random(i + 3) * 30 + 1, 1, '#dbffff66');
    }
    for (let i = 0; i < 16; i++) {
      const x = mod(i * 102 - d * 7, 1632) - 816,
        y = 20 + random(i) * 65;
      if (Math.abs(x) > ox + 101) continue;
      this.oval(x, y, 100, 40 + random(i + 27) * 50, '#1d43807a');
      this.oval(x, y + 36, 84, 80, '#132e6e63');
    }
    if (h > 445) {
      for (let i = 0; i < 6; i++) {
        const x = mod(i * 139 - d * 14, w + 185) - ox - 93;
        const y = -126 + sin(i * 5 + t * 0.67) * 33;
        if (i % 2 === 0) this.sprite('jelly', x, y, 28 + i * 5, true, sin(i + t) * 0.08);
        else this.fish(x, y, 16 + i, i);
      }
    }
    if (d >= 12 && d <= 22) {
      const u = part(d, 13, 21);
      this.sprite('whale', ox + 125 - u * (w + 250), -Math.min(oy * 0.45, 132) + sin(t) * 6, 178);
    } else this.sprite('turtle', mod(ox + 90 - d * 32, w + 110) - ox - 55, -77 + sin(t) * 8, 64);
    for (let i = 0; i < 32; i++) {
      const n = i % 8;
      const x = mod(random(i - n) * w + n * 16 - d * 20 - t * 15 + Math.min(1, horn) * -70, w + 60) - ox - 30;
      const y = -92 + random(i - n) * 94 + sin(t * 3 + i * 2) * 9 + random(i) * 20;
      this.fish(x, y, 7 + random(i) * 7, i % 4);
    }
    if (horn < 4)
      for (let i = 0; i < 12; i++) {
        this.fish(ox + 8 + i * 12 - horn * (w + 170) * 0.32, -71 + sin(i + horn * 4) * 16, 13 + (i % 4), i);
      }
    // Three distinct scrolling reef layers.
    for (let i = -1; i < Math.ceil(w / 55) + 2; i++) {
      const idx = floor(d * 0.5) + i;
      const x = i * 55 - ox - mod(d * 27.5, 55);
      const y = 39 + random(idx) * 32;
      this.oval(x, y + 30, 53, 37, '#173f78');
      this.sprite(['s_coral', 's_anemone', 's_kelp', 's_wreck', 's_shell'][mod(idx, 5)], x, y, 64 + random(idx) * 58);
    }
    if (d > 6 && d < 16)
      for (let i = 0; i < 8; i++) {
        const x = mod(i * 70 - d * 43, w + 100) - ox - 50;
        const y = -Math.min(138, oy * 0.5) + sin(t * 1.7 + i) * 31 + sin(i * 3) * 24;
        this.light(x, y, 42, '#f489ff66');
        this.sprite('jelly', x, y, 42 + (i % 3) * 10);
      }
    for (let i = 0; i < 80; i++) {
      const x = mod(random(i) * w + sin(t + i * 2) * 4 - d * 34, w) - ox,
        y = mod(random(i + 19) * h - t * (13 + (i % 11)), h) - oy;
      if (i % 5) this.rect(x, y, 1, 2, '#a8f4ffab');
      else {
        this.oval(x, y, 3, 3, '#9eefff6b');
        this.rect(x - 1, y - 2, 2, 1, snow);
      }
    }
  }

  private flare(x: number, y: number, age: number, kind = 'gold') {
    if (age < 0 || age > 1.1) return;
    const c = this.c;
    c.save();
    c.globalAlpha *= 1 - part(age, 0.15, 1.1);
    const color = kind === 'gold' ? '#ffd365' : mint;
    this.light(x, y, 55 * part(age, 0, 0.11), color + 'ae');
    for (let i = 0; i < 27; i++) {
      const a = i * 2.4,
        r = age * (38 + random(i) * 68);
      const u = x + cos(a) * r,
        v = y + sin(a) * r + age * age * 43;
      if (i % 4) this.rect(u, v, 2, 2 + random(i) * 3, i % 3 ? color : snow);
      else this.spark(u, v, 3, color);
    }
    c.restore();
  }
  private crane(x: number, y: number, spread: number) {
    // Overhead trolley, wound cable, moving claw.
    const { oy } = this;
    this.band(-this.ox, -oy + 12, this.w, 14, '#465487', '#859bd0', '#20224d');
    for (let k = -this.ox; k < this.ox; k += 22)
      this.polygon('#171c44', k, -oy + 15, k + 19, -oy + 15, k + 10, -oy + 24);
    this.band(x - 20, -oy + 22, 40, 15, '#e27936', gold, '#973c37');
    for (const a of [-1, 1]) {
      this.rect(x + a * 6, -oy + 37, 2, oy + y - 63, ink);
      this.rect(x + a * 6, -oy + 37, 1, oy + y - 63, '#9faedb');
      const u = x + a * (16 + spread);
      this.polygon(
        '#141943',
        x + a * 8,
        y - 24,
        u + a * 4,
        y - 8,
        u + a * 3,
        y + 10,
        u - a * 6,
        y + 14,
        u - a * 6,
        y + 8,
        u - a * 2,
        y + 6,
        u - a * 2,
        y - 6,
        x + a * 4,
        y - 20,
      );
      this.rect(u - 1, y - 7, 3, 15, gold);
      this.rect(u - 3, y + 6, 6, 2, '#ce6b42');
    }
    this.band(x - 14, y - 32, 29, 12, gold, glow, '#be5a35');
    for (let i = -10; i <= 8; i += 7)
      this.polygon(ink, x + i, y - 22, x + i + 4, y - 22, x + i + 8, y - 30, x + i + 4, y - 30);
    this.oval(x, y - 26, 4, 4, ink);
    this.oval(x, y - 26, 2, 2, mint);
  }
  private crate(i: number, x: number, y: number) {
    const color = i ? gold : mint;
    this.light(x, y, 32, color + '66');
    this.band(x - 16, y - 14, 32, 30, '#273966', color, '#151835');
    this.rect(x - 13, y - 11, 26, 24, '#102d5e');
    if (i) {
      this.oval(x, y + 1, 11, 10, '#abc3db');
      this.rect(x - 11, y + 1, 22, 9, '#859bbd');
      this.oval(x, y + 1, 7, 6, '#223354');
      this.rect(x - 7, y + 1, 14, 9, '#142348');
      this.rect(x - 2, y - 9, 4, 4, glow);
      this.rect(x - 9, y - 2, 2, 6, snow);
      this.band(x - 11, y + 8, 22, 2, '#9fb2ce', snow, ink);
    } else {
      for (let y0 = 3; y0 >= -3; y0 -= 3) {
        this.oval(x, y + y0, 11, 7, '#097476');
        this.oval(x, y + y0 - 1, 11, 6, mint);
        this.oval(x, y + y0 - 1, 7, 3, '#102d5e');
      }
      this.spark(x - 7, y - 7, 3, snow);
    }
    for (const a of [-1, 1]) this.rect(x + a * 15 - 1, y - 10, 3, 20, i ? '#cb7641' : '#2288a0');
  }
  private harbor(scene: Scene, time: number, i: number) {
    const { ox, w, t, c } = this;
    this.sky(i);
    const u = scene === 'port' ? 0 : scene === 'cargo' ? 3.35 : time;
    const distance = Math.min(ox * 0.55, 145),
      left = -distance,
      right = distance * 0.9;
    const ship = left + 22 - (scene === 'port' ? 65 * (1 - part(time, 0, 0.68)) : 0);
    const y = 13 + sin(t * 2) * 2 + sin((u - 2.36) * 17) * part(u, 2.36, 2.42) * (1 - part(u, 2.42, 2.9)) * 4;
    this.sprite(i ? 'p_forest' : 'p_sea', right, 53, 165);
    this.sprite(i ? 'r_tree' : 'r_light', right + 37, -25, 72);
    if (!i) this.sprite('a_fountain', right - 26, -33, 69);
    else this.sprite('r_crystal', right - 27, -35, 65);
    this.band(-ox, 60, w, 15, '#384c97', '#8ca9e2', '#1f274d');
    for (let k = -ox; k < ox; k += 15) this.rect(k, 64, 8, 4, '#1f1c47');
    this.band(left - 48, y + 28, 125, 9, '#475B95', '#9cbff1', ink);
    this.sprite(this.craft, ship, y - 10, 83, true, sin(t * 1.4) * 0.03);
    this.band(left + 49, y + 19, 75, 8, '#965133', gold, '#622743');
    if (i) this.crate(0, left + 66, y + 1);
    const dest = left + 66 + i * 38;
    const slide = part(u, 1.24, 2.08),
      grip = part(u, 0.57, 0.81) - part(u, 2.41, 2.67);
    const x = right + (dest - right) * slide;
    const high = -Math.min(92, this.oy * 0.61);
    const swing = sin(slide * 2 * PI) * 4;
    const py = 8 + (high - 8) * part(u, 0.83, 1.22) + (y + 1 - high) * part(u, 2.02, 2.38);
    this.crate(i, x + swing, py);
    this.crane(x + swing, py - 66 * (1 - part(u, 0, 0.55) + part(u, 2.68, 3.26)), (1 - grip) * 7);
    if (!u) {
      const a = sin(t * 4) * 3;
      this.polygon(glow, right - 8, -13 + a, right + 8, -13 + a, right, -5 + a);
    }
    this.flare(dest, y + 2, u - 2.38, i ? 'gold' : 'water');
    if (scene === 'cargo') {
      c.save();
      c.globalAlpha = 0.8;
      for (let j = 0; j < 5; j++) this.spark(dest + sin(j * 1.8 + t) * 20, y - 24 + sin(j * 4 + t * 4) * 8, 2, glow);
      c.restore();
    }
  }
  steel = false;
  private tracing?: HTMLCanvasElement;
  private superstructure() {
    // Only trace the opaque body once. The blueprint uses the same axle positions as the ride.
    if (!this.tracing) {
      const sheet = document.createElement('canvas');
      sheet.width = 704;
      sheet.height = 360;
      const out = sheet.getContext('2d')!,
        original = this.c;
      out.setTransform(2, 0, 0, 2, 352, 214);
      out.imageSmoothingEnabled = false;
      this.c = out;
      try {
        this.train(7.71, 0);
      } finally {
        this.c = original;
      }
      const image = out.getImageData(0, 0, 704, 360),
        a = image.data,
        ink = a.slice();
      for (let y = 1; y < 359; y++)
        for (let x = 1; x < 703; x++) {
          const i = (y * 704 + x) * 4;
          if (ink[i + 3] < 150) {
            a[i + 3] = 0;
            continue;
          }
          const edge = [-2816, 2816, -4, 4].some(
            (j) => ink[i + j + 3] < 150 || Math.abs(ink[i + j + 1] - ink[i + 1]) > 50,
          );
          a.set(edge ? [150, 251, 255, 255] : (x + y) % 20 < 3 ? [44, 149, 201, 255] : [23, 82, 146, 255], i);
        }
      out.putImageData(image, 0, 0);
      this.tracing = sheet;
    }
    return this.tracing;
  }
  private pressureArrow(x: number, y: number, len: number) {
    this.rect(x - 1, y - len, 3, len - 3, gold);
    this.polygon(glow, x - 5, y - 6, x + 6, y - 6, x, y + 1);
  }
  private overhead(d: number) {
    for (let x = -this.ox - mod(d * 80, 75); x < this.ox; x += 75) this.rect(x, -72, 3, 10, '#597897');
    this.rect(-this.ox, -64, this.w, 1.5, gold);
    this.rect(26, -63, 22, 1.5, snow);
    this.polygon('#88e6ff', 26, -62, 29, -62, 36, -56, 35, -54);
    this.polygon('#88e6ff', 48, -62, 45, -62, 36, -56, 35, -54);
    this.spark(38, -63, 3, glow);
  }
  // Fixed side view at twice the logical resolution. The soil and near wall are cut away.
  diagram(mode: 'train' | 'depth' | 'seal', t: number, amount: number, built: boolean, upgrade: number) {
    this.w = 352;
    this.h = 180;
    this.ox = 176;
    this.oy = 107;
    this.t = t;
    const { c, ox, oy } = this;
    c.setTransform(2, 0, 0, 2, 352, 214);
    c.imageSmoothingEnabled = false;
    const colors = ['#70f4eb', '#31cce2', '#1aafc5', '#0b85bb', '#1069a5', '#114887', '#152e62', '#131f4c'];
    for (let y = -oy; y < 75; y += 2) this.rect(-ox, y, 352, 2, colors[minIndex(y + oy)]);
    function minIndex(y: number) {
      return Math.min(7, floor(y / (mode === 'train' ? 5 : 23)));
    }
    for (let j = -1; j <= 9; j++) {
      const x = j * 43 - ox;
      this.polygon('#b3fff722', x, -oy, x + 12, -oy, x - 21, 12, x - 58, 12);
      this.fish(x + sin(t + j) * 8, -94 + sin(t * 2 + j) * 5, 9 + (j % 4), j % 4);
    }
    for (let i = 0; i < 32; i++)
      this.rect(random(i) * 350 - 175, -oy + random(i + 8) * 6, 3 + random(i + 3) * 9, 1, '#bdffff');
    if (mode === 'depth') {
      for (let j = 0; j < 23; j++) this.rect(165 - j * 15, 68 - mod(11 * j + t * 9, 165), 2, 2, '#b2eeff');
      for (let i = 0; i < 6; i++) {
        this.rect(-142, -81 + i * 26, 14, 2, mint);
        for (let j = 1; j < 5; j++) this.rect(-142, -81 + i * 26 + j * 5, 6, 1, mint);
      }
      this.rect(-142, -81, 2, 148, mint);
      this.sprite('s_coral', -88, 56, 47);
      this.sprite('s_kelp', 127, 50, 62);
      const y = round(-60 + amount * 69);
      this.oval(0, y, 27, 27, ink);
      this.oval(0, y, 25, 25, gold);
      this.oval(0, y, 21, 21, ink);
      this.oval(0, y, 19, 19, '#1568a6');
      this.driver(0, y);
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(0, y);
        c.rotate((i * PI) / 2);
        this.pressureArrow(0, -30, 11 + round(16 * amount));
        c.restore();
      }
      for (let i = 0; i < 6; i++) this.fish(80 + 12 * i, -42 + sin(i + t) * 15, 10 + i, i % 4);
      return;
    }
    if (mode === 'seal') {
      this.rect(-ox, -32, 352, 108, '#0c2446');
      for (let x = -ox; x < ox; x += 10) this.rect(x, 1, 1, 72, '#173662');
      for (let y = 0; y < 73; y += 10) this.rect(-ox, y, 352, 1, '#173662');
      for (const x of [-180, 8]) {
        this.band(x, -32, 172, 32, '#657a9b', '#b2cbd9', '#354069');
        for (let i = 0; i < 32; i++)
          this.rect(x + 3 + mod(i * 17, 161), -29 + mod(i * 13, 25), 2 + (i % 4), 2, i % 2 ? '#7089a4' : '#465a81');
      }
      for (let i = -2; i <= 2; i++) this.pressureArrow(i * 57, -40, 24);
      this.rect(-8, -32, 16, 33, '#1598cc');
      if (amount === 1) {
        this.rect(-8, -25, 16, 26, ink);
        for (const y of [-27, -8]) this.band(-12, y, 24, 7, '#11ad99', mint, ink);
        this.spark(15, -8, 4, glow);
      } else {
        this.oval(0, 56, 42 + sin(t * 4) * 2, 4, '#119fd3');
        for (let i = 0; i < 3; i++) {
          const x = -5 + i * 5,
            y = 4 + mod(t * 58 + i * 17, 51);
          this.rect(x, 0, 2, 9, mint);
          this.oval(x, y, 2, 4, '#22dcfa');
          this.rect(x - 1, y, 1, 2, snow);
        }
        this.rect(-18, 54, 26, 2, mint);
      }
      this.driver(-71, 41);
      this.band(-ox, 60, 352, 16, '#263d5c', '#718fa9', ink);
      return;
    }
    this.sprite('s_coral', -111, -87, 23);
    this.sprite('turtle', 76, -94 + sin(t) * 2, 32);
    this.rect(-ox, -79, 352, 154, '#112950');
    for (let x = -ox; x < ox; x += 10) this.rect(x, -74, 1, 144, '#1b3b67');
    for (let y = -74; y < 62; y += 10) this.rect(-ox, y, 352, 1, '#1b3b67');
    this.band(-ox, -80, 352, 8, '#74869f', '#bfaa89', '#405283');
    for (let x = -155; x < 176; x += 62) {
      this.rect(x, -80, 4, 8, ink);
      this.rect(x + 1, -80, 2, 8, mint);
      this.rect(x - 7, -70, 18, 2, glow);
      this.polygon('#5de8ff11', x - 5, -68, x + 10, -68, x + 32, 46, x - 26, 46);
    }
    if (upgrade < 1) {
      this.steel = false;
      this.rail(0, 5);
      this.steel = true;
      c.save();
      c.beginPath();
      c.rect(-ox, 24, 352 * upgrade, 48);
      c.clip();
      this.rail(0, 5);
      c.restore();
      this.spark(-ox + 352 * upgrade, 39, 7, glow);
    } else this.rail(0, 5);
    if (built) {
      this.train(12, 0);
      this.overhead(0);
    } else {
      c.drawImage(this.superstructure(), -ox, -oy, 352, 180);
      for (const x of [-149, 149]) {
        this.rect(x, -60, 1, 98, mint);
        for (let y = -60; y <= 38; y += 10) this.rect(x - 2, y, 5, 1, mint);
      }
    }
  }

  private rail(scroll: number, built: number) {
    const { ox, w, c } = this;
    for (let j = -1; j <= Math.ceil(w / 64) + 1; j++) {
      const x = j * 64 - ox - mod(scroll, 64),
        v = part(built, 2.15 + Math.abs(x) * 0.002, 2.5 + Math.abs(x) * 0.002);
      if (!v) continue;
      const y = 50 + 120 * (1 - v);
      this.band(x - 5, y, 13, 190, '#275083', '#447398', ink);
      this.polygon('#142649', x - 30, y, x + 30, y, x, y + 27);
      this.polygon('#4b7ba5', x - 17, y, x + 17, y, x, y + 17);
    }
    const reveal = part(built, 2.18, 3.54);
    c.save();
    c.beginPath();
    c.rect(-ox * reveal, 29, w * reveal, 41);
    c.clip();
    this.band(-ox, 39, w, 12, '#305890', '#91d4ee', '#0a1a43');
    for (let i = -ox - mod(scroll, 14); i < ox; i += 14) {
      this.band(i, 38, 8, 12, '#9e5d45', '#e7a15b', '#553053');
      this.rect(i + 3, 44, 2, 2, glow);
    }
    if (this.steel) {
      this.band(-ox, 38, w, 4, '#9cbddd', snow, '#445683');
      this.rect(-ox, 51, w, 2, mint);
    } else {
      this.band(-ox, 38, w, 6, '#b76830', '#ffd993', '#7f371d');
      this.band(-ox, 49, w, 4, '#a5532f', '#f6ae5b', '#642c25');
      for (let i = -ox - mod(scroll, 28); i < ox; i += 28) {
        this.rect(i, 38, 2, 6, '#582d30');
        this.rect(i + 6, 41, 13, 1, '#924831');
      }
    }
    c.restore();
    if (reveal && reveal < 1) for (const sign of [-1, 1]) this.spark(reveal * ox * sign, 40, 8, glow);
  }
  private tunnel(d: number, built: number) {
    const { ox, w, c } = this;
    const span = part(built, 3.18, 4.53);
    if (!span) return;
    c.save();
    c.beginPath();
    c.rect(-ox * span, -71, w * span, 110);
    c.clip();
    const g = c.createLinearGradient(0, -70, 0, 38);
    g.addColorStop(0, '#b0fff7c9');
    g.addColorStop(0.2, '#92f8ff39');
    g.addColorStop(0.63, '#3897e84d');
    g.addColorStop(1, '#0d3484b5');
    this.rect(-ox, -71, w, 110, g);
    this.band(-ox, -74, w, 5, '#4898b0', '#b2ffff', '#0e396c');
    for (let x = -ox - mod(d * 80, 75); x < ox + 75; x += 75) {
      this.rect(x - 3, -69, 7, 107, '#1a4889');
      this.rect(x - 2, -69, 2, 102, '#54c3cf');
      this.rect(x - 14, -70, 29, 5, '#164070');
      this.rect(x - 10, -67, 20, 2, mint);
      this.light(x, -66, 23, '#73ffe899');
      this.polygon('#d9ffff36', x + 9, -63, x + 18, -63, x + 43, 22, x + 34, 22);
    }
    c.restore();
    if (span < 1) for (const sign of [-1, 1]) this.spark(ox * span * sign, -61, 7, mint);
  }

  private wheel(x: number, y: number, r: number, a: number) {
    const c = this.c;
    this.oval(x, y, r + 2, r + 2, ink);
    this.oval(x, y, r, r, gold);
    this.oval(x, y, r - 2, r - 2, ruby);
    c.save();
    c.translate(x, y);
    c.rotate(a);
    for (let j = 0; j < 4; j++) {
      c.rotate(PI / 2);
      this.rect(-1, -r + 2, 2, r - 2, '#ff8256');
    }
    this.oval(0, 0, 3, 3, ink);
    this.oval(0, 0, 2, 2, glow);
    c.restore();
  }
  private window(x: number, y: number, s: number, lit: boolean) {
    this.oval(x, y, s + 3, s + 3, ink);
    this.oval(x, y, s + 2, s + 2, gold);
    this.oval(x, y, s, s, '#0e4762');
    this.oval(x, y + 1, s - 1, s - 1, lit ? '#ffe492' : '#28aac0');
    this.oval(x - 2, y - 2, 2, 2, snow);
    this.rect(x - 1, y - 6, 3, 1, mint);
    if (lit) this.light(x, y, 18, '#fff4a746');
  }
  private driver(x: number, y: number) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    this.light(0, 0, 23, '#ffed7674');
    this.polygon('#ed9638', 0, -12, 5, -5, 13, -4, 9, 4, 9, 11, 0, 9, -8, 11, -8, 4, -13, -4, -5, -5);
    this.polygon('#ffeb63', 0, -12, 5, -5, 13, -4, 8, 3, 8, 9, 0, 7, -8, 9, -7, 3, -13, -4, -5, -5);
    this.rect(-4, -2, 2, 4, ink);
    this.rect(5, -2, 2, 4, ink);
    this.rect(0, 3, 3, 1, '#a43e41');
    this.rect(-7, 2, 3, 2, '#ff9983');
    this.rect(7, 2, 2, 2, '#ff9983');
    this.rect(-4, -6, 5, 1, snow);
    c.restore();
  }
  // Share the ride's exact sprites and attachment points with the garage.
  trainLayer(layer: 'wheels' | 'cars' | 'cab', lit: boolean, angle = 0) {
    this.train(lit ? 10 : 7.72, angle/8, layer);
  }
  private train(time: number, d: number, layer?: 'wheels' | 'cars' | 'cab') {
    const { c, t } = this;
    const lit = time > 7.72;
    // All three cars keep their wheel centres on the rail. Shells, glass, driver
    // and hardware settle on the same attachment points used on the trip.
    for (let j = 0; j < 3; j++) {
      const loco = j === 2;
      if ((layer === 'cars' && loco) || (layer === 'cab' && !loco)) continue;
      const x = [-104, -27, 69][j],
        half = loco ? 52 : 35;
      const at = 4 + j * 0.21,
        body = 5.04 + j * 0.27,
        roof = 6.08 + j * 0.25;
      c.save();
      c.translate(x, 0);
      if (time > at) {
        if (!layer || layer === 'wheels') {
          for (const sign of [-1, 1]) {
            const n = part(time, at, at + 0.66);
            const wx = sign * (half - 15 + (1 - n) * 42),
              wy = 27 - (1 - n) * 63 - 10 * sin(PI * n);
            this.wheel(wx, wy, loco ? 10 : 9, d * 8 + sign * n * PI);
          }
          if (loco) {
            const y = 27 - 55 * (1 - part(time, 4.8, 5.21));
            this.wheel(0, y, 10, d * 8);
            const yy = 27 + sin(d * 8) * 4;
            if (time > 5.2) {
              this.band(-37 + cos(d * 8) * 4, yy - 1, 74, 3, '#a59bb1', '#eacba9', '#72404a');
              for (const a of [-1, 0, 1]) this.oval(a * 37 + cos(d * 8) * 4, yy, 2, 2, glow);
            }
          }
        }
        if (layer === 'wheels') {
          c.restore();
          continue;
        }
        const y = 15 + 60 * (1 - part(time, at + 0.22, at + 0.75));
        this.band(-half, y, half * 2, 8, '#403557', '#93778a', '#141535');
        this.band(-half - 3, y - 2, half * 2 + 6, 4, gold, glow, '#b95939');
        for (let b = -half + 5; b < half; b += 10) this.rect(b, y + 4, 2, 2, '#9496bd');
      }
      if (time < body) {
        c.restore();
        continue;
      }
      const z = time - body - 0.56;
      const bounce = layer ? 0 : z < 0 ? -102 * (1 - stepper((time - body) / 0.56)) : sin(z * 22) * Math.exp(-z * 9) * 4;
      c.save();
      c.translate(0, round(bounce + sin(t * 5 + j) * Math.min(1, d)));
      // Dome pieces slot down after the chassis. Brass trim masks the join.
      if (!loco) {
        this.band(-half + 2, -5, half * 2 - 4, 19, '#047c89', '#6ceadc', '#10466b');
        for (let a = -1; a <= 1; a++) this.window(a * 19, 4, 5, lit);
        if (time > roof) {
          c.save();
          c.translate(0, -round(94 * (1 - part(time, roof, roof + 0.51))));
          this.oval(0, -4, 32, 25, ink);
          this.oval(0, -4, 30, 23, '#1889a8');
          this.oval(0, -5, 28, 20, '#64deeb');
          this.oval(1, -3, 26, 17, '#286e98');
          this.oval(-9, -18, 9, 2, '#efffff');
          this.rect(-23, -15, 3, 6, '#bdfdff');
          this.rect(-2, -26, 4, 24, gold);
          this.sprite(j ? 's_shell' : 's_coral', 11, -10, 14);
          this.rect(-33, -6, 66, 4, gold);
          this.rect(-33, -6, 66, 1, snow);
          this.band(-11, -32, 22, 5, '#f1584c', glow, ruby);
          this.rect(-2, -35, 4, 3, glow);
          c.restore();
          // Lower half of the dome sits behind the enamel panels.
          this.band(-half + 2, -3, half * 2 - 4, 17, '#027785', '#2ccabd', '#074366');
          for (let a = -1; a <= 1; a++) this.window(a * 19, 5, 5, lit);
        }
      } else {
        // Enamel cab and round brass nose.
        this.oval(33, -1, 22, 19, ink);
        this.oval(33, -1, 20, 17, '#ec4749');
        this.oval(35, -3, 16, 13, '#ff9067');
        this.band(-48, -21, 82, 35, ruby, red, '#581940');
        this.band(-5, -18, 41, 27, '#e74047', '#ff9b5e', '#8c2345');
        for (let a = 0; a < 3; a++) this.band(-3 + a * 16, -20, 4, 31, gold, glow, '#9f4f30');
        this.window(14, -5, 8, lit);
        this.band(-50, -11, 42, 24, '#098599', '#65ddc4', '#193365');
        for (let b = 0; b < 4; b++) this.rect(-45 + b * 10, -3, 5, 9, '#124367');
        this.polygon(ink, 43, 11, 55, 12, 69, 31, 43, 31);
        this.polygon('#d13c41', 46, 14, 54, 14, 65, 28, 46, 28);
        for (let b = 0; b < 3; b++) this.rect(48 + b * 5, 18 + b * 2, 2, 10 - b * 2, gold);
        if (time > roof) {
          c.save();
          c.translate(0, -round(88 * (1 - part(time, roof, roof + 0.48))));
          this.band(-50, -44, 42, 32, '#b34239', glow, ruby);
          this.band(-45, -40, 32, 27, '#227da9', '#15214c', '#13446e');
          this.polygon('#79e9f877', -45, -37, -33, -37, -42, -17, -45, -17);
          if (time > 7.1) this.driver(-29, -26 - 44 * (1 - part(time, 7.1, 7.69)));
          this.band(-54, -49, 51, 7, '#e43545', '#ffca62', '#851738');
          this.band(-45, -53, 32, 4, red, glow, '#7e2239');
          this.band(-33, -60, 9, 7, gold, snow, '#c27032');
          this.band(-51, -14, 42, 4, gold, glow, '#bc543a');
          c.restore();
        }
        this.oval(52, -4, 9, 9, ink);
        this.oval(52, -4, 7, 7, gold);
        this.oval(52, -4, 5, 5, lit ? snow : '#916374');
        if (lit) {
          this.polygon('#ffe78b49', 54, -8, 166, -34, 166, 18, 54, 0);
          this.light(55, -4, 35, '#ffdd7689');
          this.spark(52, -4, 5, snow);
        }
      }
      c.restore();
      if (!layer) for (const s of [-1, 1]) this.flare(s * (half - 10), 15, time - body - 0.55);
      if (!layer) this.flare(-10, -19, time - roof - 0.5, 'water');
      c.restore();
    }
  }

  private works(scene: Scene, clock: number, stage: number, distance: number, horn: number, quiet: boolean, approach: boolean) {
    const { ox, oy, c, w, h, t } = this;
    const preview = scene === 'plan',
      riding = scene === 'ride',
      building = scene === 'build';
    const tm = scene === 'dock' ? 0 : building ? clock : 12;
    const d = riding ? distance : 0;
    const scroll = d * 80;
    const ocean = preview ? 0 : part(tm, 0.89, 2.42);
    if (ocean < 1) this.sky(0);
    if (ocean > 0) {
      c.save();
      if (ocean < 1) {
        const y = h - oy - h * ocean;
        c.beginPath();
        c.moveTo(-ox, h);
        for (let i = -ox; i <= ox + 6; i += 4) c.lineTo(i, y + sin(i * 0.061 + clock * 7) * 5);
        c.lineTo(ox + 8, h);
        c.clip();
      }
      this.sea(d, horn);
      c.restore();
      if (ocean < 1)
        for (let i = -ox; i < ox; i += 3)
          this.rect(i, h - oy - h * ocean + sin(i * 0.061 + clock * 7) * 5, 4, 4, '#b4ffff');
    }
    if (preview) {
      this.light(0, 10, 140, '#6bdac578');
      for (let i = -135; i <= 135; i += 15) this.rect(i, -80, 1, 155, '#d1fafa25');
      for (let i = -80; i <= 75; i += 15) this.rect(-135, i, 270, 1, '#d1fafa26');
    }
    this.tunnel(d, preview ? 0 : tm);
    if (!preview && tm > 4.4) {
      for (let x = -ox - mod(scroll, 75); x < ox + 75; x += 75) {
        this.rect(x - 3, -73, 7, 4, ink);
        this.rect(x - 2, -73, 5, 3, mint);
      }
    }
    this.rail(scroll, tm);
    if (tm < 4.2) {
      const unload = part(tm, 0, 0.83);
      const x = -77 - unload * 225;
      this.sprite(this.craft, x, -15 + sin(t * 2) * 2, 90, true);
      this.band(x + 32, 25, 110, 7, '#755473', gold, ruby);
      for (let i = 0; i < 2; i++) {
        const lift = part(tm, 0.06, 0.8);
        const age = tm - (i ? 3.19 : 0.89);
        const py = 6 - lift * (i ? 41 : 28) + sin(t * 2 + i) * 2;
        const px = i ? 39 + lift * 11 : -3 - lift * 49;
        if (age < 0) this.crate(i, px, py);
        this.flare(px, py, age, i ? 'gold' : 'water');
      }
    }
    if (building && tm > 3.6 && tm < 7.32) {
      const x = -105 + part(tm, 3.7, 6.1) * 171;
      const y = -65 - 63 * part(tm, 6.47, 7.32);
      this.crane(x, y + sin(tm * 10) * 6, 3 + sin(tm * 7) * 3);
    }
    c.save();
    const zoom = quiet
      ? 1
      : preview
        ? 0.88
        : riding
          ? 1 - 0.16 * part(clock, 0, 2.25)
          : 1 + 0.064 * sin(part(tm, 7.83, 9.28) * PI);
    const kick = quiet ? 0 : building ? Math.max(0, 1 - Math.abs(tm - 8) * 3.2) : 0;
    const bob = preview ? sin(t * 2) * 4 : 0;
    c.translate(
      round(riding ? (-18 + sin(d * 0.4) * 5) * part(clock, 0, 2.25) : 0),
      round(38 * (1 - zoom) + bob + sin(tm * 70) * kick * 2),
    );
    c.scale(zoom, zoom);
    c.save();
    if(approach&&!quiet)c.translate(-round((ox+140)*(1-ease(clock/1.95))),0);
    this.train(tm, d);
    c.restore();
    if (tm >= 7.72) this.overhead(d);
    c.restore();
    if (preview) {
      this.rect(-128, -73 + mod(t * 35, 128), 257, 1, '#a7ffea9d');
      if (stage < 2 && h > 405) this.crate(1, 28, 81 + sin(t * 2) * 2);
      if (!stage && h > 405) this.crate(0, -28, 81 + sin(t * 2 + 0.4) * 2);
    }
    if (building && tm >= 7.8) {
      this.flare(-101, -32, tm - 7.92);
      this.flare(75, -42, tm - 8.1, 'water');
      this.flare(9, -44, tm - 8.39);
      if (!quiet) {
        for (let j = 0; j < 45; j++) {
          const a = j * 2.4,
            life = clamp((tm - 8.04 - random(j) * 0.35) / 1.27);
          if (!life || life >= 1) continue;
          const x = cos(a) * (45 + life * 143),
            y = -34 + sin(a) * (15 + life * 104) + 62 * life * life;
          c.save();
          c.globalAlpha = 1 - life * life;
          this.spark(x, y, 2 + (j % 4), [mint, snow, gold, '#ff9ac5'][j % 4]);
          c.restore();
        }
        const x = -162 + part(tm, 8.16, 9.14) * 327;
        if (x > -162 && x < 165) this.spark(x, 16, 5, snow);
        c.save();
        c.globalAlpha = 0.68 * (1 - part(tm, 7.95, 8.4)) * part(tm, 7.8, 7.92);
        this.rect(-ox, -oy, w, h, '#fff6c9');
        c.restore();
      }
    }
    if (!preview && tm >= 5) {
      for (let i = -1; i < Math.ceil(w / 90) + 2; i++) {
        const n = i + floor(d * 1.22);
        const x = i * 90 - ox - mod(d * 109.8, 90);
        const y = 104 + random(n) * 70;
        this.oval(x, y + 52, 85, 74, '#0b2756');
        this.sprite(['s_kelp', 's_shell', 's_coral', 's_anemone'][mod(n, 4)], x, y, 58 + random(n) * 34);
      }
      if (horn < 1.2 && riding) {
        c.save();
        c.globalAlpha = 1 - horn / 1.2;
        for (let j = 0; j < 3; j++) {
          c.beginPath();
          c.arc(93, -9, horn * 60 + 6 + j * 7, -0.75, 0.75);
          c.lineWidth = 2;
          c.strokeStyle = glow;
          c.stroke();
        }
        c.restore();
      }
    }
  }
  // Driver's eye. Project sleepers and ribs in order of depth. Each section of
  // the continuous centre line is shared by the two rails and the arch above it.
  private windshield(d: number, horn: number, quiet: boolean) {
    const { w, h, ox, oy, c, t } = this;
    this.sea(d, horn);
    const bend = (quiet ? 0 : 1) * sin(d * 0.32) * Math.min(ox * 0.12, 36);
    const reach = Math.min(w * 0.39, h * 0.32);
    const horizon = -Math.min(oy * 0.18, 47);
    const at = (z: number) => {
      const v = 1 / (0.62 + z * 0.155);
      return [bend * (1 - v * 0.73) ** 2, horizon + v * reach * 0.96, v * reach] as const;
    };
    this.light(bend, horizon, reach * 1.55, '#a2fbff90');
    for (let j = 38; j >= 0; j--) {
      const z = j - mod(d * 7, 1),
        [x, y, r] = at(z),
        [x1, y1, r1] = at(z + 1);
      this.polygon('#254074', x - r, y, x + r, y, x1 + r1, y1, x1 - r1, y1);
      const dy = Math.max(1, (y - y1) * 0.47);
      this.rect(x - r * 0.95, y - dy, r * 1.9, dy, '#101938');
      this.rect(x - r * 0.95, y - dy, r * 1.9, Math.max(1, dy * 0.33), '#bb7890');
      for (const sign of [-1, 1]) {
        const a = x + sign * r * 0.72,
          b = x1 + sign * r1 * 0.72;
        this.polygon('#133877', a - r * 0.07, y + 1, a + r * 0.07, y + 1, b + r1 * 0.07, y1, b - r1 * 0.07, y1);
        const beam = this.steel ? (j % 3 ? '#b8d5ee' : '#75cbe3') : '#be6934';
        const step = Math.max(1, round(r / 60));
        for (let row = floor(y1); row <= floor(y); row += step) {
          const z = (row - y1) / Math.max(y - y1, 1);
          const width = Math.max(1, round((r1 + (r - r1) * z) * 0.048));
          const col = round((b + (a - b) * z) / step) * step;
          this.rect(col - width, row, width * 2, step, beam);
          this.rect(col - width, row, step, step, this.steel ? '#f4feff' : '#ffd689');
        }
        if (j % 3 === 0) this.rect(a - r * 0.066, y - dy * 0.42, r * 0.132, Math.max(1, dy * 0.32), '#20528e');
        this.rect(x + sign * r * 0.94, y - r * 0.06, r * 0.047, r * 0.04, mint);
      }
    }
    for (let i = 9; i >= 0; i--) {
      const z = 5 * i - mod(d * 7, 5),
        [x, y, r] = at(z);
      if (z < -2.4) continue;
      const j = floor((d * 7) / 5) + i;
      for (const sign of [-1, 1]) {
        const px = x + r * sign * (1.93 + random(j + sign));
        const ids = ['s_kelp', 's_shell', 's_coral', 's_wreck', 's_anemone'];
        this.sprite(ids[mod(j * sign, ids.length)], px, y - r * 0.13, r * 1.14, sign > 0);
      }
      if (r < 21) continue;
      const top = y - r * 1.12;
      // A brass skeleton with a lit inner edge, drawn in perspective.
      for (const [color, weight] of [
        [ink, 0.104],
        ['#22749b', 0.074],
        ['#89ffec', 0.025],
      ] as const) {
        c.beginPath();
        c.moveTo(x - r * 1.25, y);
        c.lineTo(x - r * 1.25, top);
        c.arc(x, top, 1.25 * r, PI, 2 * PI);
        c.lineTo(x + 1.25 * r, y);
        c.strokeStyle = color;
        c.lineWidth = Math.max(1, weight * r);
        c.stroke();
      }
      for (const sign of [-1, 1]) {
        const a = x + r * sign * 1.25;
        this.band(a - r * 0.073, top - r * 0.053, r * 0.146, r * 0.12, gold, glow, ruby);
        this.light(a, top, r * 0.24, '#55ffe699');
        this.oval(a, top, r * 0.032, r * 0.032, snow);
      }
      this.rect(x - r * 0.15, top - r * 1.26, r * 0.3, r * 0.04, glow);
    }
    // Front sill, brass instrument and two blinking marker lamps.
    const y = Math.min(h - oy - 58, Math.max(48, (h - oy) * 0.34));
    c.save();
    c.translate(0, round(y));
    this.polygon(ink, -ox, 44, -90, 7, 0, 0, 90, 7, ox, 44, ox, 220, -ox, 220);
    this.polygon('#b3344b', -ox, 48, -90, 10, 0, 3, 90, 10, ox, 48, ox, 220, -ox, 220);
    this.band(-93, 9, 186, 42, '#096582', '#43dfcf', '#142547');
    for (const sign of [-1, 1]) {
      this.window(68 * sign, 25, 8, horn < 1 || Math.floor(t * 2) % 2 === 0);
      for (let j = 0; j < 4; j++) this.rect((32 + j * 6) * sign, 18, 3, 16, ink);
    }
    this.oval(0, 21, 24, 24, ink);
    this.oval(0, 21, 21, 21, gold);
    this.oval(0, 21, 18, 18, '#17254a');
    this.driver(0, 20);
    c.restore();
  }

  draw(
    scene: Scene,
    time: number,
    i: number,
    stage: number,
    distance: number,
    horn: number,
    quiet: boolean,
    cabin: boolean,
    approach = false,
  ) {
    const { canvas, c } = this,
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const unit = Math.min(w / 342, h / 292, 2.6);
    const width = Math.ceil(w / unit),
      height = Math.ceil(h / unit);
    if (canvas.width !== width * 2 || canvas.height !== height * 2) {
      canvas.width = width * 2;
      canvas.height = height * 2;
    }
    this.w = width;
    this.h = height;
    this.ox = floor(width / 2);
    this.oy = floor(height * 0.53);
    this.t = quiet ? 1 : performance.now() / 1000;
    c.imageSmoothingEnabled = false;
    c.setTransform(2, 0, 0, 2, this.ox * 2, this.oy * 2);
    if (scene === 'port' || scene === 'load' || scene === 'cargo') this.harbor(scene, time, i);
    else if (scene === 'ride' && cabin) this.windshield(distance, horn, quiet);
    else this.works(scene, time, stage, distance, horn, quiet, approach);
    const shade = c.createLinearGradient(0, -this.oy, 0, height - this.oy);
    shade.addColorStop(0, '#050827ad');
    shade.addColorStop(0.32, '#05082700');
    shade.addColorStop(0.7, '#040a2400');
    shade.addColorStop(1, '#040622dd');
    this.rect(-this.ox, -this.oy, width, height, shade);
  }
}
