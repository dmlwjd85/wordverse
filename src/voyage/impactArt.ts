import type { Style, Face, impactFor } from './impact';
import { make, tint } from '../ui';
import { clamp } from './steer';
import './impact.css';

type Hit = ReturnType<typeof impactFor>;
const { cos, sin, round: r, PI } = Math;
const dark = '#211738',
  white = '#fff9dd',
  pink = '#fd7287',
  gold = '#ffd447';
// Seven-dot motifs scatter out of the contact point. Each is drawn in its own palette.
const motif: Record<Style, number[]> = {
  splash: [8, 8, 28, 62, 126, 126, 60],
  frost: [42, 28, 42, 127, 42, 28, 42],
  flame: [4, 12, 44, 62, 127, 119, 62],
  bolt: [14, 28, 56, 126, 14, 28, 24],
  leaf: [0, 63, 61, 59, 55, 30, 32],
  petals: [28, 28, 119, 107, 119, 28, 28],
  notes: [31, 25, 17, 17, 55, 119, 102],
  heart: [54, 127, 127, 127, 62, 28, 8],
  air: [6, 1, 126, 0, 62, 1, 6],
  count: [28, 60, 12, 12, 12, 12, 63],
  book: [119, 93, 119, 93, 119, 127, 8],
  rock: [0, 28, 62, 127, 127, 126, 0],
  orbit: [8, 28, 127, 62, 62, 119, 65],
  sleep: [0, 127, 6, 12, 24, 48, 127],
  tool: [42, 119, 62, 119, 62, 119, 42],
  chime: [8, 28, 28, 62, 62, 127, 8],
  time: [62, 73, 73, 79, 65, 65, 62],
};
const digits = [motif.count, [62, 99, 3, 14, 56, 96, 127], [62, 99, 3, 30, 3, 99, 62]];
type G = CanvasRenderingContext2D;
function dot(g: G, x: number, y: number, w: number, h: number, c: string) {
  g.fillStyle = c;
  g.fillRect(r(x), r(y), w, h);
}
// Reuse each 9×9 pixel stamp across the portrait and the moving spray.
const stamps = new Map<string, HTMLCanvasElement>();
function mark(g: G, x: number, y: number, style: Style, color: string, i: number) {
  const variant = style === 'count' ? i % 3 : 0;
  const key = style + variant + color;
  let stamp = stamps.get(key);
  if (!stamp) {
    stamp = document.createElement('canvas');
    stamp.width = stamp.height = 9;
    stampShape(stamp.getContext('2d')!, style === 'count' ? digits[variant] : motif[style], color);
    if (stamps.size >= 32) stamps.delete(stamps.keys().next().value!);
    stamps.set(key, stamp);
  }
  g.drawImage(stamp, r(x) - 4, r(y) - 4);
}
function stampShape(g: G, rows: number[], color: string) {
  for (const pass of [0, 1])
    for (let y0 = 0; y0 < 7; y0++)
      for (let x0 = 0; x0 < 7; x0++) {
        if (!(rows[y0] & (64 >> x0))) continue;
        if (pass === 0) dot(g, x0, y0, 3, 3, dark);
        else dot(g, x0 + 1, y0 + 1, 1, 1, x0 + y0 < 4 ? white : color);
      }
}
function disk(g: G, x: number, y: number, rx: number, ry: number, color: string) {
  for (let j = -ry; j <= ry; j++) {
    const a = r(rx * Math.sqrt(1 - (j / (ry + 0.25)) ** 2));
    dot(g, x - a, y + j, 2 * a + 1, 1, color);
  }
}
function portrait(g: G, t: number, h: Hit) {
  g.clearRect(0, 0, 48, 48);
  const sleep = h.style === 'sleep',
    hurt = t < 1.3,
    wob = t < 0.5 ? sin(t * 36) * (1 - 2 * t) : 0;
  const x = 24 + r(wob * 2),
    y = 26 + r(Math.abs(wob) * 3 + sin(t * 4) * 1.5);
  const base = h.accent;
  disk(g, x, y, 18, 17, dark);
  disk(g, x, y, 16, 15, '#584783');
  disk(g, x - 1, y - 1, 15, 14, base);
  disk(g, x - 2, y - 4, 13, 10, '#ffffff55');
  dot(g, x - 9, y - 10, 6, 2, white);
  dot(g, x - 11, y - 8, 3, 2, white);
  dot(g, x + 10, y - 7, 3, 2, '#3c235444');
  dot(g, x + 10, y + 6, 2, 2, '#3c235444');
  // Bright little bump, then a sticking plaster and a relieved smile.
  if (hurt && !sleep) {
    disk(g, x + 4, y - 14, 6, 5, dark);
    disk(g, x + 4, y - 14, 5, 4, pink);
    dot(g, x + 2, y - 17, 4, 2, white);
  } else if (!sleep) {
    for (let j = -5; j <= 5; j++) {
      const k = y - 14 + r(j * 0.42);
      dot(g, x + 4 + j, k - 2, 1, 6, dark);
      if (Math.abs(j) !== 5) dot(g, x + 4 + j, k - 1, 1, 4, Math.abs(j) <= 1 ? white : '#ffab6d');
    }
  }
  for (const s of [-1, 1]) {
    const X = x + s * 7;
    dot(g, X - 3, y + 3, 6, 3, pink);
    if (sleep) {
      dot(g, X - 3, y, 7, 2, dark);
    } else if (hurt) {
      for (let j = -2; j <= 2; j++) dot(g, X - 1 + s * (Math.abs(j) - 1) * 2, y + j - 2, 3, 2, dark);
      if (t > 0.16 && s === (h.seed % 2 ? 1 : -1)) {
        const dy = y + 5 + r((t * 7) % 6);
        disk(g, X + 3 * s, dy, 2, 3, '#1f5bb2');
        disk(g, X + 3 * s, dy, 1, 2, '#95ffff');
      }
    } else {
      dot(g, X - 3, y - 1, 7, 2, dark);
      dot(g, X - 1, y - 3, 3, 2, dark);
    }
  }
  if (sleep || hurt) {
    disk(g, x, y + 5, sleep ? 2 : 3, 3, dark);
    dot(g, x - 1, y + 6, 3, 2, pink);
  } else {
    dot(g, x - 3, y + 4, 7, 2, dark);
    dot(g, x - 2, y + 6, 5, 1, dark);
  }
  if (!sleep && hurt)
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + (PI * 2 * i) / 3;
      mark(g, 23 + 18 * cos(a), 7 + 3 * sin(a), i === 0 ? h.style : 'orbit', i === 0 ? h.accent : gold, i);
    }
  else mark(g, 40, 8 + sin(t * 4) * 2, sleep ? 'sleep' : 'heart', sleep ? base : pink, 0);
}
function spray(g: G, t: number, h: Hit, strong: boolean) {
  g.clearRect(0, 0, 112, 112);
  const f = Math.min(1, t / 1.05),
    n = strong ? 11 : 7;
  const travel = 1 - (1 - f) ** 3;
  if (t < 0.32)
    for (let i = 0; i < 40; i++) {
      const a = (PI * i) / 20,
        dist = 6 + 78 * t;
      dot(g, 55 + cos(a) * dist, 55 + sin(a) * dist, 2, 2, i % 2 ? white : h.accent);
    }
  for (let i = 0; i < n; i++) {
    const a = (2 * PI * i) / n + (h.seed % 23),
      dist = 8 + (23 + ((i * 13 + h.seed) % 16)) * travel;
    const speed =
      h.style === 'flame' || h.style === 'air' || h.style === 'notes' || h.style === 'sleep'
        ? -10
        : h.style === 'splash' || h.style === 'rock'
          ? 16
          : 6;
    let x = 56 + dist * cos(a),
      y = 56 + dist * sin(a) + f * f * speed;
    if (h.style === 'splash' || h.style === 'rock') y -= 15 * travel;
    if (h.style === 'bolt') x += cos(i + t * 40) * 3;
    if (h.style === 'leaf' || h.style === 'petals' || h.style === 'frost') x += sin(i + t * 9) * 6;
    if (h.style === 'count') y -= 6 * Math.abs(sin(f * 8 + i));
    if (f < 0.62 + (i / n) * 0.36) mark(g, x, y, h.style, i % 3 === 0 ? white : h.accent, i);
  }
}

