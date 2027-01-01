// The sky is drawn once per card. Every line, reflection and sprite lives on the same pixel grid.
export const width = 432,
  height = 314;
export type Point = [number, number];
export type Planet = { char: string; gloss: string; color: string; spoken: string };
type Brush = CanvasRenderingContext2D;
type Ink = (x: number, y: number, color: string, w?: number, h?: number) => void;
const brush =
  (c: Brush): Ink =>
  (x, y, color, w = 1, h = 1) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
function line(dot: Ink, a: Point, b: Point, color: string, part = 1) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    n = Math.max(Math.abs(dx), Math.abs(dy), 1);
  for (let i = 0; i <= part * n; i++) dot(a[0] + (dx * i) / n, a[1] + (dy * i) / n, color);
}
function shine(dot: Ink, x: number, y: number, r: number, color: string) {
  dot(x - r, y, color, 2 * r + 1);
  dot(x, y - r, color, 1, 2 * r + 1);
  dot(x, y, '#ffffe9');
}
function script(c: Brush, word: string, x: number, y: number, size: number, color: string, outline = 0) {
  c.font = 'bold ' + size + 'px Galmuri11, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (outline) {
    c.lineJoin = 'round';
    c.lineWidth = outline;
    c.strokeStyle = '#090e32';
    c.strokeText(word, x, y);
  }
  c.fillStyle = color;
  c.fillText(word, x, y);
}
function pine(dot: Ink, x: number, y: number, h: number, ink: string) {
  dot(x, y - h, ink, 2, h);
  for (let d = 1; d < h - 3; d++) {
    const w = Math.floor(0.21 * d + (d % 6) * 0.45);
    dot(x - w, y - h + d, ink, 2 * w + 1);
  }
}
export function landscape(date: string, page: string) {
  const layer = document.createElement('canvas');
  layer.width = width;
  layer.height = height;
  const c = layer.getContext('2d')!,
    dot = brush(c);
  let seed = 3521;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  dot(0, 0, '#ffedbf', width, height);
  for (let x = -height; x < width; x += 20)
    for (let y = 0; y < height; y++) dot(x + y, y, (x + height) % 40 ? '#f97477' : '#3981a1', 9);
  dot(5, 5, '#ffeccc', width - 10, height - 10);
  c.save();
  c.beginPath();
  c.rect(8, 8, width - 16, height - 16);
  c.clip();
  const sky = [
    '#111333',
    '#161b45',
    '#192051',
    '#20265f',
    '#262e70',
    '#30367e',
    '#423e8d',
    '#5f4898',
    '#815398',
    '#a95e93',
    '#d57488',
    '#ff9986',
    '#ffc38f',
  ];
  for (let y = 0; y < 263; y++) {
    const a = (y / 262) ** 1.55 * (sky.length - 1);
    dot(8, y, sky[Math.floor(a)], width - 16);
    if (a % 1 > 0.7) for (let x = 0; x < width; x += 4) if (rnd() < (a % 1) - 0.55) dot(x, y, sky[Math.ceil(a)], 2);
  }
  // A ribbon of stardust winds up from the setting sun.
  for (let j = 0; j < 42000; j++) {
    const x = Math.floor(rnd() * width),
      z = rnd() + rnd() + rnd() - 1.5;
    const y = 201 - x * 0.58 + 16 * Math.sin(x / 38) + z * 53;
    dot(x, y, j % 4 ? '#427ff51c' : '#52dfff35', 1 + Math.floor(rnd() * 3), 2);
  }
  for (let i = 0; i < 790; i++) {
    const x = 10 + rnd() * 410,
      y = 9 + rnd() * 212;
    if (i % 39 === 0) shine(dot, x, y, 1 + (i % 4), i % 2 ? '#fff29b' : '#a6fff7');
    else dot(x, y, ['#c5eeff66', '#fffbe8', '#8da3ed', '#ffd281'][i % 4]);
  }
  // Sun, cloud banks, snow lines and reflections.
  for (let y = -17; y <= 17; y++) {
    const r = Math.round(Math.sqrt(289 - y * y));
    dot(313 - r, 237 + y, y < 0 ? '#fff7bb' : '#ffd593', 2 * r + 1);
  }
  for (let i = 0; i < 78; i++)
    dot(rnd() * width, 207 + rnd() * 39, i % 3 ? '#ffc49f77' : '#d979a2', Math.floor(5 + rnd() * 39), 1 + (i % 2));
  for (let j = 0; j < 3; j++)
    for (let x = 6; x < 428; x++) {
      const y = Math.round(
        234 +
          12 * j -
          15 * Math.abs(Math.sin(x * 0.044 + j * 4)) +
          10 * Math.sin(x * 0.029 + j * 2) +
          3 * Math.sin(x * 0.18) +
          rnd() * 2,
      );
      dot(x, y, ['#84538a', '#423973', '#263365'][j], 1, 265 - y);
      if (!j) dot(x, y, Math.cos(x * 0.044) > 0 ? '#ffae98' : '#c47fa5', 1, Math.floor(rnd() * 5 + 1));
      if (j === 2 && x % 4 === 0) pine(dot, x, y + 5, 6 + Math.floor(rnd() * 9), '#273363');
    }
  dot(8, 260, '#3e4f8a', 416, 51);
  for (let i = 0; i < 1150; i++) {
    const x = rnd() * 425,
      y = 260 + rnd() * 48;
    dot(
      x,
      y,
      Math.abs(x - 312) < rnd() * (y - 255) ? '#ffc58d' : ['#629ad0', '#383574', '#7165ac', '#31437b'][i % 4],
      Math.floor(rnd() * 15 + 1),
    );
  }
  // A tiny working railway viaduct, with lighted windows.
  for (let x = 0; x < width; x += 38) {
    dot(x, 270, '#101638', 7, 40);
    dot(x, 273, '#373566', 2, 34);
    for (let k = 0; k < 9; k++) dot(x - 9 + k, 270 + k, '#11183f', 25 - k * 2);
  }
  dot(8, 266, '#ffb069', 416, 2);
  dot(8, 268, '#161a40', 416, 4);
  for (let x = 8; x < 426; x += 6) dot(x, 269, '#6b4770', 3, 1);
  for (let x = 151; x <= 249; x += 32) {
    dot(x, 254, '#12183c', 31, 12);
    dot(x + 2, 252, '#ffcf92', 26, 2);
    dot(x + 1, 255, '#d8525d', 29, 8);
    dot(x + 1, 261, '#ffb95e', 29, 2);
    for (let k = 0; k < 4; k++) dot(x + 3 + k * 7, 256, k % 2 ? '#fff3ad' : '#ffcd62', 4, 4);
  }
  dot(277, 257, '#da565e', 4, 7);
  shine(dot, 281, 261, 4, '#ffcd74');
  // Beacon on the hill.
  for (let k = 0; k < 30; k++) {
    const r = 5 + Math.floor(k / 7);
    dot(80 - r, 214 + k, k % 14 < 7 ? '#fff0b7' : '#e26369', 2 * r + 1);
    dot(80 - r, 214 + k, '#403565', 4);
  }
  dot(71, 213, '#24204a', 19, 3);
  dot(74, 202, '#24204a', 13, 11);
  dot(76, 204, '#ffc966', 9, 8);
  shine(dot, 80, 208, 8, '#fff9d7');
  for (let i = 0; i < 9; i++) dot(80 - i, 195 + i, '#25204a', 2 * i + 1);
  dot(80, 191, '#f68166', 1, 5);
  for (let x = 0; x < width; x++) {
    const h = Math.round(Math.min(303 + 4 * Math.sin(x * 0.1), 239 + Math.abs(x - 75) ** 1.5 / 10, 238 + Math.abs(x - 438) * 0.75));
    dot(x, h, '#111a3c', 1, 314 - h);
    dot(x, h, '#343567', 1, 2);
    if (x % 7 === 0 && Math.abs(x - 80) > 14 && (x < 119 || x > 357)) pine(dot, x, h + 6, Math.round(12 + rnd() * 20), '#111a3c');
    if (x % 10 === 0 && (x < 65 || x > 384)) pine(dot, x, 317, Math.round(38 + rnd() * 61), '#0d1231');
  }
  c.restore();
  script(c, '별자리 여행', 78, 32, 18, '#ffeaaf', 3);
  script(c, date, 209, 32, 12, '#dbfaff', 3);
  if (page) script(c, page, 312, 32, 12, '#e6e8ff', 3);
  return layer;
}

