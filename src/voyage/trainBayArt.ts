import { DockArt } from './subseaArt';
import { parts, tone, type Pair, type AssemblyPart as Part } from './trainParts';

const W = 352,
  H = 204,
  axle = 116;
const ink = '#0a1330',
  brass = '#e79440',
  gold = '#ffc861',
  pale = '#fff3b5',
  mint = '#79ffef';
const { round, floor, sin, cos, PI } = Math;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => {
  const s = clamp(v);
  return s * s * (3 - 2 * s);
};
const noise = (i: number) => {
  const n = sin(i * 893.236 + 1.3) * 3998.1;
  return n - floor(n);
};
type Ctx = CanvasRenderingContext2D;
type Layer = 'cars' | 'cab' | 'wheels';
const surface = () => {
  const c = document.createElement('canvas');
  c.width = 2 * W;
  c.height = 2 * H;
  return c;
};
function pen(c: Ctx) {
  function box(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.fillRect(round(x), round(y), round(w), round(h));
  }
  function beam(x: number, y: number, u: number, v: number, color: string, thick = 1) {
    const n = Math.max(1, Math.abs(u - x), Math.abs(v - y));
    for (let i = 0; i <= n; i++) box(x + ((u - x) * i) / n, y + ((v - y) * i) / n, thick, thick, color);
  }
  function spark(x: number, y: number, r: number, color: string) {
    box(x - r, y, 2 * r + 1, 1, color);
    box(x, y - r, 1, 2 * r + 1, color);
    box(x, y, 1, 1, '#fff');
  }
  function plate(x: number, y: number, w: number, h: number, col: string, light: string, shade: string) {
    box(x - 1, y - 1, w + 2, h + 2, ink);
    box(x, y, w, h, col);
    box(x, y, w, 1, light);
    box(x, y + h - 2, w, 2, shade);
    box(x, y, 1, h - 1, light);
  }
  return { box, beam, spark, plate };
}
type Pen = ReturnType<typeof pen>;

