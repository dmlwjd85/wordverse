import { Dots, cabin } from './fairArt';
import { ease } from './power';
import { damParts, parkParts } from './powerParts';
import { constructionRig } from './trainBayArt';
import type { AssemblyPart } from './trainParts';

const W = 352,
  H = 204,
  { sin, cos, PI, round, floor } = Math,
  tau = 2 * PI;
const ink = '#0b1231',
  navy = '#1d2c5d',
  blue = '#31538a',
  steel = '#6b9dce',
  silver = '#c0edff',
  mint = '#59f5e5',
  teal = '#138eaf',
  ice = '#99faff',
  sun = '#ffdf75',
  cream = '#fffacb',
  orange = '#f38d35',
  coral = '#fb5360',
  rose = '#fc87ae',
  wine = '#952e59',
  copper = '#bc562c',
  violet = '#9a75ee';
const lights = [coral, sun, mint, '#6abaff', rose, violet];
const hash = (i: number) => {
  const v = sin(i * 17.637 + 9.68) * 12945.97;
  return v - floor(v);
};
function layer() {
  const c = document.createElement('canvas');
  c.width = W * 2;
  c.height = H * 2;
  const d = new Dots(c);
  d.g.scale(2, 2);
  return d;
}
function pine(d: Dots, x: number, y: number, r: number) {
  d.box(x - 1, y - 5, 3, 6, '#532a55');
  for (let j = 0; j < 3; j++) {
    const p = y - r + j * r * 0.22;
    d.tri(x, p, r * (0.18 + j * 0.048), r * 0.5, '#11365a');
    d.tri(x - 1, p, r * (0.14 + j * 0.035), r * 0.38, '#157172');
    d.line(x, p, x - r * 0.15, p + r * 0.31, '#44bf96');
  }
}
function sky(dam: boolean, night: boolean) {
  const d = layer();
  const colors = night
    ? ['#171e4d', '#252464', '#322c81', '#4d3597', '#854fa1', '#c86591', '#fda877']
    : dam
      ? ['#224595', '#3866ba', '#5789d3', '#74badf', '#94e4ee', '#ffe69e', '#ffc972']
      : ['#30307d', '#5045ac', '#9b5ebc', '#d8749a', '#ff956f', '#ffb679', '#ffe394'];
  for (let y = 0; y < H; y++) {
    const k = Math.min(6, Math.max(0, (y - 16) / 14));
    d.box(0, y, W, 1, colors[floor(k)]);
    for (let x = 0; x < W; x += 2) if (hash(y * W + x) < k % 1) d.box(x, y, 2, 1, colors[Math.ceil(k)]);
  }
  if (night) {
    for (let j = 0; j < 95; j++) d.box(10 + hash(j) * 330, 20 + hash(j + 156) * 62, 1, 1, silver);
    d.glow(107, 49, 24, rose);
    d.oval(107, 49, 12, 12, cream);
    d.oval(112, 45, 11, 11, '#393184');
    d.star(123, 52, sun, 2);
  } else {
    const x = dam ? 205 : 107;
    d.glow(x, 63, 34, orange);
    d.oval(x, 63, 15, 15, cream);
    d.box(x - 18, 68, 38, 2, sun);
    d.box(x - 17, 73, 36, 2, orange);
  }
  for (let i = 0; i < 11; i++) {
    const x = round(hash(i + 15) * 338),
      y = 27 + round(hash(i + 717) * 55);
    for (let k = 0; k < 4; k++) {
      const r = 5 + hash(i * 4 + k) * 9;
      d.oval(x + k * 10, y - r / 3, r, r * 0.4, night ? '#504188' : dam ? '#ace7f7' : '#ffc29b');
    }
    d.box(x - 16, y, 57, 2, night ? '#665093' : dam ? '#ffe8c9' : sun);
  }
  for (let i = 0; i < 3; i++)
    for (let x = 0; x < W; x += 2) {
      const y = round(75 + i * 22 - 12 * sin(i * 12 + x / 23) - 6 * cos(x / 9) - hash(x + i) * 3);
      d.box(
        x,
        y,
        2,
        H - y,
        (night ? ['#473775', '#312961', '#222553'] : dam ? ['#5579aa', '#245b85', '#184362'] : ['#914e91', '#614282', '#343770'])[
          i
        ],
      );
      if (i === 0 && dam && y < 69) d.box(x, y, 2, (70 - y) * 0.6, '#ffe7e0');
    }
  if (!dam) {
    for (let x = 10; x < W; x += 9) {
      const h = round(hash(x) * 40) + 17;
      d.box(x, 151 - h, 8, 27 + h, navy);
      d.box(x + 1, 151 - h, 6, 1, steel);
      for (let j = 0; j < h - 5; j += 5)
        for (let b = 0; b < 2; b++) d.box(x + b * 3 + 1, 154 - h + j, 2, 2, hash(j + b + x) > 0.73 ? '#fda884' : '#464184');
    }
  } else {
    for (let i = 0; i < 34; i++) pine(d, 10 + i * 10, 103 + hash(i) * 11, 14 + hash(i + 120) * 21);
    for (let i = 0; i < 14; i++) pine(d, 266 + i * 6, 166, 19 + hash(i) * 26);
  }
  d.panel(0, 164, W, 12, blue, silver);
  for (let j = 0; j < 26; j++) {
    d.box(j * 14, 168, 12, 1, steel);
    d.box(j * 14, 169, 1, 4, ink);
  }
  d.box(0, 176, W, 28, navy);
  for (let j = 0; j < 160; j++) d.box(hash(j) * W, 177 + hash(j + 200) * 13, 3, 1, j % 4 ? blue : steel);
  return d.g.canvas;
}