const paths: Point[][] = [
  [[216, 122]],
  [
    [117, 156],
    [315, 93],
  ],
  [
    [79, 139],
    [207, 81],
    [339, 154],
  ],
  [
    [58, 154],
    [155, 79],
    [259, 159],
    [366, 101],
  ],
  [
    [54, 115],
    [129, 169],
    [214, 74],
    [292, 161],
    [375, 104],
  ],
  [
    [46, 150],
    [111, 76],
    [179, 135],
    [242, 183],
    [302, 81],
    [381, 148],
  ],
  [
    [42, 142],
    [98, 77],
    [153, 161],
    [214, 108],
    [265, 182],
    [324, 93],
    [389, 151],
  ],
  [
    [41, 152],
    [84, 77],
    [140, 149],
    [194, 79],
    [239, 175],
    [287, 113],
    [336, 180],
    [390, 97],
  ],
  [
    [40, 148],
    [82, 77],
    [130, 154],
    [175, 82],
    [217, 167],
    [260, 82],
    [299, 161],
    [343, 85],
    [392, 153],
  ],
];
function globe(c: Brush, dot: Ink, p: Point, planet: Planet, r: number, tick: number) {
  const [x, y] = p;
  const shade = ['#161536', '#35285c', '#5b4793', '#a277b3', '#ffe1ae'];
  for (let a = -r; a <= r; a++) {
    const w = Math.floor(Math.sqrt(r * r - a * a));
    dot(x - w - 1, y + a, '#0e153e', 2 * w + 3);
    dot(x - w, y + a, shade[1], 2 * w + 1);
    dot(x - w, y + a, planet.color, 2 * w + 1);
    if (w > 2) {
      dot(x - w + 1, y + a, '#14173996', 2 * w - 1);
      if (a > 0) dot(x - w + 1, y + a, '#10123672', 2 * w - 1);
      dot(x - w + 1, y + a, '#ffffff60', Math.max(1, Math.floor(w * 0.24)));
      dot(x + w - 3, y + a, '#1f183985', 3);
    }
    if (w > 9 && (a + 1) % 7 === 0) dot(x - w + 2, y + a, '#feffff64', 5);
  }
  dot(x - 9, y - r + 4, '#fffce1', 7, 2);
  script(c, planet.char, x, y + 1, Math.min(29, r + 5), planet.color, 4);
  if (tick >= 0 && tick < 0.95) {
    for (let i = 0; i < 12; i++) {
      const k = (i / 6 + tick * 0.23) * Math.PI,
        d = r + 2 + tick * (12 + (i % 3) * 4);
      shine(dot, x + Math.cos(k) * d, y + Math.sin(k) * d, Math.round((1 - tick) * 2), '#fff699');
    }
  }
}
export function drawSky(c: Brush, bg: HTMLCanvasElement, list: Planet[], time: number) {
  const dot = brush(c),
    path = paths[list.length - 1];
  c.drawImage(bg, 0, 0);
  const r = list.length < 5 ? 29 : list.length < 8 ? 24 : 21;
  for (let i = 1; i < path.length; i++) {
    const t = Math.min(1, time - i + 0.78);
    if (t <= 0) break;
    const [x, y] = path[i - 1],
      [u, v] = path[i];
    for (let dy = -2; dy <= 2; dy++)
      line(dot, [x, y + dy], [u, v + dy], dy === 0 ? '#fffbd5' : Math.abs(dy) === 1 ? '#75f6ff' : '#65cef477', t);
    if (t < 1) {
      for (let k = 0; k < 9; k++) {
        const a = Math.max(0, t - 0.023 * k);
        shine(dot, x + (u - x) * a, y + (v - y) * a, k === 0 ? 6 : k < 4 ? 2 : 0, k === 0 ? '#fffbc4' : '#ffe181');
      }
    }
  }
  for (let i = 0; i < list.length && i <= time; i++) globe(c, dot, path[i], list[i], r, time - i);
  const finish = Math.min(1, Math.max(0, (time - list.length + 0.6) * 1.6));
  if (finish > 0) {
    const y = Math.round(17 - 9 * Math.sin(Math.PI * finish));
    c.save();
    c.globalAlpha = finish;
    dot(362, y, '#fff3cf', 48, 43);
    for (let i = 0; i < 48; i += 5) {
      dot(362 + i, y, '#171841', 2, 2);
      dot(362 + i, y + 41, '#171841', 2, 2);
      if (i < 41) {
        dot(362, y + i, '#171841', 2, 2);
        dot(408, y + i, '#171841', 2, 2);
      }
    }
    dot(366, y + 4, '#3b3974', 40, 35);
    for (let j = -10; j <= 10; j++) {
      const d = Math.floor(Math.sqrt(100 - j * j));
      dot(386 - d, y + 21 + j, j < 0 ? '#ffd488' : '#ed8256', 2 * d + 1);
    }
    line(dot, [370, y + 27], [402, y + 15], '#fff5d3');
    line(dot, [370, y + 28], [402, y + 16], '#fff5d3');
    shine(dot, 399, y + 10, 3, '#97ffff');
    c.restore();
  }
}