// A fixed industrial bay, with a second, flooded plane behind the glass.
// Both are cached. Only bubbles, the hoist and moving parts need frame work.
function backdrop(sea: boolean) {
  const layer = surface(),
    c = layer.getContext('2d')!;
  c.scale(2, 2);
  const { box, beam } = pen(c);
  box(0, 0, W, H, '#0e1739');
  if (sea) {
    const blues = [
      '#69f1f0',
      '#29cde6',
      '#1cb2d8',
      '#1399ca',
      '#177eb7',
      '#1266ab',
      '#155698',
      '#134985',
      '#133872',
      '#102d5d',
      '#0f244d',
    ];
    for (let y = 0; y < H; y++) {
      const i = Math.min(blues.length - 1, Math.max(0, (y - 12) / 15));
      box(0, y, W, 1, blues[floor(i)]);
      for (let x = 0; x < W; x += 3) if (noise(y * 586 + x) < i % 1) box(x, y, 3, 1, blues[Math.ceil(i)]);
    }
    for (let j = 0; j < 19; j++) {
      const x = noise(j) * 435,
        w = 2 + noise(j + 19) * 27;
      for (let y = 10; y < 155; y++) box(x - y * 0.63, y, w + y * 0.08, 1, '#baffe915');
    }
    for (let i = 0; i < 115; i++) box(noise(i + 61) * W, noise(i * 5) * 20 + 16, 1 + noise(-i) * 18, 1, '#c7fffc74');
    for (let i = 0; i < 430; i++) box(noise(i) * W, noise(-i) * H, i % 7 === 0 ? 2 : 1, 1, '#b0fafa75');
    for (let i = 0; i < 38; i++) {
      const x = round(noise(i * 8) * W),
        y = 110 + round(noise(i * 13) * 70);
      const col = i % 2 ? '#144679' : '#144071';
      box(x, y, 12, H - y, col);
      box(x - 4, y + 7, 19, H - y - 7, col);
      for (let k = 0; k < 5; k++) beam(x + 3, y + 7, x + k * 5 - 7, y - 10 - noise(k + i) * 13, col, 2);
    }
    for (let i = 0; i < 58; i++) {
      const x = round(noise(i + 107) * W),
        h = round(13 + noise(i) * 32 + (Math.abs(x - 175) > 142 ? 36 : 0));
      const col = ['#17647a', '#228ea2', '#144469', '#2db3ac'][i % 4];
      for (let j = 0; j < h; j++) {
        const q = x + sin(j * 0.16 + i) * 3;
        box(q, 193 - j, 2, 2, col);
        if (j % 8 === 0) beam(q, 193 - j, q + (j % 16 === 0 ? -6 : 6), 187 - j, col, 2);
      }
    }
    for (const [x, y] of [
      [9, 177],
      [29, 192],
      [311, 195],
      [336, 179],
      [157, 199],
    ]) {
      for (let i = 0; i < 7; i++) {
        const a = x + (i - 3) * 4,
          b = y - 12 - noise(i + x) * 24;
        beam(x, y, a, b, '#9b3970', 4);
        beam(a, b, a, b - 6, '#ff796e', 3);
        box(a, b - 7, 3, 2, '#ffcca0');
      }
    }
  } else {
    for (let y = 14; y < H; y += 11) box(0, y, W, 1, '#203458');
    for (let x = 0; x < W; x += 11) box(x, 0, 1, H, '#1b3157');
    for (let x = 0; x < W; x += 44)
      for (let y = 14; y < H; y += 44) {
        box(x - 2, y, 5, 1, '#42618b');
        box(x, y - 2, 1, 5, '#42618b');
      }
    for (let i = 0; i < 50; i++) {
      const x = round(noise(i) * W),
        y = 151 + round(noise(i + 32) * 46);
      box(x, y, 14, H - y, '#0a1734');
      box(x + 2, y + 3, 2, 3, '#435892');
      box(x + 6, y + 3, 2, 3, '#435892');
    }
  }
  return layer;
}
function fish(p: Pen, x: number, y: number, s: number, orange: boolean) {
  const { box } = p;
  const col = orange ? '#fc8a44' : '#76eadc';
  for (let j = -3; j <= 3; j++) {
    const n = 3 - Math.abs(j);
    box(x + s * -3, y + j, (6 + n) * s, 1, col);
    box(x - 7 * s, y + j, Math.max(1, n + 1) * s, 1, col);
  }
  box(x - s, y - 3, 2 * s, 7, orange ? '#fff5c8' : '#45abcf');
  box(x + s * 3, y - 1, s, 2, ink);
  box(x + s, y - 3, s * 3, 1, pale);
}
function workshop(p: Pen) {
  const { plate, box, beam } = p;
  for (const x of [0, W - 11]) {
    plate(x, 1, 11, H - 3, '#25345a', '#526694', ink);
    box(x + 2, 0, 3, H, '#142445');
    box(x + 6, 0, 1, H, '#8095b9');
    for (let y = 12; y < H; y += 39) {
      plate(x - 1, y, 13, 14, '#3c527f', '#88abcf', '#152747');
      box(x + 3, y + 3, 6, 6, ink);
      box(x + 4, y + 4, 4, 3, mint);
    }
  }
  for (const y of [0, 191]) {
    plate(0, y, W, 13, '#24375e', '#5f80a1', '#101633');
    for (let x = 1; x < W; x += 23) {
      box(x, y + 2, 21, 8, '#101b3b');
      beam(x, y + 2, x + 9, y + 8, '#42567b', 2);
      beam(x + 9, y + 8, x + 18, y + 2, '#42567b', 2);
    }
    for (const x of [14, 94, 231, 311]) {
      plate(x, y + 2, 27, 8, '#415886', '#7395ad', '#182a46');
      box(x + 3, y + 3, 21, 3, pale);
    }
  }
  box(12, 14, 328, 1, '#ffba67');
  box(12, 15, 328, 2, ink);
  for (const x of [1, W - 21])
    for (const y of [0, H - 21]) {
      plate(x, y, 20, 21, '#374975', '#667daa', '#182741');
      box(x + 2, y + 4, 16, 10, ink);
      for (let j = 0; j < 2; j++) beam(x + 2 + j * 7, y + 11, x + 6 + j * 7, y + 5, gold, 3);
      box(x + 3, y + 16, 2, 2, '#a5c6e6');
      box(x + 15, y + 16, 2, 2, '#a5c6e6');
    }
}
function tunnel(p: Pen) {
  const { box, beam } = p;
  for (let k = 0; k < 28; k++) {
    const w = round(26 - Math.sqrt(26 * 26 - (26 - k) ** 2));
    box(18 + w, 49 + k, 316 - 2 * w, 1, '#15386cae');
  }
  box(18, 77, 316, 81, '#0a315ca5');
  for (let i = 0; i < 4; i++) {
    const col = ['#092243', '#1d4873', '#7fe8ee', '#bcffff'][i];
    for (const x of [19, 333]) {
      const s = x < 100 ? 1 : -1;
      for (let j = 0; j < 27; j++) {
        const k = round((26 - i) * (1 - Math.sin((j * PI) / 52))),
          h = round((26 - i) * (1 - Math.cos((j * PI) / 52)));
        box(x + s * (k + i), 49 + i + h, 2, 2, col);
      }
      box(x + s * i, 75, 1, 82, col);
    }
    box(45, 49 + i, 262, 1, col);
  }
  for (const x of [72, 140, 208, 276]) {
    beam(x, 55, x - 44, 123, '#87ffff24', 10);
    beam(x + 16, 55, x - 26, 122, '#a9fefa30', 3);
  }
  box(21, 150, 311, 8, '#206b95');
  box(21, 154, 311, 2, '#8ff7e1');
  box(36, 58, 280, 1, '#87e6fb99');
  for (const x of [51, 112, 173, 234, 295]) {
    box(x, 53, 10, 4, '#1c5981');
    box(x + 1, 54, 7, 2, '#9be8fc');
    box(x + 1, 54, 3, 1, '#efffff');
  }
}
function timber(p: Pen, index: number) {
  const { box, beam, plate } = p;
  const x = 27 + index * 54;
  for (const k of [-1, 1]) {
    beam(x, 188, x + k * 19, 163, '#572c41', 5);
    beam(x, 188, x + k * 19, 163, '#b65a31', 3);
  }
  plate(x - 2, 159, 10, 32, '#a65335', '#ef9650', '#65334a');
  box(x + 2, 162, 2, 25, '#74383b');
  box(x - 1, 170, 8, 2, '#ffc065');
  plate(x - 10, 159, 26, 6, '#c77a41', '#ffd681', '#863732');
}
function rails(p: Pen, steel: boolean) {
  const { plate, box } = p;
  for (let j = 0; j < 2; j++) {
    const y = 149 + j * 8;
    plate(13, y, 327, 6, steel ? '#697e9f' : '#dd793d', steel ? '#ccf9fc' : '#ffdb86', steel ? '#34415f' : '#783745');
    for (let x = 18; x < 335; x += 18) {
      box(x, y + 2, 10, 1, steel ? '#95abc6' : '#a75536');
      box(x + 13, y + 1, 2, 2, ink);
      box(x + 13, y + 1, 2, 1, '#fff2c1');
    }
  }
  for (let x = 15; x < 334; x += 18) plate(x, 153, 9, 5, '#874733', '#f8a65d', '#56293a');
}
function seal(p: Pen, x: number) {
  const { plate, box } = p;
  plate(x, 57, 8, 99, '#47293e', '#f89064', '#2a1941');
  box(x + 2, 59, 2, 93, '#ff7347');
  box(x + 5, 60, 1, 92, '#ffcd75');
  for (const y of [57, 145]) plate(x - 2, y, 12, 9, '#ffae55', pale, '#a5482d');
}
function rib(p: Pen, x: number) {
  const { plate, box, beam } = p;
  const s = x < 100 ? 1 : -1;
  plate(x, 62, 11, 94, '#3073a4', '#94e9fa', '#123a68');
  box(x + 6, 66, 3, 87, '#214373');
  beam(x + 3, 67, x + 3 + s * 20, 47, ink, 7);
  beam(x + 4, 68, x + 4 + s * 20, 48, '#81cbec', 4);
  for (const y of [65, 89, 132]) {
    plate(x - 3, y, 17, 9, '#548ab3', '#b1ebf0', '#265681');
    box(x + 4, y + 2, 3, 3, pale);
  }
}
function power(p: Pen, on: number) {
  const { box, beam, plate, spark } = p;
  box(31, 43, 288, 3, ink);
  box(32, 44, round(286 * on), 1, gold);
  for (const x of [56, 111, 168, 274]) {
    plate(x, 35, 12, 10, '#49527b', '#9dafe5', '#1b305b');
    box(x + 3, 38, 6, 3, on > (x - 32) / 286 ? pale : ink);
    if (on > (x - 32) / 286) spark(x + 5, 40, 2, pale);
  }
  for (const s of [-1, 1]) {
    beam(216, 58, 216 + s * 11, 51, ink, 3);
    beam(216 + s * 11, 51, 216, 45, ink, 3);
    beam(216, 58, 216 + s * 11, 51, brass);
    beam(216 + s * 11, 51, 216, 45, gold);
  }
  plate(203, 43, 28, 4, brass, pale, '#703243');
  if (on < 1) spark(32 + on * 286, 44, 6, '#fff');
}