type Build = (pair: string, place: (v: number) => void, dx?: number, dy?: number) => void;
function wire(d: Dots, x: number, y: number, u: number, v: number, live: boolean, t: number) {
  const len = u - x;
  for (let j = 0; j <= len; j++) {
    const cy = y + ((v - y) * j) / len + sin((j / len) * PI) * 8;
    d.box(x + j, cy, 1, 3, ink);
    d.box(x + j, cy, 1, 1, live ? sun : steel);
    if (live && (j + len * 4 - floor(t * 60)) % len === 0) d.star(x + j, cy, cream, 3);
  }
}
function water(d: Dots, x: number, y: number, w: number, h: number, t: number) {
  d.box(x, y, w, h, '#1989c6');
  d.box(x, y, w, h * 0.41, '#1bb1cb');
  d.box(x, y, w, 3, mint);
  d.box(x, y, w, 1, cream);
  for (let j = 0; j < w * 0.77; j++) {
    const v = (hash(j) * w + t * (4 + (j % 6))) % (w - 8);
    d.box(x + v, y + 2 + hash(j + 900) * (h - 3), 2 + (j % 6), 1, [teal, silver, mint, blue][j % 4]);
  }
}
function damScene(d: Dots, add: Build, has: (p: string) => boolean, t: number) {
  const flow = ['수水', '문門', '류流', '하下'].every(has),
    spinning = flow && has('차車'),
    power = spinning && ['력力', '기機', '발發'].every(has);
  const live = power && has('전電');
  // A section through the concrete wall, with penstock and tailwater at different levels.
  for (let j = 0; j < 12; j++) {
    const y = 56 + j * 9;
    d.panel(77, y, 30 + j * 2, 9, j % 2 ? '#46699c' : '#597fae', steel);
    d.box(80, y + 1, 6, 6, '#89bbda');
    d.box(94 + j * 2, y + 4, 5, 1, navy);
  }
  for (const x of [78, 90, 103, 116]) d.box(x, 47, 2, 15, ink);
  d.panel(73, 57, 50, 7, blue, silver);
  d.box(76, 48, 44, 2, sun);
  for (let i = 0; i < 6; i++) d.box(79 + i * 7, 59, 4, 2, orange);
  add(
    '수水',
    (v) => {
      const y = 164 - round(v * 91);
      if (y > 159) return;
      water(d, 9, y, 68, 164 - y, t);
      d.panel(64, y - 7, 6, 14, coral, cream);
      d.box(64, y - 3, 6, 3, cream);
      for (let j = 0; j < 6; j++) d.box(74, y + 3 + j * 12, 3, 2, cream);
    },
    0,
    0,
  );
  add(
    '하下',
    (v) => {
      const length = round(199 * v);
      if (length < 10) return;
      water(d, 143, 166, length, 20, t * 2);
      for (const x of [159, 221, 269, 296, 320])
        if (x < 142 + length) {
          d.oval(x, 184, 9, 3, navy);
          d.oval(x - 1, 182, 7, 2, steel);
        }
    },
    0,
    0,
  );
  add('문門', () => {
    for (const x of [99, 120]) d.panel(x, 57, 6, 52, navy, silver);
    d.panel(95, 52, 35, 8, coral, sun);
    d.panel(110, 47, 5, 32, steel, silver);
    const y = flow ? 64 : 80;
    d.panel(104, y, 17, 21, coral, cream);
    for (let j = 0; j < 3; j++) d.box(105, y + 3 + 6 * j, 15, 2, wine);
    d.lamp(113, 56, true, flow ? mint : orange);
    d.ring(112, 45, 6, ink, 3);
    d.ring(112, 45, 6, orange, 2);
    d.line(107, 45, 118, 45, sun, 2);
  });
  add(
    '류流',
    () => {
      const path = [
        [81, 94],
        [124, 94],
        [151, 111],
        [165, 111],
      ];
      for (const [width, c] of [
        [15, ink],
        [12, steel],
        [8, flow ? teal : navy],
      ] as const)
        for (let j = 1; j < path.length; j++) {
          const [x, y] = path[j - 1],
            [X, Y] = path[j],
            off = floor(width / 2);
          d.line(x - off, y - off, X - off, Y - off, c, width);
        }
      for (const x of [85, 119, 157]) d.panel(x, x === 157 ? 102 : 85, 4, 18, blue, silver);
      if (flow) {
        for (let j = 0; j < 9; j++) {
          const n = (t * 44 + j * 10) % 87;
          d.box(82 + n, 92 + Math.min(17, Math.max(0, (n - 42) * 0.63)), 4, 2, ice);
        }
        for (let j = 0; j < 23; j++) {
          d.box(163 + j * 0.92, 108 + (j * j) / 10, 7, 5, teal);
          d.box(164 + j * 0.92, 108 + (j * j) / 10, 3, 3, (floor(t * 26) + j) % 7 < 3 ? cream : mint);
        }
        for (let j = 0; j < 12; j++) d.box(173 + hash(j) * 30, 164 + sin(t * 5 + j) * 4, 4, 2, ice);
      }
    },
    -55,
    0,
  );
  add('송送', () => {
    const x = 301;
    for (const s of [-1, 1]) {
      d.line(x, 43, x + s * 21, 162, ink, 4);
      d.line(x, 43, x + s * 21, 162, steel, 2);
      d.panel(x + s * 20 - 7, 158, 15, 6, blue, silver);
      for (let i = 0; i < 6; i++) d.line(x + s * i * 3, 56 + i * 16, x - s * (i + 1) * 3, 72 + i * 16, steel, 2);
    }
    for (const y of [63, 87]) {
      d.panel(x - 21, y, 43, 4, blue, silver);
      for (const i of [-1, 1]) d.panel(x + i * 18 - 2, y + 4, 6, 6, teal, ice);
    }
    d.lamp(x, 44, true, coral);
  });
  add(
    '선線',
    () => {
      d.panel(213, 69, 6, 42, blue, silver);
      d.panel(207, 71, 19, 4, coral, sun);
      for (let i = 0; i < 2; i++) {
        const lit = live && has('송送');
        wire(d, 216, 75 + 13 * i, 284, 69 + i * 24, lit, t);
        wire(d, 284, 69 + i * 24, 339, 60 + i * 28, lit, t + 0.4);
      }
    },
    65,
    0,
  );
  add('기機', () => {
    d.panel(204, 107, 54, 57, blue, silver);
    d.panel(200, 103, 62, 8, coral, rose);
    d.panel(210, 112, 42, 50, navy, steel);
    for (let i = 0; i < 6; i++) d.box(210 + i * 7, 106, 3, 3, sun);
    for (const x of [205, 253]) d.box(x, 112, 2, 47, steel);
    d.panel(201, 159, 60, 5, steel, ice);
  });
  add(
    '력力',
    () => {
      d.panel(163, 137, 70, 9, blue, silver);
      for (let i = 0; i < 10; i++) d.box(166 + i * 7, 139 + sin((spinning ? t * 6 : 0) + i) * 2, 3, 3, orange);
    },
    55,
    0,
  );
  add(
    '차車',
    () => {
      const a = spinning ? t * 2.35 : 0;
      d.rotor(163, 141, 22, a, 10);
      d.ring(163, 141, 23, copper, 3);
      d.ring(163, 141, 22, sun, 2);
      for (let j = 0; j < 10; j++) d.box(163 + cos(a + (j * tau) / 10) * 21, 141 + sin(a + (j * tau) / 10) * 21, 2, 2, cream);
      d.oval(164, 142, 5, 5, orange);
      d.oval(163, 141, 3, 3, cream);
    },
    0,
    55,
  );
  add('발發', () => {
    d.panel(213, 122, 37, 32, copper, orange);
    for (let i = 0; i < 7; i++) d.panel(214 + i * 5, 121, 4, 33, copper, sun);
    d.oval(231, 138, 12, 12, ink);
    d.ring(231, 138, 12, power ? cream : orange);
    const a = power ? t * 4 : 0;
    for (const s of [-1, 1]) d.line(230, 137, 230 + s * cos(a) * 9, 137 + s * sin(a) * 9, s === 1 ? coral : teal, 4);
    if (power) d.star(231, 138, sun, 4);
  });
  add(
    '전電',
    () => {
      d.panel(253, 123, 24, 40, teal, ice);
      d.panel(256, 126, 18, 21, navy, steel);
      for (let j = 0; j < 4; j++) d.box(259, 129 + j * 4, 12, 2, live ? (j === 0 ? sun : mint) : blue);
      d.lamp(265, 154, live, sun, 3);
    },
    48,
    0,
  );
}

