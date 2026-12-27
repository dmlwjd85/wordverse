import { tint } from './ui';
import { activityNow, studyFrame, cancelStudy } from './activity';
import { moving } from './motion';
import type { Earned } from './expedition';
import { dictionaryEntries } from './malbitFeed';
import { byLetter, type Sense } from './lexicon';
import type { Word } from './words';
import {
  branches,
  framing,
  overlaps,
  project,
  routesFrom,
  type Route,
  type Box,
  type Point,
  type View,
} from './universe';

const tau = Math.PI * 2,
  cos = Math.cos,
  sin = Math.sin;
type C = CanvasRenderingContext2D;
const shades = ['#59caff', '#ffc170', '#64ffe3', '#c792ff', '#ff84d0', '#77afff', '#f2dfff'];
const rand = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
function dot(c: C, x: number, y: number, r: number, col: string) {
  if (r < 0.95) {
    c.fillStyle = col;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    return;
  }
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
export const art = Array.from(
  { length: 7 },
  (_, i) => import.meta.env.BASE_URL + 'space/p' + i + '.webp',
);
// Positions come from the same dictionary as the network, computed by Vite.
declare const __SKY_LAYOUT__: {
  letters: string[];
  links: [number, number][];
  cloud: [number, number, number][];
};
const { letters, links, cloud: positions } = __SKY_LAYOUT__;

const brightness = letters.map((letter) =>
  Math.min(1, Math.sqrt(byLetter.get(letter)!.reduce((sum, s) => sum + s.links.length, 0) / 12)),
);
export const appearance = { dust: 100, haze: 0.92, type: 1, lines: true };
export class Sky {
  canvas: HTMLCanvasElement;
  c: C;
  base = document.createElement('canvas');
  private images: HTMLImageElement[] = [];
  private pendingPaint = 0;
  private repaint() {
    if (this.pendingPaint || this.backdrop) return;
    this.pendingPaint = studyFrame(() => {
      this.pendingPaint = 0;
      if (!this.backdrop) this.paint();
    });
  }
  private texture(idx: number) {
    if (!this.images[idx]) {
      const image = new Image();
      image.onload = () => this.repaint();
      image.src = art[idx];
      this.images[idx] = image;
    }
    return this.images[idx];
  }
  w = 0;
  h = 0;
  yaw = 0.23;
  pitch = -0.22;
  overview = false;
  backdrop = true;
  phase = 1;
  select = 0;
  frame = 0;
  focus: View = { x: 0, y: 0, r: 1 };
  sites: View[] = [];

  private backgroundButtons: HTMLButtonElement[] = [];
  action: (id: string, route?: Route) => void;
  constructor(canvas: HTMLCanvasElement, action: (id: string, route?: Route) => void) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d')!;
    this.action = action;
    // A child can start a drag on a letter as well as in empty space.
    // Capture on the canvas only after a clear drag, leaving taps as clicks.
    const world = canvas.parentElement!;
    let drag: { id: number; x: number; y: number; a: number; b: number } | null = null;
    world.addEventListener('pointerdown', (e) => {
      if (
        this.backdrop ||
        !e.isPrimary ||
        e.button !== 0 ||
        !(e.target instanceof Element) ||
        !e.target.closest('.space, .stars .star')
      )
        return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: this.yaw, b: this.pitch };
    });
    world.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId || !e.buttons) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) < 7 && !canvas.hasPointerCapture(e.pointerId)) return;
      canvas.setPointerCapture(e.pointerId);
      this.hover = '';
      this.distant = undefined;
      this.yaw = drag.a + dx * 0.007;
      this.pitch = drag.b - dy * 0.007;
      this.repaint();
    });
    const stop = (e: PointerEvent) => {
      if (drag?.id === e.pointerId) drag = null;
    };
    world.addEventListener('pointerup', stop);
    world.addEventListener('pointercancel', stop);
    canvas.onlostpointercapture = stop;
  }
  resize() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (!w || !h) return;
    const d = Math.min(1.75, devicePixelRatio || 1, Math.sqrt(2400000 / (w * h)));
    if (
      this.w === w &&
      this.h === h &&
      this.canvas.width === Math.round(w * d) &&
      this.canvas.height === Math.round(h * d)
    )
      return;
    this.w = w;
    this.h = h;
    for (const c of [this.canvas, this.base]) {
      c.width = Math.round(w * d);
      c.height = Math.round(h * d);
      c.getContext('2d')!.setTransform(d, 0, 0, d, 0, 0);
    }
    this.points = [];
    this.bake();
    if (this.backdrop) this.paint();
  }
  bake() {
    const w = this.w,
      h = this.h,
      c = this.base.getContext('2d')!,
      random = rand(777);
    c.globalCompositeOperation = 'lighter';
    const area = Math.min(w * h, 780000);
    for (let i = 0; i < (area * 0.0045 * appearance.dust) / 100; i++) {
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
    for (let i = 0; i < (0.006 * area * appearance.dust) / 100; i++) {
      const x = random() * w,
        t = x / w,
        y =
          h * (0.82 - 0.68 * t - 0.064 * sin(t * 7 + 2) + (random() + random() + random() - 1.5) * 0.146);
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
  private layout = framing(0, 0, false);
  private pinned = new Map<string, View>();
  private blocked: Box[] = [];
  private points: Point[] = [];
  private distant?: HTMLCanvasElement;
  private selected = '';
  private routes: Route[] = [];
  private satellites: ReturnType<typeof branches>['next'] = [];
  private hover = '';
  private origin?: Point;
  private main?: HTMLElement;

  mystery: View = { x: 0, y: 0, r: 0 };

  private learned?: Earned;
  private starColors = new Map<string, string>();
  private skySenses = new Map<string, Sense>();
  private buttonSenses = new WeakMap<HTMLButtonElement, Sense>();
  private visible = new Set<string>();
  arrange(s: Sense, previous?: Word, learned?: Earned) {
    this.learned = learned;
    this.starColors.clear();
    this.skySenses.clear();
    this.visible = learned ? learned.letters : new Set(letters.filter((ch) => byLetter.has(ch)));
    if (learned) {
      for (const star of learned.stars) {
        if (this.skySenses.has(star.char)) continue;
        this.skySenses.set(star.char, star);
      }
    } else {
      // Keep the original 365-day coordinates stable. Place extra dictionary
      // sounds on an outer shell, without inventing any word connections.
      for (const [key, entry] of dictionaryEntries()) {
        const ch = key[0];
        if (entry.grade === 1) this.starColors.set(ch, entry.color);
        if (this.visible.has(ch)) continue;
        this.visible.add(ch);
        if (letters.includes(ch)) continue;
        const n = ch.charCodeAt(0),
          z = ((n * 0.754877666) % 1) * 2 - 1;
        const radius = Math.sqrt(1 - z * z) * 0.78;
        letters.push(ch);
        positions.push([cos(n * 2.4) * radius, sin(n * 2.4) * radius, z * 0.78]);
        brightness.push(0.45);
      }
    }
    const world = this.canvas.parentElement!;
    const layout = framing(this.w, this.h, !!world.dataset.scenery);
    this.layout = layout;
    this.distant = undefined;
    this.focus = layout.focus;
    this.mystery = layout.mystery;
    this.routes = routesFrom(s, previous, learned?.rows);
    const count = !learned && s.id === '수나무' ? 3 : this.routes.length;
    const { sites, next, blocked } = branches(layout, s, this.routes, count, learned?.rows);
    this.sites = sites;
    this.satellites = next;
    this.blocked = this.overview ? [] : blocked;
    this.pinned.clear();
    this.hover = '';
    if (layout.scene) {
      world.style.setProperty('--scene-width', layout.scene.halfWidth * 2 + 'px');
      world.style.setProperty('--scene-x', layout.scene.x + 'px');
      world.style.setProperty('--scene-y', layout.scene.y + 'px');
    }
    if (!this.overview) {
      sites.forEach((v, i) => {
        const route = this.routes[i];
        if (route) this.pinned.set(route.to.char, v);
      });
      for (const { route, view } of next) this.pinned.set(route.to.char, view);
      this.pinned.set(s.char, this.focus);
    }
    return { routes: this.routes, next };
  }
  mount(layer: HTMLElement, s: Sense) {
    this.main = layer.querySelector<HTMLElement>('.focus') ?? undefined;
    const id = this.overview ? '' : s.char;
    this.origin = this.selected !== id ? this.points[letters.indexOf(id)] : undefined;
    this.selected = id;
    // One pool for visible labels. Unlabelled points are rendered on the
    // canvas only, regardless of the number of connections they carry.
    const limit = this.overview ? 110 : this.layout.phone ? 22 : 56;
    this.backgroundButtons = Array.from({ length: limit }, () => {
      const b = document.createElement('button');
      b.className = 'star smallstar cursor-interaction';
      b.hidden = true;
      b.onclick = () => {
        const ch = b.textContent!;
        this.action(ch, this.overview ? undefined : this.routes.find((r) => r.to.char === ch));
      };
      layer.append(b);
      return b;
    });
    for (const el of Array.from(layer.querySelectorAll<HTMLButtonElement>('.star'))) {
      const highlight = (active: boolean) => {
        const glyph = el.querySelector('.glyph')?.textContent ?? el.textContent!;
        this.hover = active ? glyph : '';
        this.repaint();
      };
      el.onpointerenter = (e) => {
        if (e.pointerType === 'mouse') highlight(true);
      };
      el.onpointerleave = () => highlight(false);
      el.onfocus = () => highlight(true);
      el.onblur = () => highlight(false);
    }
    cancelStudy(this.frame);
    this.phase = 1;
    if (this.origin) this.burst();
    else this.paint();
  }
  private net(c: C) {
    const all = this.overview,
      { w, phone, top, bottom, scene } = this.layout;
    const pts = project(positions, this.layout, this.yaw, this.pitch, all);
    for (const [letter, v] of this.pinned) {
      const p = pts[letters.indexOf(letter)];
      p.x = v.x;
      p.y = v.y;
    }
    this.points = pts;
    const taken = this.blocked.slice();
    const order = pts.map((_, i) => i).sort((a, b) => pts[b].depth - pts[a].depth);
    const labels = new Set<number>();
    let shown = 0;
    for (const i of order) {
      if (shown === this.backgroundButtons.length) break;
      const p = pts[i],
        ch = letters[i];
      if (!this.visible.has(ch) || this.pinned.has(ch)) continue;
      const room = phone ? 22 : all ? 25 : 30;
      const box = { x: p.x, y: p.y, halfWidth: room, halfHeight: phone ? 22 : 25 };
      if (
        p.x < 23 ||
        p.x > w - 23 ||
        p.y < top + 22 ||
        p.y > bottom - 17 ||
        taken.some((a) => overlaps(a, box))
      )
        continue;
      const b = this.backgroundButtons[shown++];
      const route = !all && this.routes.find((r) => r.to.char === ch);
      const size = Math.round((phone ? 12 : 13) + p.depth ** 2 * (phone ? 10 : 15) + (all ? 3 : 0));
      // Buttons are recycled as the sky moves. The same sound can now
      // refer to another meaning without changing the visible text.
      const sense = route ? route.to : this.skySenses.get(ch);
      if (b.textContent !== ch || this.buttonSenses.get(b) !== sense) {
        b.textContent = ch;
        b.setAttribute('aria-label', (route ? route.word[0] + ' · ' : '') + ch + ' 별로 이동');
        b.title = route ? route.word[0] : ch + ' 별';
      }
      if (sense) {
        if (this.buttonSenses.get(b) !== sense) {
          tint(b, sense.rank, ch + sense.root);
          this.buttonSenses.set(b, sense);
        }
      } else {
        if (this.buttonSenses.delete(b)) tint(b, 0);
        b.style.color = this.starColors.get(ch) ?? '';
      }
      b.style.fontSize = size + 'px';
      b.style.left = p.x + 'px';
      b.style.top = p.y + 'px';
      b.style.opacity = String(Math.min(1, (all ? 0.61 : 0.46) + 0.53 * p.depth));
      b.hidden = false;
      taken.push(box);
      labels.add(i);
    }
    for (let i = shown; i < this.backgroundButtons.length; i++) this.backgroundButtons[i].hidden = true;
    c.save();
    if (scene) {
      c.beginPath();
      c.rect(0, 0, w, this.h);
      c.roundRect(
        scene.x - scene.halfWidth,
        scene.y - scene.halfHeight,
        scene.halfWidth * 2,
        scene.halfHeight * 2,
        phone ? 14 : 24,
      );
      c.clip('evenodd');
    }
    c.globalCompositeOperation = 'lighter';
    const hover = letters.indexOf(this.hover);
    const current = letters.indexOf(this.selected);
    if (appearance.lines)
      for (const [i, j] of links) {
        if (this.learned && !this.learned.edges.has(letters[i] + letters[j])) continue;
        const a = pts[i],
          b = pts[j],
          depth = (a.depth + b.depth) / 2;
        const active = i === hover || j === hover;
        const close = i === current || j === current;
        const branch = this.pinned.has(letters[i]) || this.pinned.has(letters[j]);
        const known = close && this.routes.some((r) => r.to.char === letters[i === current ? j : i]);
        if (close && (!known || this.phase < 1)) continue;
        c.globalAlpha = active
          ? 0.73
          : known
            ? 0.42
            : (all ? 0.17 : branch ? 0.09 : 0.12) + depth * (all ? 0.32 : 0.21);
        c.strokeStyle = active ? '#fff1a6' : known ? '#9feaff' : i % 3 === 0 ? '#bc98ff' : '#77bbff';
        c.lineWidth = active ? 1.7 : known ? 1.2 : 0.48 + 0.57 * depth;
        c.beginPath();
        c.moveTo(a.x, a.y);
        if (i === j) c.arc(a.x + 15, a.y - 10, 18, 0, tau);
        else c.lineTo(b.x, b.y);
        c.stroke();
      }
    for (const [i, p] of pts.entries()) {
      if (!this.visible.has(letters[i]) || this.pinned.has(letters[i])) continue;
      const size = (0.46 + 0.95 * p.depth) * (0.65 + 0.72 * brightness[i]);
      const col = i % 3 ? '#72bdff' : '#c6a6ff';
      c.globalAlpha = 0.48 + p.depth * 0.48;
      if (labels.has(i)) {
        const r = (phone ? 9 : 11) + p.depth ** 2 * (phone ? 7 : 10);
        glow(c, p.x, p.y, r * 1.85, col, 0.67);
        c.globalCompositeOperation = 'source-over';
        dot(c, p.x, p.y, r, '#0b194add');
        c.lineWidth = 0.7 + 0.5 * p.depth;
        c.strokeStyle = hover === i ? '#fff4b4' : col + 'bd';
        c.stroke();
        c.globalCompositeOperation = 'lighter';
        if (p.depth > 0.55) glint(c, p.x - r * 0.66, p.y - r * 0.74, r * 0.45, col);
      } else {
        glow(c, p.x, p.y, 13 * size, col, 0.61);
        if (size > 1.03) glint(c, p.x, p.y, 9 * size, col);
        dot(c, p.x, p.y, 1.75 * size, '#e5f3ff');
      }
    }
    if (!all)
      for (const { from, view } of this.satellites) {
        c.globalAlpha = 0.89;
        c.lineWidth = 1.45;
        c.strokeStyle = '#a0cfff';
        c.beginPath();
        c.moveTo(from.x, from.y);
        c.lineTo(view.x, view.y);
        c.stroke();
        glow(c, view.x, view.y, view.r * 2, '#84baff', 0.8);
        c.globalCompositeOperation = 'source-over';
        dot(c, view.x, view.y, view.r, '#0b1d48');
        c.strokeStyle = '#b6e7ff';
        c.stroke();
        c.globalCompositeOperation = 'lighter';
        glint(c, view.x - view.r * 0.7, view.y - view.r * 0.7, view.r * 0.62, '#b5dcff');
      }
    c.restore();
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
    const texture = this.texture(idx);
    if (texture.naturalWidth) c.drawImage(texture, -r, -r, 2 * r, 2 * r);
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
    if (this.backdrop) {
      cancelStudy(this.frame);
      this.phase = 1;
      this.points = [];
      this.distant = undefined;
      c.drawImage(this.base, 0, 0, this.w, this.h);
      return;
    }
    c.globalAlpha = 0.55;
    c.drawImage(this.base, 0, 0, this.w, this.h);
    c.globalAlpha = 1;
    const f = this.focus;
    const t = this.origin ? (1 - this.phase) ** 3 : 0;
    const x = ((this.origin?.x ?? f.x) - f.x) * t,
      y = ((this.origin?.y ?? f.y) - f.y) * t;
    const center = { x: f.x + x, y: f.y + y, r: f.r * (1 - 0.7 * t) };
    if (this.main) {
      this.main.style.translate = t ? x + 'px ' + y + 'px' : '';
      this.main.style.scale = t ? String(1 - 0.7 * t) : '';
    }
    // During a short flight the far stars stay still. Project them once,
    // then release the temporary canvas as soon as the planet arrives.
    if (this.phase < 1) {
      if (!this.distant) {
        const layer = document.createElement('canvas');
        layer.width = this.canvas.width;
        layer.height = this.canvas.height;
        const ctx = layer.getContext('2d')!;
        ctx.setTransform(c.getTransform());
        this.net(ctx);
        this.distant = layer;
      }
      c.drawImage(this.distant, 0, 0, this.w, this.h);
    } else {
      this.distant = undefined;
      this.net(c);
    }
    if (!this.overview) {
      const themes = [1, 2, 3, 4, 5, 0];
      c.globalCompositeOperation = 'lighter';
      this.sites.forEach((b, i) => this.filament(center, b, i, shades[themes[i]]));
      this.sites.forEach((b, i) => this.planet(b, themes[i]));
      if (!this.learned) this.planet(this.mystery, 6);
      this.planet(center, this.select, true);
    }
    c.globalCompositeOperation = 'source-over';
  }
  private burst() {
    if (!moving()) {
      this.phase = 1;
      this.paint();
      return;
    }
    const start = activityNow();
    const pulse = (now: number) => {
      this.phase = moving() ? Math.min(1, Math.max(0, (now - start) / 560)) : 1;
      this.paint();
      if (this.phase < 1) this.frame = studyFrame(pulse);
    };
    pulse(start);
  }
}