// A suspended letter is lowered onto its socket. The part moves independently
// of the hoist, then snaps to exactly the same coordinates as its blueprint.
function hoist(c: Ctx, p: Pen, piece: Part, t: number) {
  const [tx, ty] = piece.pin;
  const { plate, box, beam, spark } = p;
  const x = round(176 + (tx - 176) * ease(t / 0.32));
  const y = round(40 + (ty - 40) * ease((t - 0.21) / 0.4) * (1 - ease((t - 0.65) / 0.28)));
  const claw = round(8 * ease((t - 0.49) / 0.12));
  box(x - 5, 20, 2, y - 29, ink);
  box(x + 4, 20, 2, y - 29, ink);
  box(x - 5, 20, 1, y - 29, '#a1d8f0');
  box(x + 4, 20, 1, y - 29, '#a1d8f0');
  plate(x - 20, 9, 41, 13, brass, pale, '#963d40');
  for (let i = -15; i <= 12; i += 7) beam(x + i, 17, x + i + 4, 12, '#48304a', 3);
  plate(x - 9, y - 17, 19, 6, '#678eab', '#a3faff', '#284061');
  for (const s of [-1, 1]) {
    beam(x + s * 8, y - 14, x + s * (14 + claw), y - 8, ink, 4);
    beam(x + s * 8, y - 14, x + s * (14 + claw), y - 8, gold, 2);
    box(x + s * (14 + claw), y - 8, 3, 10, ink);
    box(x + s * (14 + claw), y - 8, 2, 8, brass);
  }
  if (t < 0.61) {
    plate(x - 12, y - 12, 25, 25, '#20204b', '#fff694', '#6056aa');
    box(x - 12, y + 11, 25, 1, gold);
    box(x + 12, y - 12, 1, 24, gold);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 18px Galmuri11,sans-serif';
    c.fillStyle = tone(piece);
    c.fillText(piece.pair[0], x + 0.5, y + 0.5);
    spark(x + 11, y - 10, 2 + round(sin(33 * t)), pale);
  }
  const g = clamp((t - 0.61) / 0.37);
  if (g > 0 && g < 1) {
    for (let i = 0; i < 28; i++) {
      const a = i * 2.39,
        d = 5 + g * (15 + noise(i) * 35);
      spark(tx + d * cos(a), ty + d * sin(a) + g * g * 15, round((1 - g) * (i % 4)), [pale, mint, '#ffa34f', '#fff'][i % 4]);
    }
    if (g < 0.45) spark(tx, ty, round(15 * (1 - g / 0.45)), '#fff');
  }
}