// Reused, non-interactive overlays. Animation runs in the voyage's own frame loop.
export class PlanetReply {
  private card: HTMLElement;
  private portrait: G;
  private spray: G;
  private name: HTMLElement;
  private line: HTMLElement;
  private hit?: Hit;
  private at = 0;
  private drawn = -1;
  private strong = false;
  private reduced = false;
  constructor(root: HTMLElement) {
    const canvas = (p: HTMLElement, name: string, width: number) => {
      const c = make(p, 'canvas', name) as HTMLCanvasElement;
      c.width = c.height = width;
      c.setAttribute('aria-hidden', 'true');
      return c.getContext('2d')!;
    };
    this.spray = canvas(root, 'voy-impact', 112);
    this.card = make(root, 'div', 'voy-ouch');
    this.card.setAttribute('role', 'status');
    this.card.setAttribute('aria-atomic', 'true');
    this.portrait = canvas(this.card, 'ouch-face', 48);
    const copy = make(this.card, 'div', 'ouch-copy');
    this.name = make(copy, 'div', 'ouch-name');
    this.line = make(copy, 'div', 'ouch-line');
    this.clear();
  }
  show(char: string, face: Face | undefined, hit: Hit, t: number, strong: boolean, reduced: boolean) {
    this.hit = hit;
    this.at = t;
    this.strong = strong;
    this.reduced = reduced;
    this.drawn = -1;
    this.card.hidden = false;
    this.card.style.setProperty('--impact', hit.accent);
    this.card.dataset.kind = hit.style;
    this.spray.canvas.hidden = reduced;
    this.spray.canvas.classList.toggle('hard', strong);
    this.name.replaceChildren();
    const marker = make(this.name, 'b', '', char);
    if (face?.rank !== undefined) tint(marker, face.rank, char + (face.root ?? ''));
    else marker.style.color = face?.color ?? hit.accent;
    if (face) this.name.prepend(face.gloss + ' ');
    this.name.append(face ? ' 행성' : ' · 꿈나라');
    this.line.textContent = hit.text;
  }
  clear() {
    this.hit = undefined;
    this.card.hidden = true;
    this.spray.canvas.hidden = true;
  }
  get active() {
    return !!this.hit;
  }
  draw(t: number, x: number, y: number) {
    if (!this.hit) return;
    const age = t - this.at,
      frame = Math.floor(age * 18);
    if (age > 2.65) {
      this.clear();
      return;
    }
    if (frame === this.drawn) return;
    const fresh = this.drawn < 0;
    this.drawn = frame;
    this.card.style.opacity = String(clamp((2.65 - age) * 5, 0, 1));
    if (!this.reduced || fresh) portrait(this.portrait, this.reduced ? 0.84 : age, this.hit);
    if (age > 1.05) this.spray.canvas.hidden = true;
    if (!this.spray.canvas.hidden) {
      this.spray.canvas.style.transform = `translate3d(${r(x)}px,${r(y)}px,0)`;
      spray(this.spray, age, this.hit, this.strong);
    }
  }
}
