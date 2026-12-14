import { moving } from './motion';
import { byLetter } from './lexicon';
import { words } from './words';

const tau = Math.PI * 2,
  cos = Math.cos,
  sin = Math.sin;
type C = CanvasRenderingContext2D;
type P = { x: number; y: number };
type Star = P & { z: number };
type View = P & { r: number };
const shades = ['#59caff', '#ffc170', '#64ffe3', '#c792ff', '#ff84d0', '#77afff', '#f2dfff'];
const rand = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
function dot(c: C, x: number, y: number, r: number, col: string) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = col;
  c.fill();
}
function glow(c: C, x: number, y: number, r: number, col: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(0.23, col + '6f');
  g.addColorStop(0.64, col + '12');
  g.addColorStop(1, col + '00');
  c.save();
  c.globalAlpha *= alpha;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}
function glint(c: C, x: number, y: number, r: number, col: string) {
  c.save();
  c.translate(x, y);
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    const l = r * (i % 2 ? 1 : 0.8);
    const g = c.createLinearGradient(0, 0, l, 0);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, col);
    g.addColorStop(1, col + '00');
    c.beginPath();
    c.moveTo(0, -r * 0.12);
    c.quadraticCurveTo(0.1 * r, -0.015 * r, l, 0);
    c.quadraticCurveTo(0.1 * r, 0.015 * r, 0, r * 0.12);
    c.fillStyle = g;
    c.fill();
  }
  c.restore();
}
export function logo(cv: HTMLCanvasElement) {
  const c = cv.getContext('2d')!;
  c.translate(64, 64);
  c.rotate(-0.49);
  glow(c, 0, 0, 65, '#7bc6ff', 0.38);
  const g = c.createLinearGradient(-58, 0, 58, 0);
  g.addColorStop(0, '#86e4ff');
  g.addColorStop(0.52, '#b2acff');
  g.addColorStop(1, '#ffe0a1');
  c.beginPath();
  c.ellipse(0, 2, 61, 21, 0, 0, tau);
  c.strokeStyle = g;
  c.lineWidth = 4;
  c.stroke();
  c.rotate(0.61);
  c.beginPath();
  c.moveTo(0, -56);
  for (let j = 0; j < 4; j++) {
    c.bezierCurveTo(2, -16, 10, -7, 42, 0);
    c.rotate(Math.PI / 2);
  }
  c.fillStyle = g;
  c.fill();
  glint(c, 32, -32, 20, '#ffdc8b');
  dot(c, 32, -32, 6, '#ffe099');
}
export const art = Array.from({ length: 7 }, (_, i) => import.meta.env.BASE_URL + 'space/p' + i + '.webp');
const letters = Array.from(byLetter.keys());
const links = [...new Set(words.map((w) => w[0]))].map((w) => [
  letters.indexOf(w[0]),
  letters.indexOf(w[1]),
]);
function cluster() {
  const rnd = rand(7822),
    v = letters.map(() => ({ x: rnd() * 2 - 1, y: rnd() * 2 - 1, z: rnd() * 2 - 1 }));
  for (let t = 0; t < 125; t++) {
    const f = v.map((p) => ({ x: -p.x * 0.14, y: -p.y * 0.14, z: -p.z * 0.14 }));
    function spring(i: number, j: number, join = false) {
      const a = v[i],
        b = v[j],
        x = a.x - b.x,
        y = a.y - b.y,
        z = a.z - b.z;
      const d = Math.hypot(x, y, z) + 0.01;
      const k = join ? ((0.25 - d) / d) * 0.65 : 0.019 / (d * d * d);
      f[i].x += x * k;
      f[i].y += y * k;
      f[i].z += z * k;
      f[j].x -= x * k;
      f[j].y -= y * k;
      f[j].z -= z * k;
    }
    v.forEach((_, i) => {
      for (let j = 0; j < i; j++) spring(i, j);
    });
    links.forEach(([a, b]) => spring(a, b, true));
    v.forEach((p, i) => {
      p.x += f[i].x * 0.12;
      p.y += f[i].y * 0.12;
      p.z += f[i].z * 0.12;
    });
  }
  const far = Math.max(...v.map((p) => Math.hypot(p.x, p.y, p.z)));
  return v.map((p) => ({ x: p.x / far, y: p.y / far, z: p.z / far }));
}
const cloud = cluster();
function rotate(p: Star, a: number, b: number) {
  const x = p.x * cos(a) + p.z * sin(a),
    z = p.z * cos(a) - p.x * sin(a);
  return { x, y: p.y * cos(b) - z * sin(b), z: p.y * sin(b) + z * cos(b) };
}