function sprite(layer: Layer, lit: boolean, angle = 0) {
  const surfacePart = surface();
  const art = new DockArt(surfacePart, true),
    c = surfacePart.getContext('2d')!;
  c.scale(2, 2);
  c.translate(W / 2, axle);
  c.imageSmoothingEnabled = false;
  art.trainLayer(layer, lit, angle);
  return surfacePart;
}
// Trace the exterior silhouette once from the real rolling stock.
function stencil(src: HTMLCanvasElement) {
  const { width: w, height: h } = src;
  const canvas = surface(),
    c = canvas.getContext('2d')!;
  const a = src.getContext('2d')!.getImageData(0, 0, w, h).data;
  const image = c.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const k = i * 4;
    if (a[k + 3] < 128) continue;
    const edge = !a[k + 3 - 12] || !a[k + 3 + 12] || !a[k + 3 - w * 12] || !a[k + 3 + w * 12];
    const stripe = ((i % w) + floor(i / w)) % 15 < 3;
    image.data.set(edge ? [102, 206, 244, 195] : stripe ? [51, 112, 163, 171] : [11, 33, 72, 183], k);
  }
  c.putImageData(image, 0, 0);
  return canvas;
}

export class BayArt {
  private c: Ctx;
  private p: Pen;
  private dark = backdrop(false);
  private sea = backdrop(true);
  private cars = sprite('cars', false);
  private windows = sprite('cars', true);
  private cab = sprite('cab', false);
  private lit = sprite('cab', true);
  private wheel = sprite('wheels', false);
  private ghosts = [this.cars, this.cab, this.wheel].map(stencil);
  private motor: DockArt;
  constructor(canvas: HTMLCanvasElement) {
    canvas.width = W * 2;
    canvas.height = H * 2;
    this.c = canvas.getContext('2d', { alpha: false })!;
    this.c.scale(2, 2);
    this.c.imageSmoothingEnabled = false;
    this.p = pen(this.c);
    this.motor = new DockArt(canvas);
  }
  draw(items: readonly Part[], piece: Part | undefined, t: number, now: number, steel: boolean) {
    const c = this.c,
      p = this.p,
      { box, beam, plate } = p;
    const placed = new Set(items.map((i) => i.pair));
    const at = (id: Pair) => (!placed.has(id) ? 0 : piece?.pair === id ? ease((t - 0.26) / 0.36) : 1);
    const layer = (name: Pair, draw: (n: number) => void) => {
      const n = at(name);
      if (n > 0) draw(n);
    };
    const paint = (image: HTMLCanvasElement, x = 0, y = 0) => c.drawImage(image, round(x), round(y), W, H);
    paint(this.dark);
    layer('수水', (n) => {
      const surfaceY = round(H * (1 - n));
      c.save();
      c.beginPath();
      c.rect(0, surfaceY, W, H);
      c.clip();
      paint(this.sea);
      for (let i = 0; i < 28; i++) {
        const x = round(noise(i * 34 + 1) * W + sin(now + i) * 2),
          y = 185 - ((noise(i) * 164 + now * (5 + (i % 7))) % 164);
        if (i % 4 === 0) {
          box(x - 1, y - 1, 2, 1, '#cbffff');
          box(x - 2, y, 1, 2, '#78f0f4');
          box(x, y + 1, 1, 1, '#eaffff');
        } else box(x, y, 1, 1, mint);
      }
      for (let j = 0; j < 12; j++) {
        const s = j % 3 === 1 ? -1 : 1;
        const x = (j * 37 + now * (5 + (j % 5)) + 370) % 370;
        fish(p, s === 1 ? x : W - x, 24 + ((j * 7) % 19) + sin(now + j) * 2, s, j % 3 !== 0);
      }
      if (n < 1) for (let x = 0; x < W; x += 3) box(x, surfaceY + sin(x / 7) * 2, 3, 3, '#cfffff');
      c.restore();
    });
    layer('중中', (n) => {
      c.save();
      c.beginPath();
      c.rect(176 - 174 * n, 0, 348 * n, H);
      c.clip();
      tunnel(p);
      c.restore();
    });
    layer('목木', (n) => {
      for (let i = 0; i < 6; i++) {
        c.save();
        c.translate(0, round(50 * (1 - clamp(n * 1.8 - 0.16 * i))));
        timber(p, i);
        c.restore();
      }
    });
    layer('재材', (n) => {
      c.save();
      c.translate(-round(W * (1 - n)), 0);
      rails(p, steel);
      c.restore();
    });
    const electric = at('전電');
    layer('전電', (n) => power(p, n));
    // Open slots remain faint and unlit regardless of collection order.
    if (!at('재材')) for (let x = 13; x < 335; x += 9) box(x, 154, 6, 1, '#79bcf4');
    for (const [i, id] of (['열列', '차車', '력力'] as const).entries()) if (at(id) < 1) paint(this.ghosts[i]);
    const energized = electric > 0.75;
    layer('력力', (n) => {
      c.save();
      c.translate(0, round(65 * (1 - n)));
      if (energized || n < 1) {
        c.translate(176, axle);
        this.motor.trainLayer('wheels', false, energized ? now * 2.7 : n * PI * 2);
      } else paint(this.wheel);
      c.restore();
    });
    layer('열列', (n) => {
      const x = -round(190 * (1 - n));
      plate(x + 160, 125, 38, 5, '#667ba2', '#d4e3f7', '#2c2941');
      paint(energized ? this.windows : this.cars, x);
      for (const a of [72, 149]) {
        const u = a + x;
        beam(u - 10, 104, u - 4, 98, '#8bffff', 1);
        box(u + 4, 103, 4, 3, '#ffb83e');
        box(u + 7, 102, 2, 2, pale);
        box(u + 2, 102, 2, 5, '#f07642');
        box(u + 8, 103, 1, 1, ink);
      }
    });
    layer('차車', (n) => paint(energized ? this.lit : this.cab, 0, -105 * (1 - n)));
    layer('압壓', (n) => {
      const dx = round(57 * (1 - n));
      rib(p, 24 - dx);
      rib(p, 318 + dx);
      for (const x of [48, 107, 175, 243, 301]) {
        const h = round(27 * (1 - n));
        plate(x - 5, 47 - h, 11, 12, '#3e6e92', '#a9efff', '#122644');
        box(x - 1, 50 - h, 3, 3, '#b4deed');
      }
    });
    layer('방防', (n) => {
      c.save();
      c.beginPath();
      c.rect(0, 52, W, 110 * n);
      c.clip();
      seal(p, 15);
      seal(p, 330);
      c.restore();
      if (at('수水'))
        for (const x of [12, 339]) {
          const y = 64 + ((now * 17 + x) % 78);
          box(x, y, 2, 4, '#ecffff');
          box(x - 1, y + 2, 4, 2, '#56eaff');
        }
    });
    rig(c, p, items.length === parts.length, piece, placed, t, now);
  }
}

