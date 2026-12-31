// 96 × 72 공방 모형. 모든 획은 정수 격자에 한 칸씩 채운다.
const ink = '#0a102e',
  w = '#fff9dc',
  gold = '#ffcb47',
  honey = '#fff19c',
  red = '#ff6446',
  rose = '#fb83be',
  pink = '#b64a91',
  wine = '#92364c',
  wood = '#b6663e',
  sand = '#ffa951',
  purple = '#925cdb',
  berry = '#583998',
  navy = '#21357a',
  blue = '#347ad3',
  sea = '#137185',
  sky = '#62cffe',
  mint = '#5ff1d7',
  ice = '#bcfaff',
  jade = '#18866b',
  green = '#65d762',
  lime = '#c7f674',
  steel = '#859fc7',
  metal = '#435989';
const { round: R, sin: S, cos: C, PI } = Math;
const tau = 2 * PI;
export function pixelModel(parent: HTMLElement, id: string, width: number) {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 72;
  c.style.width = width + 'px';
  c.className = 'kit-pixel';
  c.style.imageRendering = 'pixelated';
  c.style.maxWidth = '100%';
  c.setAttribute('aria-hidden', 'true');
  parent.append(c);
  paint(c, id, 0, false);
  return c;
}
const active = new WeakMap<HTMLCanvasElement, number>();
export function runModel(c: HTMLCanvasElement, id: string, assemble = false) {
  const old = active.get(c);
  if (old) cancelAnimationFrame(old);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    paint(c, id, 0.5, true);
    return;
  }
  const start = performance.now();
  let frame = -1;
  function tick(t: number) {
    if (!c.isConnected) return;
    const n = Math.max(0, Math.min(60, Math.floor((t - start) / 50)));
    if (n !== frame) {
      frame = n;
      const f = assemble ? Math.max(0, (n - 15) / 45) : n / 60;
      paint(c, id, f, true);
      if (assemble && n < 15) {
        // 아래부터 12개 조각이 튕기며 끼워진다. 같은 프레임을 옮겨 퍼즐 경계의 번짐을 막는다.
        const ctx = c.getContext('2d')!,
          pic = ctx.getImageData(0, 0, 96, 72);
        ctx.clearRect(0, 0, 96, 72);
        for (let j = 2; j >= 0; j--)
          for (let i = 0; i < 4; i++) {
            const d = Math.max(0, Math.min(1, (n - (2 - j) * 2 - ((i * 3 + j) % 4)) / 7));
            const dx = R((i - 1.5) * 28 * (1 - d) ** 2),
              dy = R((j - 1) * 26 * (1 - d) ** 2) - R(3 * S(2 * PI * d));
            ctx.putImageData(pic, dx, dy, 24 * i, 24 * j, 24, 24);
            if (d > 0.65 && d < 1) {
              ctx.fillStyle = (j + i) % 2 ? mint : honey;
              ctx.fillRect(24 * i + 10, 24 * j + 9, 5, 1);
              ctx.fillRect(24 * i + 12, 24 * j + 7, 1, 5);
            }
          }
      }
    }
    if (n < 60) active.set(c, requestAnimationFrame(tick));
    else active.delete(c);
  }
  active.set(c, requestAnimationFrame(tick));
}