function parkScene(d: Dots, add: Build, has: (p: string) => boolean, t: number) {
  const wind = has('풍風') && has('차車');
  const backup = wind && ['발發', '축蓄', '지池'].every(has);
  const lit = backup && ['전電', '류流', '점點', '등燈'].every(has);
  const turn = parkParts.every((p) => has(p.pair));
  const a = turn ? t * 0.185 : 0;
  const x = 213,
    y = 90,
    r = 57;
  add('풍風', () => {
    d.tri(51, 50, 16, 74, ink);
    d.tri(51, 52, 13, 72, silver);
    d.tri(55, 69, 6, 53, steel);
    d.panel(47, 53, 9, 63, steel, silver);
    d.box(51, 60, 31, 2, ink);
    for (let i = 0; i < 14; i++) d.box(78 + i, 57 + sin(t * 4 - i * 0.3), 1, 6 - i * 0.23, i % 6 < 3 ? coral : cream);
  });
  add(
    '차車',
    () => {
      const z = wind ? t * 1.1 : 0;
      for (let j = 0; j < 4; j++) {
        const k = z + j * PI * 0.5,
          c = cos(k),
          s = sin(k);
        d.line(51, 61, 51 + 29 * c, 61 + 29 * s, ink, 2);
        for (let m = 8; m < 29; m++) {
          d.line(51 + c * m, 61 + s * m, 51 + c * m - 6 * s, 61 + s * m + 6 * c, m > 24 ? coral : cream, 2);
          if (m % 5 === 0) d.line(51 + c * m, 61 + s * m, 51 + c * m - 6 * s, 61 + s * m + 6 * c, orange);
        }
      }
      d.oval(51, 61, 5, 5, wine);
      d.ring(51, 61, 5, sun);
      d.oval(51, 61, 2, 2, cream);
    },
    -52,
    0,
  );
  add('발發', () => {
    d.panel(30, 106, 39, 21, blue, silver);
    d.panel(28, 102, 43, 6, coral, sun);
    d.rotor(45, 117, 8, wind ? t * 2 : 0, 5);
    d.lamp(61, 117, wind, mint, 3);
  });
  add(
    '지池',
    () => {
      for (let i = 0; i < 3; i++) {
        const u = 32 + i * 12;
        d.panel(u, 132, 11, 30, teal, ice);
        d.panel(u + 3, 129, 5, 4, steel, cream);
        for (let j = 0; j < 5; j++) d.box(u + 2, 155 - j * 5, 7, 3, backup && j < 4 + (floor(t * 2 + i) % 2) ? mint : blue);
      }
    },
    0,
    60,
  );
  add('축蓄', () => {
    d.panel(69, 134, 29, 28, blue, silver);
    d.panel(72, 138, 23, 18, navy, ink);
    d.line(84, 139, 79, 146, sun, 3);
    d.line(79, 146, 87, 146, sun, 2);
    d.line(87, 146, 82, 153, sun, 2);
    d.box(64, 149, 9, 3, orange);
    d.lamp(92, 157, backup, mint);
  });
  add(
    '전電',
    () => {
      d.panel(15, 167, 320, 7, navy, steel);
      for (let i = 0; i < 61; i++) d.box(20 + i * 5, 169, 4, 2, lit ? ((i - floor(t * 26)) % 12 === 0 ? cream : orange) : copper);
      for (const u of [88, 116, 146, 265, 307]) d.panel(u - 2, 159, 5, 12, teal, ice);
    },
    -140,
    0,
  );
  add('류流', () => {
    d.panel(101, 132, 32, 31, blue, silver);
    d.panel(104, 135, 26, 22, navy, steel);
    d.oval(117, 146, 10, 9, cream);
    d.line(116, 151, lit ? 123 : 109, 142, coral, 2);
    d.oval(117, 151, 2, 2, ink);
    for (let j = 0; j < 5; j++) d.box(109 + j * 4, 140 + Math.abs(j - 2), 1, 2, navy);
  });
  add(
    '력力',
    () => {
      for (const s of [-1, 1]) {
        const u = x + s * 38;
        d.line(x - 5, y, u - 5, 157, ink, 10);
        d.line(x - 3, y, u - 3, 157, blue, 7);
        d.line(x - 3, y, u - 3, 157, ice, 2);
        d.panel(u - 11, 157, 23, 7, steel, silver);
      }
    },
    0,
    77,
  );
  add(
    '기機',
    () => {
      d.panel(250, 135, 33, 25, teal, ice);
      d.panel(255, 130, 20, 5, blue, silver);
      for (let j = 0; j < 6; j++) d.box(254 + j * 4, 139, 2, 17, blue);
      d.lamp(277, 146, turn, mint);
    },
    55,
    0,
  );
  add('동動', () => {
    for (const [u, v, size, s] of [
      [255, 148, 8, -2],
      [239, 139, 11, 1],
    ]) {
      d.rotor(u, v, size, turn ? t * s : 0, 7);
      d.ring(u, v, size, orange, 2);
    }
    d.line(236, 132, 211, 93, ink, 4);
    d.line(236, 132, 211, 93, orange);
  });
  add(
    '회回',
    () => {
      for (const size of [r, r * 0.78, r * 0.39]) {
        d.ring(x, y, size, ink, 4);
        d.ring(x, y, size, size === r ? coral : sun, 2);
      }
      for (let j = 0; j < 12; j++) {
        const k = a + (j * tau) / 12;
        d.line(x, y, x + r * cos(k), y + r * sin(k), navy, 3);
        d.line(x, y, x + r * cos(k), y + r * sin(k), ice);
        for (const s of [-1, 1])
          d.line(
            x + r * cos(k),
            y + r * sin(k),
            x + r * 0.78 * cos(k + (s * PI) / 12),
            y + r * 0.78 * sin(k + (s * PI) / 12),
            rose,
          );
      }
    },
    0,
    -135,
  );
  add('전轉', () => {
    d.oval(x, y, 13, 13, ink);
    d.oval(x, y, 11, 11, wine);
    d.ring(x, y, 11, sun);
    for (let i = 0; i < 5; i++) {
      const k = a + (i * tau) / 5 - PI / 2;
      d.line(x + 8 * cos(k), y + 8 * sin(k), x + 8 * cos(k + tau * 0.4), y + 8 * sin(k + tau * 0.4), sun, 2);
    }
  });
  add('간間', () => {
    d.panel(298, 79, 27, 83, blue, rose);
    for (let j = 0; j < 3; j++) d.panel(294, 99 + j * 23, 35, 4, steel, silver);
    d.tri(311, 43, 20, 30, wine);
    d.tri(307, 48, 11, 25, coral);
    d.box(311, 35, 1, 12, sun);
    d.box(312, 35, 10, 6, rose);
    d.panel(294, 71, 35, 6, coral, sun);
    d.oval(311, 87, 12, 12, ink);
    d.oval(311, 87, 10, 10, cream);
    d.line(311, 87, 311, 80, navy, 2);
    d.line(311, 87, 316, 90, coral, 2);
    for (let j = 0; j < 3; j++) d.panel(301 + 8 * j, 134, 5, 10, lit ? sun : blue, silver);
  });
  add(
    '관觀',
    () => {
      d.panel(285, 116, 50, 9, blue, sun);
      for (let i = 0; i < 7; i++) d.box(288 + i * 7, 109, 2, 7, ice);
      d.line(287, 108, 332, 108, cream);
      d.line(299, 116, 306, 102, orange, 2);
      d.line(313, 116, 306, 102, orange, 2);
      d.line(297, 105, 317, 99, ink, 6);
      d.line(297, 105, 317, 99, teal, 3);
      d.panel(315, 96, 6, 10, ice, cream);
    },
    48,
    0,
  );
  add('등燈', () => {
    for (let j = 0; j < 60; j++) {
      const k = a + (j * tau) / 60;
      const u = x + r * cos(k),
        v = y + r * sin(k);
      if (j % 5 === 0) d.lamp(u, v, lit, lights[(j / 5) % 6], 2);
      else d.box(u, v, 2, 2, lit ? ((floor(t * 9) - j) % 7 ? sun : cream) : blue);
    }
    for (let i = 0; i < 13; i++) d.lamp(28 + i * 25, 179, lit, lights[i % 6], 2);
  });
  add(
    '람覽',
    (v) => {
      for (let i = 0; i < 12; i++) {
        const k = a + (i * tau) / 12;
        cabin(d, x + r * cos(k), y + r * sin(k) - round(90 * (1 - ease(v * 1.5 - i * 0.045))), lights[i % 6], lit, i === 9);
      }
    },
    0,
    0,
  );
  add('점點', () => {
    d.panel(136, 141, 19, 21, blue, steel);
    d.panel(141, 137, 9, 17, navy, ice);
    d.panel(138, lit ? 139 : 147, 15, 7, lit ? mint : coral, cream);
    d.lamp(146, 157, lit, sun);
  });
}
export class PowerBayArt {
  private d: Dots;
  private day: HTMLCanvasElement;
  private night?: HTMLCanvasElement;
  private rig: ReturnType<typeof constructionRig>;
  private ghost: HTMLCanvasElement;
  private dam: boolean;
  constructor(canvas: HTMLCanvasElement, dam: boolean) {
    canvas.width = W * 2;
    canvas.height = H * 2;
    this.dam = dam;
    this.d = new Dots(canvas);
    this.d.g.scale(2, 2);
    this.rig = constructionRig(this.d.g);
    this.day = sky(dam, false);
    if (!dam) this.night = sky(false, true);
    const template = layer();
    const paint = dam ? damScene : parkScene;
    paint(
      template,
      (_id, f) => f(1),
      () => false,
      0,
    );
    this.ghost = template.g.canvas;
  }
  draw(items: readonly AssemblyPart[], piece: AssemblyPart | undefined, t: number, now: number) {
    const placed = new Set(items.map((p) => p.pair));
    const at = (key: string) => (!placed.has(key) ? 0 : key === piece?.pair ? ease((t - 0.25) / 0.36) : 1);
    const d = this.d,
      c = d.g;
    c.drawImage(this.day, 0, 0, W, H);
    const dusk = at('야夜');
    if (dusk && this.night) {
      c.drawImage(this.night, 0, 0, 2 * W, round(2 * H * dusk), 0, 0, W, round(H * dusk));
      for (let j = 0; j < 8; j++) d.star(30 + hash(j) * 290, 29 + hash(j + 812) * 49, mint, round(1 + sin(now * 2 + j)));
    }
    if (items.length < (this.dam ? damParts : parkParts).length || t < 0.61) {
      c.globalAlpha = 0.21;
      c.drawImage(this.ghost, 0, 0, W, H);
      c.globalAlpha = 1;
    }
    const add: Build = (key, paint, dx = 0, dy = -90) => {
      const v = at(key);
      if (!v) return;
      if (v < 1) {
        c.save();
        c.translate(round(dx * (1 - v)), round(dy * (1 - v)));
      }
      paint(v);
      if (v < 1) c.restore();
    };
    const paint = this.dam ? damScene : parkScene;
    paint(d, add, (key) => at(key) === 1, now);
    this.rig(items.length === (this.dam ? damParts : parkParts).length, piece, placed, t, now);
  }
}