export function constructionRig(c: Ctx) {
  const p = pen(c);
  return (complete: boolean, piece: Part | undefined, placed: ReadonlySet<string>, t: number, now: number) =>
    rig(c, p, complete, piece, placed, t, now);
}
function rig(c: Ctx, p: Pen, complete: boolean, piece: Part | undefined, placed: ReadonlySet<string>, t: number, now: number) {
  const { box, plate, spark } = p;
  workshop(p);
  if (piece && !placed.has(piece.pair)) {
    // Touching an empty socket points to the part without awarding it.
    const [x, y] = piece.pin;
    const r = 17 + round(2 * sin(now * 3));
    for (const dx of [-1, 1])
      for (const dy of [-1, 1]) {
        box(x + r * dx, y + dy * r, -7 * dx, 2, gold);
        box(x + r * dx, y + dy * r, 2, -7 * dy, gold);
      }
    plate(x - 11, y - 11, 23, 23, '#192449', '#7fe1ef', '#36558d');
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 17px Galmuri11,sans-serif';
    c.fillStyle = tone(piece);
    c.fillText(piece.pair[0], x + 0.5, y + 0.5);
  } else if (piece && t < 1) hoist(c, p, piece, t);
  if (complete && t > 0.65) {
    for (let i = 0; i < 8; i++) {
      const r = round(Math.max(0, 3 * sin(i * 3 + now * 2)));
      if (r) spark(40 + 38 * i, 60 + (i % 3) * 14, r, pale);
    }
  }
}
