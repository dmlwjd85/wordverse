// The night sky is the same one the child will fly into on the word map.
export function lake(canvas: HTMLCanvasElement) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = Math.min(1.5, devicePixelRatio || 1, Math.sqrt(2100000 / (w * h)));
  if (!w || !h) return;
  const width = Math.round(w * d),
    height = Math.round(h * d);
  if (canvas.width === width && canvas.height === height && canvas.dataset.painted) return;
  canvas.width = width;
  canvas.height = height;
  canvas.dataset.painted = 'true';
  const c = canvas.getContext('2d')!;
  c.scale(d, d);
  let seed = 612;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const y = Math.round(h * 0.61),
    scale = Math.min(h, w * 1.45);
  function wash(top: number, bottom: number, colors: string[]) {
    const g = c.createLinearGradient(0, top, 0, bottom);
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
    c.fillStyle = g;
    c.fillRect(0, top, w, bottom - top);
  }
  wash(0, y, ['#060a2770', '#13135705', '#32338857', '#556aedd6', '#ffafb9']);
  function light(x: number, t: number, r: number, col: string) {
    const g = c.createRadialGradient(x, t, 0, x, t, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + '00');
    c.fillStyle = g;
    c.fillRect(x - r, t - r, 2 * r, 2 * r);
  }
  light(w / 2, y, 0.32 * scale, '#fff5b8dc');
  for (let i = 0; i < 4; i++) {
    const horizon = y + i * scale * 0.012;
    const color = ['#6f69b9', '#414795', '#202d6d', '#0b1743'][i];
    const ridge = (x: number) => {
      const t = x / w;
      return (
        horizon -
        scale *
          (0.13 +
            i * 0.016 +
            0.036 * Math.sin(23 * t + 2 * i) +
            0.012 * Math.sin(68 * t + 2 * i) +
            0.005 * Math.sin(t * 135)) *
          (Math.abs(t - 0.5) * 2) ** (1 + i * 0.62) -
        rand() * 2 +
        (i - 1) * 0.014 * scale
      );
    };
    c.beginPath();
    c.moveTo(0, horizon);
    for (let x = 0; x <= w; x++) c.lineTo(x, ridge(x));
    c.lineTo(w, horizon);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    if (i < 2) continue;
    for (let x = 0; x < w; x += 1 + rand() * 3) {
      const base = ridge(x) + 4;
      if (base >= horizon) continue;
      const size = (5 + rand() ** 2 * (i === 3 ? 0.098 : 0.035) * scale) * Math.abs(x / w - 0.5) * 2;
      c.beginPath();
      for (let a = 0; a < 4; a++) {
        const b = base - size * (0.56 - a * 0.19),
          half = size * (0.082 + a * 0.023);
        c.moveTo(x, b - 0.43 * size);
        c.lineTo(x - half, b);
        c.lineTo(x + half, b);
      }
      c.fill();
    }
  }
  const line = y + 0.036 * scale;
  wash(line, h, ['#858beb', '#334d9c', '#152b6d', '#0b1742', '#040a25']);
  light(w / 2, line, 0.33 * scale, '#ffafce98');
  // Break up the reflected ridges and the path of starlight with ripples.
  // Take one snapshot of the shore. Reading the destination canvas back
  // for every ripple forces a GPU flush on each row in some browsers.
  const shore = document.createElement('canvas');
  shore.width = width;
  shore.height = Math.ceil(line * d);
  shore.getContext('2d')!.drawImage(canvas, 0, 0);
  for (let n = 0; n < h - line; n += 2) {
    const offset = Math.max(0, line - n * 1.5 - rand() * 6);
    c.globalAlpha = 0.65 * Math.exp((-n / scale) * 7);
    c.drawImage(shore, 0, offset * d, width, 2 * d, (rand() - 0.5) * n * 0.24, line + n, w, 2.1);
  }
  c.globalAlpha = 1;
  for (let j = 0; j < w * 3; j++) {
    const t = rand(),
      centered = j % 3 === 0;
    const x = centered ? w * 0.5 + (rand() + rand() - 1) * (0.06 + t * 0.2) * scale : rand() * w;
    c.fillStyle = centered ? '#ffe8b4' : '#9fd5ff';
    c.globalAlpha = rand() * (1 - t) ** 2 * (centered ? 0.94 : 0.44);
    c.fillRect(x, line + t * (h - line), 2 + rand() * (3 + t * 44), 0.7 + rand() * 1.5);
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 86; i++) {
    const x = rand() * w,
      t = h * (0.46 + rand() * 0.5);
    const r = rand() ** 3 * 2 + 0.5;
    light(x, t, r * 7, '#ffd67a64');
    c.fillStyle = '#fff3ad';
    c.beginPath();
    c.arc(x, t, r, 0, Math.PI * 2);
    c.fill();
  }
}