function paint(canvas: HTMLCanvasElement, id: string, t: number, on: boolean) {
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.clearRect(0, 0, 96, 72);
  const a = t * tau,
    pulse = S(t * PI),
    b = R(S(a) * 3),
    u = R(12 * pulse);
  const box = (x: number, y: number, dx: number, dy: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(R(x), R(y), R(dx), R(dy));
  };
  const line = (x: number, y: number, X: number, Y: number, c: string, k = 1) => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(X - x), Math.abs(Y - y))));
    for (let i = 0; i <= n; i++) box(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, k, k, c);
  };
  const oval = (x: number, y: number, r: number, h: number, c: string) => {
    for (let j = -h; j <= h; j++) {
      const d = R(r * Math.sqrt(1 - (j / (h + 0.3)) ** 2));
      box(x - d, y + j, 2 * d + 1, 1, c);
    }
  };
  const poly = (c: string, ...pts: number[]) => {
    const ys = pts.filter((_, i) => i % 2);
    for (let y = R(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i += 2) {
        const j = (i + 2) % pts.length,
          Y = pts[i + 1],
          Z = pts[j + 1];
        if (Y > y !== Z > y) xs.push(R(pts[i] + ((pts[j] - pts[i]) * (y - Y)) / (Z - Y)));
      }
      xs.sort((x, y) => x - y);
      for (let i = 0; i + 1 < xs.length; i += 2) box(xs[i], y, xs[i + 1] - xs[i] + 1, 1, c);
    }
  };
  const panel = (x: number, y: number, dx: number, dy: number, c: string, d = metal) => {
    box(x - 1, y - 1, dx + 2, dy + 2, ink);
    box(x, y, dx, dy, d);
    box(x, y, dx - 2, dy - 2, c);
    box(x, y, dx - 2, 1, w);
    box(x, y, 1, dy - 2, w);
  };
  const ball = (x: number, y: number, r: number, c: string, d = navy) => {
    oval(x, y, r + 1, r + 1, ink);
    oval(x, y, r, r, d);
    oval(x - 1, y - 1, r - 1, r - 1, c);
    box(x - R(r / 2), y - R(r / 2), Math.max(1, R(r / 2)), Math.max(1, R(r / 4)), w);
  };
  const star = (x: number, y: number, c = honey, r = 3) => {
    box(x - r, y, 2 * r + 1, 1, c);
    box(x, y - r, 1, 2 * r + 1, c);
    box(x - 1, y - 1, 3, 3, c);
    box(x, y, 1, 1, w);
  };
  const base = () => {
    panel(13, 56, 70, 7, steel);
    panel(19, 62, 10, 4, gold, wood);
    panel(67, 62, 10, 4, gold, wood);
    for (let i = 0; i < 8; i++) box(19 + i * 8, 59, 3, 2, metal);
  };
  const water = (y = 55) => {
    oval(48, y + 5, 40, 6, navy);
    oval(48, y + 3, 41, 5, blue);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 6; i++)
        box(11 + 12 * i + j * 2 + (j % 2 ? b : -b), y + j * 3, 6 + (i % 3), 1, j === 0 ? ice : sky);
  };
  const planet = (x: number, y: number, r: number) => {
    ball(x, y, r, blue);
    oval(x - r * 0.42, y - r * 0.35, R(r * 0.43), R(r * 0.25), lime);
    oval(x - r * 0.25, y, R(r * 0.18), R(r * 0.31), green);
    oval(x + r * 0.45, y + 1, R(r * 0.28), R(r * 0.42), green);
    box(x - 3, y - 5, 9, 1, w);
  };
  const ray = (x: number, y: number) => {
    for (let i = 0; i < 8; i++)
      line(
        x + 9 * C((i * PI) / 4),
        y + 9 * S((i * PI) / 4),
        x + 12 * C((i * PI) / 4),
        y + 12 * S((i * PI) / 4),
        honey,
        2,
      );
    ball(x, y, 7, gold, red);
  };
  const windows = (x: number, y: number, n: number) => {
    for (let j = 0; j < n; j++) panel(x + 9 * j, y, 6, 7, on ? gold : sky, on ? red : blue);
  };
  const sprig = (x: number, y: number, h: number) => {
    const lean = id === 'sprout' ? -R(10 * t) : b;
    line(x, y, x + lean, y - h, mint, 2);
    for (const k of [-1, 1]) {
      const X = x + 8 * k + lean,
        Y = y - h + (k === 1 ? 3 : 9);
      oval(X, Y, 8, 4, jade);
      oval(X, Y - 2, 7, 3, green);
      line(x + lean, Y + 3, X + 4 * k, Y - 3, lime);
    }
  };
  const pin = (x: number, y: number, r: number, count: number) => {
    for (let j = 0; j < count; j++) {
      const z = a + (j * tau) / count;
      line(x, y, x + r * C(z), y + r * S(z), steel, 2);
      ball(x + r * C(z), y + r * S(z), 4, [red, gold, mint, rose][j % 4]);
    }
    ball(x, y, 5, gold, wood);
  };
  const note = (x: number, y: number, c: string) => {
    oval(x, y, 3, 2, c);
    box(x + 2, y - 10, 2, 10, c);
    box(x + 3, y - 10, 4, 3, c);
  };
  const ship = (x: number, y: number) => {
    poly(ink, x - 27, y, x + 27, y, x + 17, y + 13, x - 16, y + 13);
    poly(red, x - 24, y + 1, x + 24, y + 1, x + 16, y + 11, x - 15, y + 11);
    box(x - 19, y + 4, 39, 2, honey);
    for (const k of [-10, 0, 10]) box(x + k, y + 7, 3, 2, navy);
  };
  const rabbit = (x: number, y: number, c = w) => {
    oval(x - 4, y - 9, 3, 8, c);
    oval(x + 4, y - 9, 3, 8, c);
    oval(x, y, 9, 7, c);
    if (c !== ink) {
      for (const k of [-1, 1]) {
        oval(x + k * 4, y - 10, 1, 5, rose);
        box(x + 6 * k - 1, y + 2, 3, 1, rose);
      }
      box(x - 4, y - 1, 2, 3, ink);
      box(x + 3, y - 1, 2, 3, ink);
      box(x - 1, y + 2, 2, 2, rose);
    }
  };
  const sail = (x: number, y: number) => {
    box(x, y - 34, 2, 35, wood);
    poly(w, x - 2, y - 29, x - 2, y - 2, x - 20, y - 2);
    poly(gold, x + 3, y - 25, x + 3, y - 2, x + 21, y - 2);
    poly(red, x + 2, y - 35, x + 17, y - 32, x + 2, y - 28);
  };
  const sunpanel = (x: number, y: number) => {
    panel(x, y, 22, 15, blue);
    for (let k = 1; k <= 3; k++) box(x + 5 * k, y + 1, 1, 12, ice);
    box(x, y + 6, 20, 1, ice);
  };
  const book = (x: number, y: number) => {
    for (const k of [-1, 1]) {
      poly(red, x, y, x + k * 28, y - 4, x + k * 28, y + 11, x, y + 16);
      poly(w, x, y - 3, x + k * 25, y - 7, x + k * 25, y + 7, x, y + 12);
      for (let i = 0; i < 3; i++) line(x + 4 * k, y + i * 4, x + 21 * k, y + i * 4 - 3, steel);
    }
  };
  const wheel = (x: number, y: number) => {
    ball(x, y, 9, metal, ink);
    ball(x, y, 5, ice);
    line(x, y, x + 4 * C(2 * a), y + 4 * S(2 * a), blue, 2);
  };
  const echo = (x: number, y: number) => {
    for (let i = 0; i < 3; i++) {
      const h = 4 + 4 * i;
      for (let j = -h; j <= h; j++)
        box(x + R(Math.sqrt(h * h - j * j)) + i * 2, y + j, 2, 1, R(t * 9) % 3 === i ? honey : mint);
    }
  };
  const drop = (x: number, y: number) => {
    poly(ice, x, y - 8, x - 4, y, x + 4, y);
    ball(x, y, 4, sky, blue);
  };
  const glass = (x: number, y: number, r: number) => {
    oval(x, y, r, r, ice);
    oval(x, y, r - 2, r - 2, sea);
    oval(x - 1, y - 2, r - 4, r - 4, sky);
    line(x - r * 0.65, y, x, y - r * 0.65, ice, 2);
    star(x - 4, y - 5, w, 2);
  };
  const frame = (x: number, y: number) => {
    panel(x, y, 36, 24, purple, berry);
    panel(x + 3, y + 3, 29, 17, navy);
    box(x + 5, y + 5, 25, 13, ice);
  };
  const beam = (x: number, y: number, X: number, Y: number) => {
    poly('#ffcf494d', x, y, X, Y - 12, X, Y + 12);
    line(x, y, X, Y, gold);
  };
  const fish = (x: number, y: number) => {
    poly(gold, x - 6, y, x - 12, y - 4, x - 12, y + 5);
    oval(x, y, 7, 4, red);
    oval(x + 1, y - 1, 6, 3, sand);
    box(x - 2, y - 3, 2, 7, w);
    box(x + 3, y - 2, 2, 2, ink);
    box(x + 1, y + 2, 2, 1, honey);
  };
  const cx = 48;
  star(10, 15, mint, 2);
  star(83, 10, honey, 2);
  star(88, 46, ice, 2);
  switch (id) {
    case 'boat':
    case 'sail': {
      water();
      const x = 43 + b,
        y = 43 + b;
      if (id === 'sail') {
        sail(x, y);
        ship(x, y);
        ray(76, 19);
        break;
      }
      poly(
        ink,
        x - 31,
        y - 6,
        x - 15,
        y - 1,
        x,
        y - 22,
        x + 16,
        y - 1,
        x + 31,
        y - 6,
        x + 20,
        y + 13,
        x - 18,
        y + 13,
      );
      poly(w, x - 27, y - 4, x - 10, y + 2, x, y - 18, x + 13, y + 2, x + 28, y - 4, x + 18, y + 11, x - 17, y + 11);
      poly(blue, x - 25, y - 3, x + 16, y + 11, x - 17, y + 11);
      poly(sky, x + 27, y - 3, x + 18, y + 11, x - 16, y + 11);
      poly(honey, x, y - 18, x + 13, y + 2, x, y + 4);
      line(x - 19, y, x - 14, y + 8, sky);
      line(x - 17, y + 10, x + 21, y - 1, ice);
      line(x + 17, y + 9, x + 23, y, blue);
      {
        box(x - 1, y - 30, 2, 16, wood);
        poly(red, x + 1, y - 30, x + 15, y - 26, x + 1, y - 22);
        line(x + 2, y - 29, x + 11, y - 27, sand);
        box(x - 1, y - 31, 2, 2, honey);
      }
      break;
    }
    case 'leaf': {
      poly(jade, 9, 57, 21, 24, 43, 14, 82, 12, 74, 40, 53, 56);
      poly(green, 9, 57, 21, 24, 44, 14, 83, 11);
      for (let j = 0; j < 5; j++) {
        const x = 16 + j * 11,
          y = 53 - 7 * j;
        line(x, y, x + 3, y - 17, lime);
        line(x, y, x + 17, y + 2, mint);
      }
      line(7, 60, 81, 13, lime, 2);
      for (let j = 0; j < 5; j++) {
        const x = 33 + j * 6 + b,
          y = 42 - j * 4 + b;
        line(x - 1, y - 3, x - 7, y - 8, ink);
        line(x + 3, y + 3, x + 8, y + 8, ink);
        ball(x, y, 5, lime, jade);
      }
      for (const k of [0, 5]) {
        line(56 + k + b, 23 + b, 54 + k + b, 17 + b, ink);
        box(55 + k + b, 24 + b, 2, 2, ink);
        box(53 + k + b, 26 + b, 2, 1, rose);
      }
      line(57 + b, 27 + b, 59 + b, 27 + b, jade);
      break;
    }
    case 'pop':
      book(48, 46);
      for (const x of [29, 44, 59]) {
        const y = 24 - u + (x === 44 ? 0 : 7);
        panel(x, y, 10, 49 - y, sand, wood);
        poly(rose, x + 5, y - 10, x - 3, y + 1, x + 13, y + 1);
        box(x + 3, y + 4, 3, 6, navy);
      }
      panel(43, 40, 12, 12, blue);
      break;
    case 'bubble':
      line(17, 61, 39, 36, gold, 4);
      star(16, 61);
      for (let i = 0; i < 10; i++) {
        const pt = (k: number) => [
          37 + C((k * PI) / 5 - PI / 2) * (k % 2 ? 9 : 18),
          30 + S((k * PI) / 5 - PI / 2) * (k % 2 ? 9 : 18),
        ];
        const [x, y] = pt(i),
          [X, Y] = pt(i + 1);
        line(x, y, X, Y, rose, 3);
      }
      glass(63 + b, 32 - u, 12);
      glass(76, 49 - u, 8);
      star(69, 23 - u);
      break;
    case 'shadow':
    case 'lantern':
      base();
      panel(40, 12, 41, 41, steel);
      box(42, 14, 36, 36, honey);
      for (const k of [0, 10, 20, 30]) box(42 + k, 14, 5, 2, sand);
      rabbit(59 + R(5 * S(2 * a)), 37 - b, ink);
      beam(16, 40, 53, 32);
      panel(9, 35, 12, 18, red, wine);
      ball(20, 37, 6, gold);
      if (id === 'lantern') {
        panel(21, 20, 15, 32, gold, red);
        box(19, 20, 19, 4, red);
        star(28, 33, red);
      } else {
        box(32, 39, 2, 16, wood);
        rabbit(32 + b, 37, w);
      }
      break;
    case 'bridge':
      water();
      for (const k of [22, 65]) {
        panel(k, 35, 9, 23, steel);
        panel(k - 2, 51, 13, 6, metal);
      }
      for (let j = 0; j < 4; j++) {
        line(10 + j * 18, 36, 19 + j * 18, 17, red, 3);
        line(19 + j * 18, 17, 28 + j * 18, 36, sand, 3);
      }
      panel(8, 34, 80, 6, gold, wood);
      {
        const x = 16 + R(43 * t);
        panel(x + 4, 21, 12, 7, sky);
        panel(x, 26, 22, 6, red, wine);
        ball(x + 5, 32, 3, navy);
        ball(x + 16, 32, 3, navy);
      }
      break;
    case 'plane':
    case 'kite': {
      const y = 41 - u;
      for (let i = 0; i < 4; i++) box(6 + i * 4, y + 6 + i * 4, 9, 1, sky);
      if (id === 'kite') {
        poly(rose, 47, y - 23, 71, y - 4, 47, y + 14, 20, y - 4);
        poly(gold, 47, y - 23, 71, y - 4, 47, y - 4);
        poly(blue, 47, y - 4, 20, y - 4, 47, y + 14);
        line(47, y - 23, 47, y + 14, ice);
        line(20, y - 4, 71, y - 4, ice);
        for (let i = 0; i < 14; i++) box(46 + S(i * 0.4 + a) * 5, y + 14 + i, 3, 2, gold);
      } else {
        poly(navy, 13, y - 9, 85, y - 22, 35, y + 22, 31, y + 2);
        poly(w, 11, y - 11, 85, y - 23, 33, y + 2);
        poly(sky, 32, y + 2, 85, y - 23, 35, y + 19);
        poly(ice, 40, y + 6, 85, y - 23, 62, y + 16);
        line(37, y + 1, 72, y - 16, blue, 2);
        line(50, y + 9, 69, y - 8, red, 2);
      }
      break;
    }
    case 'tube':
      panel(26, 8, 29, 52, steel);
      panel(36, 11, 8, 43, ice);
      for (let i = 0; i < 9; i++) box(28, 15 + i * 4, i % 2 ? 4 : 6, 1, ink);
      box(39, 31 - u, 3, 24 + u, red);
      ball(40, 54, 8, red, wine);
      ray(69, 21);
      line(61, 52, 61, 31, red, 2);
      poly(gold, 56, 35, 62, 27, 68, 35);
      break;
    case 'sprout':
    case 'garden':
    case 'rain':
    case 'vent': {
      const house = id !== 'sprout';
      base();
      if (house) {
        panel(20, 25, 56, 30, sea);
        poly(ice, 16, 26, 48, 5, 80, 26);
        poly(blue, 23, 24, 48, 9, 73, 24);
        for (const x of [36, 54]) box(x, 26, 2, 27, sky);
      }
      if (id === 'vent') {
        panel(54, 10, 9, 27, red);
        windows(25, 35, 5);
        for (let i = 0; i < 3; i++) {
          const y = 21 + 13 * i - u;
          line(44, y, 44, y - 8, mint, 2);
          poly(mint, 40, y - 5, 45, y - 12, 49, y - 5);
        }
        break;
      }
      if (id === 'sprout') {
        ray(16, 18);
        panel(32, 43, 31, 15, red, wood);
        panel(29, 40, 37, 6, sand, wood);
        panel(27, 9, 5, 11, metal);
        panel(27, 32, 5, 7, metal);
        panel(27, 7, 44, 4, steel);
        panel(66, 10, 5, 30, metal);
        line(21, 24, 44, 24, honey);
        sprig(48, 41, 13 + R(t * 12));
      } else {
        for (const x of [31, 48, 63]) sprig(x, 54, 14 + R(u / 2));
        if (id === 'garden') {
          for (let x = 18; x < 72; x += 12) box(x, 57, 9, 4, red);
          box(10, 36, 7, 25, sand);
          line(14, 59, 79, 59, red, 2);
        } else for (const x of [30, 47, 60]) drop(x, 20 + R(t * 24));
      }
      break;
    }
    case 'domino':
    case 'bells':
      base();
      for (let i = 0; i < 6; i++) {
        const x = 10 + i * 13,
          y = 52 - (i % 2) * 4;
        if (id === 'bells') {
          line(x + 3, 13, x + 3, 36, steel);
          ball(x + 3, 34 + (i % 2) * 4, 5, [rose, gold, mint][i % 3]);
          if (R(t * 6) === i) note(x, 19, honey);
        } else {
          const fallen = t * 7 > i + 1;
          panel(x, fallen ? 48 : y - 28, fallen ? 13 : 8, fallen ? 7 : 84 - y, [gold, rose, sky][i % 3], berry);
          for (let j = 0; j < 3; j++) box(x + 3, fallen ? 51 : y - 19 + j * 6, 2, 2, ink);
        }
      }
      if (id === 'bells') {
        panel(8, 9, 78, 5, sand);
        ball(11 + 70 * t, 48, 6, ice);
      }
      break;

    case 'scope':
      water();
      panel(28, 10, 36, 15, jade, sea);
      panel(44, 12, 18, 43, sea);
      panel(50, 46, 29, 14, sky);
      box(28, 12, 4, 12, ice);
      box(76, 46, 4, 14, ice);
      line(45, 10, 60, 26, w, 3);
      line(45, 47, 59, 60, w, 3);
      line(11, 18, 52, 18, gold, 2);
      line(52, 18, 52, 53, gold, 2);
      line(52, 53, 87, 53, gold, 2);
      star(52, 18 + R(35 * t));
      break;
    case 'seesaw': {
      base();
      poly(red, 36, 56, 48, 30, 60, 56);
      const v = R(9 * S(a));
      line(13, 34 - v, 82, 34 + v, wood, 6);
      line(13, 34 - v, 82, 34 + v, gold, 3);
      rabbit(23, 26 - v, w);
      ball(74, 23 + v, 9, rose, pink);
      ball(49, 36, 4, sky);
      break;
    }
    case 'sock':
      panel(15, 9, 5, 51, steel);
      ball(18, 8, 4, gold);
      panel(9, 57, 17, 5, metal);
      for (let i = 0; i < 10; i++) {
        const y = 22 + R(i ** 2 * (0.17 - pulse * 0.16) + S(i * 0.5 + a) * 1.3);
        box(21 + i * 6, y - 10 + i / 2, 7, 22 - i, i % 2 ? w : red);
        box(21 + i * 6, y + 8 - i / 2, 7, 3, i % 2 ? steel : wine);
      }
      oval(23, 22, 5, 12, honey);
      oval(23, 22, 3, 10, wine);
      ball(34, 19, 3, ink);
      for (let j = 0; j < 3; j++) box(58 + j * 4 + b, 47 + j * 4, 15, 1, ice);
      break;
    case 'phone':
    case 'echo':
    case 'beacon': {
      if (id === 'phone') {
        for (let i = 0; i < 49; i++) box(24 + i, 35 + (on ? 2 * S(i * 0.4 + a * 3) : 0), 2, 2, honey);
        for (const k of [-1, 1]) {
          const x = k === 1 ? 68 : 28;
          poly(k === 1 ? red : sky, x, 23, x + k * 17, 17, x + k * 17, 53, x, 47);
          line(x + 5 * k, 23, x + 5 * k, 47, w, 2);
          line(x + k, 26, x + 14 * k, 22, k === 1 ? honey : ice, 2);
          oval(x + 17 * k, 35, 6, 19, ice);
          oval(x + 17 * k, 35, 4, 16, k === 1 ? wine : navy);
        }
        note(36, 20 - b, mint);
        note(54, 24 + b, gold);
        break;
      }
      base();
      panel(14, 26, 28, 30, blue);
      ball(31, 39, 10, sky);
      echo(44, 39);
      const wall = 73 - (id === 'beacon' ? R(10 * t) : 0);
      panel(wall, 14, 9, 42, sand, wood);
      for (let i = 1; i < 6; i++) box(wall, 14 + 7 * i, 9, 1, wood);
      if (id === 'beacon') {
        ball(26, 19, 9, on && S(tau * (2 * t + 5 * t * t)) >= 0 ? honey : red, wine);
        star(26, 16);
        for (let j = 0; j < 3; j++) box(45 + j * 7, 12 + j * 4, 4, 3, gold);
      } else {
        line(47, 18, 67, 18, ice);
        poly(ice, 51, 14, 44, 18, 51, 22);
      }
      break;
    }
    case 'level': {
      const k = R(6 * S(a));
      line(8, 32 + k, 79, 32 - k, gold, 9);
      line(8, 32 + k, 79, 32 - k, honey, 2);
      for (let x = 24; x <= 70; x++) {
        const y = 26 + R(((47 - x) * k) / 35);
        box(x, y - 1, 1, 21, ink);
        box(x, y, 1, 19, jade);
        box(x, y, 1, 1, w);
        if (x > 25 && x < 69) box(x, y + 2, 1, 13, lime);
        if (x === 39 || x === 56) box(x, y, 2, 19, ink);
      }
      const yy = 34 - R((k * k * 2) / 35);
      oval(48 + k * 2, yy, 6, 5, sea);
      oval(48 + k * 2, yy, 5, 4, ice);
      box(45 + k * 2, yy - 2, 3, 1, w);
      for (let i = 0; i < 8; i++) box(18 + 8 * i, 50, 1, i % 2 ? 4 : 7, sky);
      break;
    }
    case 'ev': {
      const x = 39 + R(14 * t);
      line(5, 59, 89, 59, steel, 3);
      panel(x - 26, 30, 54, 19, mint, blue);
      panel(x - 17, 15, 31, 16, mint, blue);
      for (let i = 0; i < 12; i++) {
        box(x - 14 - R(i / 2), 18 + i, 11 + R(i / 2), 1, ice);
        box(x + 1, 18 + i, 10 + R(i / 2), 1, navy);
      }
      panel(x - 8, 34, 16, 9, jade);
      for (let i = 0; i < 3; i++) box(x - 6 + 4 * i, 36, 3, 4, lime);
      wheel(x - 16, 50);
      wheel(x + 17, 50);
      box(x + 22, 32, 6, 5, honey);
      star(x + 26, 33, honey, 3);
      for (let j = 0; j < 3; j++) box(x - 36 + b, 33 + j * 4, 8, 1, ice);
      break;
    }
    case 'fan': {
      panel(45, 34, 6, 25, steel);
      panel(28, 57, 40, 6, sky);
      ball(48, 30, 23, ice, blue);
      for (let i = 0; i < 5; i++) {
        const z = a * 2 + (i * tau) / 5;
        const x = 48 + 13 * C(z),
          y = 30 + 13 * S(z);
        line(46, 29, x - 2, y - 2, blue, 5);
        oval(x, y, 6, 6, sea);
        oval(x - 1, y - 1, 5, 5, sky);
      }
      ball(48, 30, 5, gold);
      for (let i = 0; i < 3; i++) box(73 + b, 20 + i * 7, 10 + i * 2, 1, ice);
      break;
    }
    case 'lily': {
      water();
      const y = 34 + b;
      for (let i = 0; i < 150; i++) {
        const z = (i * tau) / 150;
        const x = 48 + 22 * C(z);
        const h = y + 16 * S(z);
        oval(x, h + 4, 7, 7, navy);
      }
      for (let k = 0; k < 2; k++)
        for (let i = 0; i < 150; i++) {
          const z = (i * tau) / 150;
          const x = 48 + 22 * C(z),
            h = y + 16 * S(z);
          const pale = Math.abs(C(2 * z)) < 0.34;
          oval(x, h + 3 - 3 * k, 6, 6, k ? (pale ? w : red) : pale ? steel : wine);
        }
      line(43, y - 20, 51, y - 20, honey);
      star(66, y - 10);
      break;
    }
    case 'racer':
    case 'rover': {
      const x = 24 + R(13 * t);
      box(10, 61, 78, 2, id === 'rover' ? sand : ice);
      if (id === 'rover') {
        for (let i = 0; i < 7; i++) oval(11 + 12 * i, 59 + (i % 2) * 3, 7, 3, wood);
        line(x + 12, 38, x + 8, 17, steel, 3);
        panel(x + 2, 10, 17, 10, gold);
        ball(x + 15, 15, 4, blue);
        sunpanel(x + 23, 21);
        echo(x + 23, 14);
      } else {
        const u = R(12 * t);
        line(x + 22, 24, x + 22, 40, steel, 4);
        line(x - 10, 30, x + 21, 27, rose, 4);
        oval(x + 22, 25, 23 - u, 15 - R(u / 2), wine);
        oval(x + 20, 22, 21 - u, 13 - R(u / 2), red);
        oval(x + 13 + u / 3, 17 + u / 3, 6 - R(u / 4), 3, honey);
        poly(rose, x - 3, 31, x - 11, 35, x - 10, 27);
        for (let i = 0; i < 3; i++) box(5 + b, 30 + i * 4, 14, 1, ice);
      }
      panel(x - 6, 38, 50, 12, id === 'rover' ? gold : sky);
      for (let i = 0; i < 6; i++) box(x + 1 + i * 3, 41, 2, 4, metal);
      panel(x + 30, 40, 10, 6, honey, wood);
      box(x - 5, 40, 3, 4, red);
      for (let j = 0; j < 3; j++) wheel(x + 2 + j * 17, 53);
      break;
    }
    case 'camera':
      panel(15, 19, 64, 36, sand, wood);
      panel(24, 12, 16, 9, red);
      panel(17, 24, 60, 24, navy);
      panel(57, 24, 17, 9, gold);
      ball(40, 36, 18, metal);
      ball(40, 36, 13, blue);
      ball(40, 36, 8, navy);
      star(35, 30);
      star(65, 26, honey, 3 + R(u * 0.6));
      if (on && t > 0.35) {
        panel(55, 30, 19, 27, ice);
        box(63, 32, 2, 10, wood);
        poly(jade, 57, 39, 70, 39, 63, 52);
        box(56, 32, 15, 2, green);
      }
      break;
    case 'lamp':
    case 'nightlight': {
      base();
      panel(61, 15, 5, 40, steel);
      panel(36, 12, 32, 6, steel);
      poly(on ? '#ffe28090' : '#ffe28033', 40, 23, 16, 54, 61, 54);
      ball(40, 24, 8, on ? honey : gold, red);
      poly(id === 'lamp' ? red : jade, 33, 10, 46, 10, 57, 24, 22, 24);
      box(21, 23, 37, 3, gold);
      if (id === 'lamp') {
        line(33, 13, 27, 21, sand, 3);
        book(42, 40);
      } else {
        for (let k = 0; k < 3; k++) panel(10 + 12 * k, 42 - 5 * (k % 2), 9, 14 + 5 * (k % 2), navy);
        for (let i = 0; i < 6; i++) box(12 + 12 * (i % 3), 45 + 5 * R(i / 6), 3, 2, on ? gold : blue);
        ball(66, 10, 4, sky);
        if (!on) ray(14, 14);
        else star(16, 12);
      }
      break;
    }
    case 'lampcode':
      base();
      panel(12, 33, 71, 22, blue);
      if (on) {
        box(17, 50, 60, 2, navy);
        box(17, 50, 1 + R(t * 59), 2, honey);
      }
      for (let i = 0; i < 3; i++) {
        ball(
          25 + i * 22,
          26,
          10,
          on && (i === 0 ? t < 0.15 : i === 1 ? t > 0.25 && t < 0.67 : t > 0.8 && t < 0.95)
            ? w
            : [red, gold, mint][i],
          wood,
        );
        panel(20 + 22 * i, 41, 11, 6, [rose, gold, mint][i]);
      }
      break;
    case 'compass': {
      ball(48, 10, 7, gold);
      ball(48, 39, 28, sand, wood);
      ball(48, 39, 23, navy, metal);
      for (let j = 0; j < 16; j++) {
        let z = (PI * j) / 8;
        line(48 + C(z) * 18, 39 + S(z) * 18, 48 + C(z) * 21, 39 + S(z) * 21, ice);
      }
      const z = on ? S(2 * a) * (1 - t) * 1.7 - 0.28 : -0.28;
      for (const k of [-1, 1])
        poly(
          k === 1 ? red : ice,
          48 + 20 * S(z) * k,
          39 - 20 * C(z) * k,
          48 - 6 * C(z),
          39 - 6 * S(z),
          48 + 6 * C(z),
          39 + 6 * S(z),
        );
      ball(48, 39, 4, gold);
      break;
    }
    case 'crane':
      base();
      panel(23, 12, 13, 44, sand, wood);
      for (let j = 0; j < 4; j++) line(24, 13 + j * 10, 34, 23 + j * 10, honey, 2);
      for (let j = 0; j < 5; j++) {
        line(12 + j * 13, 19, 19 + j * 13, 8, sand, 2);
        line(19 + j * 13, 8, 25 + j * 13, 19, gold, 2);
      }
      panel(10, 18, 70, 4, gold);
      panel(11, 23, 11, 12, steel);
      panel(24, 20, 19, 14, sky);
      box(30, 21, 2, 10, metal);
      line(34, 30, 39, 24, ice, 2);
      box(31, 32, 9, 2, gold);
      ball(69, 17, 4, red);
      box(69, 20, 2, 25 - u, steel);
      panel(60, 43 - u, 19, 12, sand, wood);
      box(67, 43 - u, 4, 12, red);
      break;
    case 'chute':
    case 'balloon': {
      const x = cx + b,
        y = (id === 'chute' ? u : -u) + 27 + (id === 'chute' ? -8 : 9);
      for (const k of [-1, 1]) line(x + k * (id === 'chute' ? 28 : 14), y + 3, x + 6 * k, y + 24, w);
      if (id === 'chute') {
        rabbit(x, y + 24);
        for (let i = 0; i < 63; i++) {
          const h = R(Math.sqrt(1 - ((i - 31) / 31) ** 2) * 16);
          box(x + i - 31, y - h + 4, 1, h + 1, [red, gold, ice, blue, rose][Math.floor(i / 13)]);
        }
      } else {
        ball(x, y - 7, 19, red, wine);
        oval(x, y - 7, 12, 18, honey);
        oval(x, y - 7, 6, 18, sky);
        panel(x - 8, y + 11, 16, 4, gold, wood);
        star(x, y + 18);
      }
      panel(x - 9, y + 23, 18, 8, sand, wood);
      for (let j = 0; j < 4; j++) box(x - 7 + j * 4, y + 26, 2, 3, wood);
      break;
    }
    case 'chime': {
      base();
      panel(15, 20, 65, 34, berry);
      panel(18, 12, 58, 20, gold, wood);
      for (let i = 0; i < 9; i++) {
        box(20 + 6 * i, 14, 2, 16, wood);
        ball(22 + i * 6, 16 + ((i * 7 + R(t * 28)) % 13), 2, ice);
        box(21 + 6 * i, 30 + (R(t * 17) % 9 === i ? 3 : 0), 4, 21 - i, ice);
      }
      note(12, 22 - b, gold);
      note(83, 16 + b, rose);
      break;
    }
    case 'reservoir': {
      const high = R(on ? 22 + 16 * t : 25);
      poly(steel, 2, 43, 20, 12, 39, 32, 57, 16, 91, 55);
      poly(ice, 13, 24, 20, 12, 30, 23, 21, 20, 19, 24);
      for (const x of [8, 17, 43, 75, 82]) {
        box(x, 29, 2, 17, wood);
        poly(jade, x - 6, 37, x, 20, x + 7, 37);
        poly(green, x - 4, 30, x, 20, x + 1, 31);
      }
      panel(6, high, 46, 57 - high, blue);
      box(6, high, 46, 3, ice);
      for (let j = 0; j < 4; j++) box(10 + ((j * 17) % 31), high + 4 + j * 3, 7, 1, sky);
      panel(48, 20, 13, 42, steel);
      panel(45, 17, 18, 5, w);
      panel(51, 32, 7, 23, metal);
      for (let i = 0; i < 5; i++) box(43, 25 + i * 6, 5, 2, w);
      panel(52, 34 - R(8 * t), 5, 16, gold);
      poly(jade, 60, 55, 91, 55, 93, 65, 52, 65);
      poly(lime, 62, 55, 89, 55, 92, 60, 56, 60);
      if (on) {
        line(55, 48, 73, 58, sky, 4);
        line(55, 47, 73, 57, w, 1);
      }
      break;
    }
    case 'dam':
    case 'lock': {
      water();
      panel(8, 23, 20, 34, blue);
      box(9, 23, 19, 3, ice);
      panel(27, 14, 7, 47, steel);
      panel(70, 13, 7, 48, steel);
      if (id === 'dam') {
        poly(sky, 31, 23, 38, 25, 66, 56, 48, 56);
        pin(51, 44, 16, 8);
        ball(77, 15, 10, on ? honey : gold, wood);
        star(76, 14);
      } else {
        const lift = R(20 * Math.min(1, t * 1.25)),
          y = 43 - lift;
        box(34, y, 36, 12 + lift, blue);
        box(34, y, 36, 2, ice);
        panel(38, y - 7, 27, 8, red);
        panel(43, y - 16, 15, 9, w);
        box(45, y - 13, 7, 4, sky);
      }
      break;
    }
    case 'dew':
      base();
      panel(11, 47, 25, 9, sky);
      panel(62, 42, 19, 14, blue);
      line(10, 8, 75, 28, steel, 4);
      line(10, 8, 75, 28, ice);
      for (let i = 0; i < 3; i++) {
        const y = 42 - i * 7 - u;
        line(15 + i * 7, y, 18 + i * 7, y - 4, mint, 2);
        box(16 + i * 7, y - 12, 2, 8, ice);
      }
      drop(70, 33 + u);
      drop(49, 26);
      break;
    case 'sonar':
      water(32);
      panel(31, 15, 29, 11, ice);
      windows(34, 16, 3);
      ship(46, 24);
      line(51, 16, 51, 7, steel);
      poly(red, 52, 6, 65, 9, 52, 12);
      fish(23 + b, 50);
      for (let i = 0; i < 3; i++) {
        const y = 40 + ((i * 7 + R(t * 20)) % 20);
        line(48 - (y - 32) * 0.75, y, 48, y + 4, mint, 2);
        line(48, y + 4, 48 + (y - 32) * 0.75, y, mint, 2);
      }
      poly(wood, 7, 66, 25, 58, 47, 63, 69, 54, 90, 66);
      break;

    case 'cinema':
      base();
      beam(35, 36, 81, 35);
      frame(53, 23);
      rabbit(71, 40 - R(u / 2), ink);
      panel(9, 30, 28, 20, red, wine);
      panel(35, 32, 9, 12, steel);
      for (const x of [15, 33]) {
        ball(x, 21, 9, steel);
        for (let i = 0; i < 4; i++) oval(x + 5 * C(a + (i * PI) / 2), 21 + 5 * S(a + (i * PI) / 2), 2, 2, ink);
      }
      break;
    case 'runway': {
      poly(steel, 8, 64, 38, 15, 56, 15, 88, 64);
      poly(metal, 13, 63, 39, 15, 55, 15, 82, 63);
      for (let i = 0; i < 7; i++) {
        const y = 17 + i * 7;
        box(47, y, 2, 4, w);
        for (const k of [-1, 1]) box(47 + k * (11 + i * 4), y, 3, 3, i === R(t * 6) ? gold : mint);
      }
      const y = 19 + R(t * 27);
      poly(
        ice,
        48,
        y - 18,
        53,
        y - 1,
        69,
        y + 4,
        69,
        y + 8,
        53,
        y + 6,
        50,
        y + 14,
        46,
        y + 14,
        43,
        y + 6,
        27,
        y + 8,
        27,
        y + 4,
        43,
        y - 1,
      );
      box(45, y - 5, 6, 4, blue);
      box(40, y + 10, 16, 3, red);
      for (const k of [-1, 1]) {
        box(47 + 10 * k, y + 4, 3, 7, blue);
        box(47 + 18 * k, y + 4, 3, 3, k === 1 ? green : red);
      }
      break;
    }
    case 'station':
    case 'biosphere': {
      planet(49, 56, 13);
      const y = 24 + b;
      panel(18, y - 2, 59, 6, steel);
      sunpanel(6, y - 7);
      sunpanel(68, y - 7);
      if (id === 'station') {
        if (on) star(14 + R(t * 66), 38 + R(5 * S(a)), honey, 3);
        panel(30, y - 7, 36, 17, ice);
        panel(42, y - 15, 12, 32, gold);
        ball(48, y, 8, sky);
        box(28, y - 8, 5, 16, metal);
        box(62, y - 8, 5, 16, metal);
      } else {
        glass(48, y, 17);
        sprig(48, y + 9, 16);
        panel(35, y + 9, 26, 5, steel);
        star(43, y - 6, honey, 2);
        line(53, y - 11, 58, y - 6, w);
      }
      star(22, 51);
      star(76, 47, mint);
      break;
    }
    case 'park': {
      base();
      for (const k of [-1, 1]) line(49, 30, 49 + k * 17, 54, gold, 4);
      for (let i = 0; i < 48; i++)
        line(
          48 + 24 * C((i * tau) / 48),
          30 + 24 * S((i * tau) / 48),
          48 + 24 * C(((i + 1) * tau) / 48),
          30 + 24 * S(((i + 1) * tau) / 48),
          rose,
          2,
        );
      pin(48, 30, 24, 10);
      box(11, 31, 3, 24, ice);
      pin(12, 25, 9, 3);
      break;
    }
    case 'dome':
    case 'library': {
      if (id === 'library') {
        water(9);
        for (let i = 0; i < 3; i++) oval(12 + i * 4, 28 - i * 7 - b, 2, 2, ice);
        fish(74 + R(8 * S(a)), 14 + b);
      }
      oval(48, 48, 31, 28, ice);
      oval(48, 49, 29, 27, id === 'library' ? sea : berry);
      g.clearRect(14, 48, 69, 24);
      base();
      panel(15, 47, 67, 9, metal, navy);
      for (const x of [17, 23, 72, 78]) box(x, 50, 2, 3, gold);
      for (let i = 0; i < 18; i++) {
        const x = 30 + ((i * 7) % 38),
          y = 24 + ((i * 5) % 19);
        box(x, y, 1, 1, i % 3 ? sky : ice);
      }
      line(23, 39, 32, 29, sky, 2);
      line(27, 39, 31, 35, ice);
      if (id === 'dome') {
        let X = 0,
          Y = 0;
        for (let i = 0; i < 6; i++) {
          const x = 48 + R((i * 7 - 17) * C(a) - (i % 2 ? 5 : -5) * S(a)),
            y = 36 + R(6 * S(a + i * 1.6));
          line(48, 51, x, y, purple);
          if (i > 0) line(X, Y, x, y, sky);
          star(x, y, i % 2 ? ice : honey, 2);
          X = x;
          Y = y;
        }
        panel(37, 48, 22, 7, blue);
        ball(48, 48, 6, gold);
      } else {
        fish(39 + R(t * 18), 30 + b);
        for (let i = 0; i < 13; i++) box(22 + i * 4, 48, 3, 7, [gold, rose, mint, w][i % 4]);
        oval(48, 47, 20, 9, ink);
        box(28, 47, 41, 10, navy);
        line(43, 46, 32, 56, ice);
        line(54, 46, 66, 56, ice);
        star(48, 42, on ? honey : steel);
        for (const x of [9, 85]) {
          for (let j = 0; j < 14; j++) box(x + R(2 * S(j * 0.5 + a)), 47 + j, 2, 2, mint);
          oval(x, 60, 4, 2, jade);
        }
      }
      break;
    }
    case 'iceway': {
      for (let k = 0; k < 3; k++) {
        const y = 16 + 14 * k;
        line(11, y + 14 * (k % 2), 80, y + 14 * ((k + 1) % 2), blue, 7);
        line(11, y + 14 * (k % 2), 80, y + 14 * ((k + 1) % 2), ice, 3);
      }
      for (const k of [17, 73]) {
        box(k, 58, 8, 2, blue);
        star(k, 59, ice, 2);
      }
      const p = t * 3,
        j = Math.floor(p);
      const x = 11 + R(69 * (j % 2 ? 1 - (p - j) : p - j));
      panel(x - 6, 11 + 14 * p, 16, 5, red, wine);
      ball(x, 8 + 14 * p, 3, gold);
      line(x - 6, 17 + 14 * p, x + 10, 17 + 14 * p, steel);
      star(74, 16);
      break;
    }
    default:
      throw Error('공방 그림 누락 ' + id);
  }
  polish(g);
  if (on && t > 0.73)
    for (let i = 0; i < 5; i++) star(12 + 17 * i, 10 + R(6 * S(a + i * 3)), i % 2 ? honey : mint, 2);
}