export const appearance = { dust: 100, haze: 0.92, type: 1, lines: true };
export class Sky {
  canvas: HTMLCanvasElement;
  c: C;
  base = document.createElement('canvas');
  images = art.map((src) => {
    const im = new Image();
    im.src = src;
    im.onload = () => this.paint();
    return im;
  });
  w = 0;
  h = 0;
  yaw = 0.23;
  pitch = -0.22;
  overview = false;
  backdrop = false;
  phase = 1;
  select = 0;
  frame = 0;
  focus: View = { x: 0, y: 0, r: 1 };
  sites: View[] = [];
  connected = 3;
  backgroundButtons: HTMLButtonElement[] = [];
  action: (id: string) => void;
  constructor(canvas: HTMLCanvasElement, action: (id: string) => void) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d')!;
    this.action = action;
    let drag: { x: number; y: number; a: number; b: number } | null = null;
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, a: this.yaw, b: this.pitch };
    };
    canvas.onpointermove = (e) => {
      if (!drag) return;
      this.yaw = drag.a + (e.clientX - drag.x) * 0.007;
      this.pitch = drag.b + (drag.y - e.clientY) * 0.007;
      this.paint();
    };
    canvas.onlostpointercapture = () => {
      drag = null;
    };
  }
  resize() {
    const w = (this.w = this.canvas.clientWidth),
      h = (this.h = this.canvas.clientHeight);
    if (!w || !h) return;
    const d = Math.min(2, devicePixelRatio || 1);
    for (const c of [this.canvas, this.base]) {
      c.width = Math.round(w * d);
      c.height = Math.round(h * d);
      c.getContext('2d')!.setTransform(d, 0, 0, d, 0, 0);
    }
    const compact = w <= 590,
      center = (h + (compact ? 112 : 80) - (compact ? 115 : 155)) / 2;
    const r = Math.max(48, Math.min(w * 0.104, (h - 210) * 0.191, 116));
    this.focus = { x: w / 2, y: center, r };
    const dx = Math.min(w * 0.293, 354),
      dy = Math.min((h - (compact ? 215 : 209)) * 0.27, 193);
    this.sites = [
      [-0.91, -1.1, 0.49],
      [0.99, -0.92, 0.445],
      [-1.03, 0.8, 0.432],
      [0.87, 0.94, 0.435],
    ].map(([x, y, k]) => ({
      x: w / 2 + dx * x,
      y: center + dy * y,
      r: Math.max(compact ? 25 : 30, r * k),
    }));
    this.bake();
    this.paint();
  }
  bake() {
    const w = this.w,
      h = this.h,
      c = this.base.getContext('2d')!,
      random = rand(777);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (w * h * 0.008 * appearance.dust) / 100; i++) {
      const x = random() * w,
        y = random() * h,
        z = random() ** 9;
      const color = ['#d4e3ff', '#fff2d0', '#bdd6ff', '#a2adff'][i % 4];
      c.globalAlpha = (0.22 + random() * 0.77) * (0.42 + 0.58 * Math.min(1, Math.min(y, h - y) / 100));
      dot(c, x, y, 0.18 + random() * 0.35 + z * 0.72, color);
      if (z > 0.8) {
        glow(c, x, y, 3 + z * 6, '#9aaaff', 0.4);
        if (random() < 0.2) glint(c, x, y, random() * 10 + 4, color);
      }
    }
    for (let i = 0; i < (0.012 * w * h * appearance.dust) / 100; i++) {
      const x = random() * w,
        t = x / w,
        y = h * (0.82 - 0.68 * t - 0.064 * sin(t * 7 + 2) + (random() + random() + random() - 1.5) * 0.146);
      c.globalAlpha = 0.12 + random() * 0.57;
      dot(c, x, y, 0.21 + random() ** 5 * 0.54, i % 3 ? '#bdb6ff' : '#9edcff');
    }
    for (const [x, y, l] of [
      [0.13, 0.22, 75],
      [0.86, 0.2, 129],
      [0.72, 0.69, 59],
    ]) {
      const sx = x * w,
        sy = y * h;
      const g = c.createLinearGradient(sx, sy, sx + l, sy - l * 0.4);
      g.addColorStop(0, '#d8edff');
      g.addColorStop(0.2, '#aacfff82');
      g.addColorStop(1, '#9785ff00');
      c.globalAlpha = 0.78;
      c.strokeStyle = g;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(sx + l, sy - l * 0.4);
      c.stroke();
      glow(c, sx, sy, 9, '#7eb7fe', 0.66);
      dot(c, sx, sy, 1.45, '#ffffff');
    }
    c.globalAlpha = 1;
  }
  mount(layer: HTMLElement) {
    this.backgroundButtons = letters.map((ch) => {
      const b = document.createElement('button');
      b.className = 'star smallstar cursor-interaction' + (this.overview ? ' galaxy' : '');
      b.textContent = ch;
      b.setAttribute('aria-label', ch + ' 별로 이동');
      b.onclick = () => this.action(ch);
      layer.append(b);
      return b;
    });
  }
  net() {
    const c = this.c,
      w = this.w,
      h = this.h,
      center = this.focus,
      all = this.overview,
      compact = w <= 590;
    const pts = cloud.map((p) => {
      const v = rotate(p, this.yaw, this.pitch);
      const f = 3 / (3 - v.z);
      return {
        x: w * 0.5 + v.x * f * w * (all ? 0.46 : 0.69),
        y: center.y + v.y * f * (h - 177) * (all ? 0.48 : 0.65),
        z: v.z,
        f,
      };
    });
    c.globalCompositeOperation = 'lighter';
    if (appearance.lines)
      for (const [i, j] of links) {
        const a = pts[i],
          b = pts[j];
        c.globalAlpha = (all ? 0.42 : 0.2) * Math.min(1, (a.f + b.f) / 2);
        c.lineWidth = Math.min(1.1, a.f * 0.72);
        c.strokeStyle = i % 3 === 0 ? '#ba9aff' : '#74b5ff';
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.stroke();
      }
    const taken: P[] = [];
    const order = pts.map((_, i) => i).sort((a, b) => pts[b].z - pts[a].z);
    let shown = 0;
    for (const i of order) {
      const p = pts[i],
        b = this.backgroundButtons[i];
      const bright = Math.min(
        1,
        Math.sqrt(byLetter.get(letters[i])!.reduce((a, s) => a + s.links.length, 0) / 12),
      );
      const size = p.f * (0.53 + 0.94 * bright);
      const safe =
        p.x > 25 && p.x < w - 25 && p.y > (compact ? 138 : 107) && p.y < h - (compact ? 145 : 166);
      const label =
        shown < (all ? 60 : compact ? 4 : 14) &&
        safe &&
        !(p.x < 210 && p.y < (compact ? 163 : 149)) &&
        !taken.some(
          (a) => Math.abs(p.x - a.x) < (all ? 48 : 78) && Math.abs(p.y - a.y) < (all ? 49 : 62),
        ) &&
        (all ||
          (![center, ...this.sites].some(
            (a) => Math.hypot(a.x - p.x, a.y + 12 - p.y) < a.r + (compact ? 47 : 67),
          ) &&
            Math.abs(p.x - w / 2) > center.r + 41));
      if (b) {
        b.hidden = !label;
        if (label) {
          b.style.left = p.x + 'px';
          b.style.top = p.y + 9 + 'px';
          b.style.opacity = String(all ? 0.95 : Math.min(0.91, 0.48 + size * 0.21));
          taken.push(p);
          shown++;
        }
      }
      c.globalAlpha = Math.min(1, (all ? 0.91 : 0.63) * p.f);
      const col = i % 3 ? '#75adff' : '#b594ff';
      glow(c, p.x, p.y, 20 * size, col, 0.61);
      if (size > 0.77 || label) glint(c, p.x, p.y, 12 * size, col);
      dot(c, p.x, p.y, 1.78 * size, '#e5f3ff');
    }
    c.globalAlpha = 1;
  }
  filament(a: View, b: View, i: number, tone: string) {
    const c = this.c,
      dx = b.x - a.x,
      dy = b.y - a.y;
    const rnd = rand(848 + i * 989),
      bend = i % 2 ? -1 : 1;
    const midX = a.x + dx * 0.55,
      midY = a.y + dy * 0.54 + bend * 18;
    const g = c.createLinearGradient(a.x, a.y, b.x, b.y);
    g.addColorStop(0, '#4abfff');
    g.addColorStop(0.54, '#d7ddff');
    g.addColorStop(1, tone);
    for (let j = 0; j < 7; j++) {
      c.strokeStyle = g;
      c.lineWidth = j === 0 ? 4 : j === 1 ? 1.5 : 0.65;
      c.globalAlpha = j === 0 ? 0.13 : j === 1 ? 0.87 : 0.29;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.quadraticCurveTo(midX, midY + (j < 2 ? 0 : rnd() * 54 - 27), b.x, b.y);
      c.stroke();
    }
    for (let k = 0; k < 100; k++) {
      const u = rnd(),
        t = 1 - u,
        x = a.x * t * t + 2 * t * u * midX + b.x * u * u,
        y = a.y * t * t + 2 * t * u * midY + b.y * u * u;
      c.globalAlpha = rnd() * 0.84;
      dot(c, x, y + Math.pow(rnd(), 2) * (rnd() - 0.5) * 36, rnd() * 0.94 + 0.15, tone);
    }
    if (this.phase < 1) {
      const u = this.phase,
        t = 1 - u,
        x = a.x * t * t + 2 * t * u * midX + b.x * u * u,
        y = a.y * t * t + 2 * t * u * midY + b.y * u * u;
      c.globalAlpha = 0.95;
      glow(c, x, y, 32, tone, 0.9);
      glint(c, x, y, 24, '#ffffff');
    }
    c.globalAlpha = 1;
  }
  planet(v: View, idx: number, big = false) {
    const c = this.c,
      r = v.r,
      col = shades[idx];
    c.save();
    c.translate(v.x, v.y);
    c.globalCompositeOperation = 'lighter';
    glow(c, 0, 0, r * 2.61, col, big ? 0.48 : 0.33);
    glow(c, 0, 0, r * 1.59, col, 0.76);
    const ring = big || idx === 3;
    const band = (top: boolean) => {
      c.save();
      c.rotate(big ? -0.285 : 0.34);
      const rnd = rand(71);
      for (let j = 0; j < 7; j++) {
        c.lineWidth = j === 0 ? 1.45 : j === 1 ? 4 : 0.55;
        c.globalAlpha = j === 0 ? 0.75 : j === 1 ? 0.11 : 0.24;
        c.strokeStyle = j % 2 ? col : '#e5eaff';
        c.beginPath();
        c.ellipse(
          0,
          0,
          r * (1.54 + 0.046 * j),
          r * ((big ? 0.652 : 0.49) + 0.018 * j),
          0,
          top ? 0 : Math.PI,
          top ? Math.PI : tau,
        );
        c.stroke();
      }
      for (let j = 0; j < 340; j++) {
        const a = rnd() * Math.PI + (top ? 0 : Math.PI),
          t = rnd() * 0.42;
        c.globalAlpha = rnd() * 0.82;
        dot(
          c,
          r * (1.46 + t) * cos(a),
          r * ((big ? 0.62 : 0.46) + t * 0.38) * sin(a),
          rnd() * 0.9 + 0.15,
          '#c4e7ff',
        );
      }
      c.globalAlpha = 1;
      if (top && big) {
        glint(c, -1.49 * r, 0.258 * r, 0.18 * r, '#f9f0df');
        glint(c, 1.69 * r, 0.08 * r, 0.12 * r, col);
      }
      c.restore();
    };
    if (ring) band(false);
    c.globalCompositeOperation = 'source-over';
    if (this.images[idx].naturalWidth) c.drawImage(this.images[idx], -r, -r, 2 * r, 2 * r);
    else dot(c, 0, 0, r, '#142449');
    c.globalCompositeOperation = 'lighter';
    if (ring) band(true);
    const a = idx % 2 ? -0.84 : -2.21,
      sx = cos(a) * r,
      sy = sin(a) * r;
    glow(c, sx, sy, r * 0.36, col, 0.8);
    glint(c, sx, sy, r * 0.32, '#fffaff');
    c.restore();
  }
  paint() {
    if (!this.w || !this.h) return;
    const c = this.c;
    c.clearRect(0, 0, this.w, this.h);
    const hasPlace = this.canvas.parentElement?.dataset.place === 'map';
    if (!hasPlace) c.drawImage(this.base, 0, 0, this.w, this.h);
    if (this.backdrop) return;
    if (!hasPlace) this.net();
    if (!this.overview) {
      const themes = [1, 2, 3, 6];
      this.sites.forEach((b, i) => {
        if (i < this.connected || i === 3) this.filament(this.focus, b, i, shades[themes[i]]);
      });
      this.sites.forEach((b, i) => this.planet(b, themes[i]));
      this.planet(this.focus, this.select, true);
    }
    c.globalCompositeOperation = 'source-over';
  }
  burst() {
    cancelAnimationFrame(this.frame);
    if (!moving()) {
      this.phase = 1;
      this.paint();
      return;
    }
    const start = performance.now();
    const pulse = (now: number) => {
      this.phase = Math.min(1, (now - start) / 460);
      this.paint();
      if (this.phase < 1) this.frame = requestAnimationFrame(pulse);
    };
    pulse(start);
  }
}