// 한 칸의 면을 한 색으로 유지한 채 왼쪽 위 광원과 우하단의 단차를 새긴다.
function polish(g: CanvasRenderingContext2D) {
  const frame = g.getImageData(0, 0, 96, 72),
    out = frame.data;
  const original = out.slice(),
    cells = new Uint32Array(original.buffer);
  for (let y = 1; y < 71; y++)
    for (let x = 1; x < 95; x++) {
      const k = y * 96 + x,
        p = 4 * k,
        c = cells[k];
      const left = cells[k - 1],
        top = cells[k - 96],
        right = cells[k + 1],
        bottom = cells[k + 96];
      if (original[p + 3] < 245) {
        if (!c && (top >>> 24 === 255 || left >>> 24 === 255)) {
          out[p] = 7;
          out[p + 1] = 13;
          out[p + 2] = 43;
          out[p + 3] = 255;
        }
        continue;
      }
      if (original[p] + original[p + 1] + original[p + 2] < 110) continue;
      const across = left === c || right === c,
        along = top === c || bottom === c;
      if (!across || !along) continue;
      const rim = bottom !== c || right !== c,
        lit = top !== c || left !== c;
      const far = cells[k + 192] !== c || cells[k + 2] !== c;
      if (rim) {
        out[p] *= 0.7;
        out[p + 1] *= 0.74;
        out[p + 2] = out[p + 2] * 0.88 + 10;
      } else if (lit) {
        out[p] = out[p] * 0.61 + 97;
        out[p + 1] = out[p + 1] * 0.68 + 80;
        out[p + 2] = out[p + 2] * 0.71 + 70;
      } else if (far) {
        out[p] *= 0.88;
        out[p + 1] *= 0.9;
        out[p + 2] *= 0.98;
      }
    }
  g.putImageData(frame, 0, 0);
}
