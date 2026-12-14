import { places, type Place } from './places';

// Logical coordinates are centred on the open space above the question.
// No letter or answer is baked into the drawing.
export function paintLandscape(
  canvas: HTMLCanvasElement,
  place: Place,
  x: number,
  y: number,
  scale: number,
) {
  const c = canvas.getContext('2d')!;
  const d = Math.min(devicePixelRatio || 1, 2);
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  canvas.width = Math.round(w * d);
  canvas.height = Math.round(h * d);
  c.setTransform(d * scale, 0, 0, d * scale, x * d, y * d);
  const L = -x / scale - 2,
    R = (w - x) / scale + 2,
    T = -y / scale - 2,
    B = (h - y) / scale + 2;
  const width = R - L;
  const { habitat: k } = place;
  let seed = 479;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  type Fill = string | CanvasGradient;
  function fill(color: Fill) {
    c.fillStyle = color;
    c.fill();
  }
  function area(top: number, bottom: number, paint: Fill) {
    c.fillStyle = paint;
    c.fillRect(L, top, width, bottom - top);
  }
  function blend(top: number, down: number, ...list: string[]) {
    const g = c.createLinearGradient(0, top, 0, down);
    list.forEach((a, i) => g.addColorStop(i / (list.length - 1), a));
    return g;
  }
  function blob(a: number, b: number, r: number, v: number, col: Fill, angle = 0) {
    c.beginPath();
    c.ellipse(a, b, r, v, angle, 0, 2 * Math.PI);
    fill(col);
  }
  function glow(a: number, b: number, r: number, hex: string) {
    const g = c.createRadialGradient(a, b, 0, a, b, r);
    g.addColorStop(0, hex);
    g.addColorStop(1, hex.slice(0, 7) + '00');
    blob(a, b, r, r, g);
  }
  function path(color: Fill, ...points: number[]) {
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    fill(color);
  }
  function stars() {
    for (let i = 0; i < width * 0.18; i++) {
      const a = L + rnd() * width,
        b = T + rnd() * -T;
      const r = 0.3 + rnd() ** 4 * 1.45;
      blob(a, b, r, r, '#fffddecc');
      if (r > 1.2) glow(a, b, 12, '#a9ceff88');
    }
  }
  function cloud(a: number, b: number, size: number) {
    const g = blend(b - size * 0.25, b + size * 0.06, '#fffff5', '#fff3e3', '#afc9eb');
    c.save();
    c.translate(a, 0);
    c.beginPath();
    for (let j = 0; j < 18; j++) {
      const t = rnd() - 0.5;
      const z = size * (0.035 + rnd() * 0.21) * (0.99 - Math.abs(t) * 1.66);
      c.moveTo(size * t + z * 1.6, b - z * 0.27);
      c.ellipse(size * t, b - z * 0.27, z * 1.6, z, 0, 0, Math.PI * 2);
    }
    c.moveTo(size * 0.57, b);
    c.ellipse(0, b, size * 0.57, size * 0.046, 0, 0, Math.PI * 2);
    fill(g);
    c.restore();
  }
  function pine(a: number, b: number, size: number, color: string) {
    c.fillStyle = '#45314d';
    c.fillRect(a - size * 0.025, b - size * 0.32, size * 0.05, size * 0.32);
    for (let i = 0; i < 4; i++) {
      const y = b - size * (1 - i * 0.17),
        q = size * (0.125 + i * 0.04);
      path(color, a, y, a - q, y + size * 0.39, a + q, y + size * 0.39);
    }
  }
  function mountains(base: number, peak: number, color: string) {
    const give = Math.max(200, Math.min(-L, R));
    c.beginPath();
    c.moveTo(L, base + 10);
    for (let a = L; a <= R + 5; a += 4) {
      const weight =
        0.5 + 0.17 * Math.sin(a / 68 + peak) + 0.11 * Math.sin(a / 29) + 0.025 * Math.cos(a / 11);
      c.lineTo(a, base - peak * (weight * Math.min(1, Math.abs(a) / give + 0.06)) - rnd() * 2);
    }
    c.lineTo(R, base + 10);
    fill(color);
  }
  function sun(a: number, b: number, r: number, moon = false) {
    glow(a, b, r * 4, moon ? '#b3eaff99' : '#fff7a5cd');
    glow(a, b, r * 1.7, moon ? '#bcedffbe' : '#fff4c5ef');
    blob(a, b, r, r, moon ? '#fffde6' : '#ffffda');
    if (moon)
      for (let j = 0; j < 9; j++)
        blob(
          a + (rnd() - 0.5) * r * 1.36,
          b + (rnd() - 0.5) * r * 1.33,
          1 + rnd() * 6,
          1 + rnd() * 5,
          '#c5dbd93d',
        );
  }
  function water(level: number, sx: number, night = false) {
    area(
      level,
      B,
      night
        ? blend(level, B, '#9077b0', '#364687', '#173274', '#061130')
        : blend(level, B, '#81eaee', '#1cadd5', '#156dbe', '#073e88', '#132050'),
    );
    for (let i = 0; i < width * 2; i++) {
      const t = rnd() ** 2,
        a = L + rnd() * width,
        b = level + t * (B - level),
        len = 1 + rnd() * (4 + t * 42);
      blob(a, b, len, 0.18 + rnd() * (0.52 + t * 1.3), i % 3 ? '#f5ffff54' : '#1354a533');
    }
    for (let i = 0; i < 285; i++) {
      const t = rnd() ** 2,
        a = sx + (rnd() + rnd() - 1) * (25 + t * 122);
      blob(
        a,
        level + t * (B - level),
        0.5 + rnd() * 11,
        0.2 + rnd() * 0.98,
        night ? '#e2f4ffa6' : '#fff8c1bf',
      );
    }
  }
  function ocean() {
    const night = k === 'moon',
      dawn = place === places.sunrise;
    const sx = night || dawn ? 0 : -Math.min(235, -L * 0.69);
    const horizontal = night ? 2 : 18;
    area(
      T,
      B,
      night
        ? blend(T, 10, '#070c38', '#25286f', '#92588f', '#f69999')
        : dawn
          ? blend(T, 8, '#272460', '#9d6bbd', '#ff7f7c', '#ffe593')
          : blend(T, 28, '#143e93', '#2195eb', '#67daff', '#fff1b8'),
    );
    if (night) stars();
    else
      for (let j = 0; j < width / 105; j++) cloud(L + width * rnd(), -156 + rnd() * 122, 56 + rnd() * 185);
    sun(sx, dawn ? 8 : night ? -60 : -68, night ? 36 : dawn ? 51 : 28, night);
    if (k !== 'sea') {
      mountains(12, 170, night ? '#523e83' : '#649ac1');
      mountains(16, 113, night ? '#292767' : '#358795');
      mountains(19, 62, night ? '#151d53' : '#145b70');
      for (let j = 0; j < width * 0.36; j++) {
        const a = L + width * rnd();
        if (Math.abs(a) < Math.min(127, -L * 0.72)) continue;
        pine(
          a,
          21,
          8 + Math.min(Math.abs(a) / Math.max(R, 1), 1) * rnd() ** 2 * 74,
          night ? '#10183c' : '#10516a',
        );
      }
    }
    water(horizontal, sx, night);
    if (place === places.surf || place === places.beach) {
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(L, B);
        for (let a = L; a < R + 5; a += 4)
          c.lineTo(a, 40 + i * 6 + 7 * Math.cos(a / 84) + Math.sin(a / 13) * 3 + rnd() * 2);
        c.lineTo(R, B);
        fill(['#a0fff988', '#fffef4', blend(44, 168, '#fbd291', '#fff0b7')][i]);
      }
    }
    if (!night)
      for (let i = 0; i < 5; i++) {
        const a = Math.min(R * 0.66, 193) + rnd() * 50 - 25,
          b = -34 - rnd() * 57,
          sz = 5 + rnd() * 6;
        c.beginPath();
        c.moveTo(a - sz, b - 5);
        c.quadraticCurveTo(a, b - 3, a, b);
        c.quadraticCurveTo(a + sz / 3, b - 5, a + sz, b - 7);
        c.strokeStyle = '#283c73';
        c.lineWidth = 1.5;
        c.stroke();
      }
  }
  function reef() {
    const level = Math.min(-152, T * 0.77);
    area(
      T,
      B,
      blend(Math.min(-195, T * 0.53), B * 0.84, '#89faff', '#05c2dd', '#007abf', '#1749a0', '#12235a'),
    );
    for (let j = 0; j < 34; j++) {
      const a = L + rnd() * width,
        far = a * 1.9 - 94;
      path(
        blend(level, 152, '#dbffff50', '#dbffff00'),
        a,
        level,
        a + 8 + rnd() * 30,
        level,
        far + 52,
        152,
        far,
        152,
      );
    }
    for (let i = 0; i < width * 0.72; i++) {
      const a = L + width * rnd(),
        b = level + rnd() ** 3 * 58;
      blob(a, b, rnd() * 22, 0.4 + rnd() * 1.8, '#f4ffff54');
    }
    for (let j = 0; j < 34; j++) {
      const a = L + rnd() * width,
        b = -96 + rnd() * 145,
        s = 2 + rnd() * 9;
      if (Math.abs(a) < 105) continue;
      blob(a, b, s, s * 0.37, '#02588e88');
      path('#02588e88', a + s * 0.6, b, a + s * 1.4, b - s * 0.44, a + s * 1.4, b + s * 0.44);
    }
    mountains(119, 181, '#13568e');
    mountains(131, 134, '#213e78');
    area(113, B, blend(113, B, '#438fb4', '#08326a'));
    for (let j = 0; j < width * 0.81; j++) {
      const a = L + rnd() * width,
        b = 118 + rnd() * (B - 118);
      blob(a, b, 1 + rnd() * 9, 0.35 + rnd() * 1.1, '#87e7ee4a');
    }
    for (const side of [-1, 1]) {
      const edge = side < 0 ? -L : R;
      for (let j = 0; j < 44; j++) {
        const a = side * (Math.min(edge * 0.63, 137) + rnd() * edge),
          v = 68 + rnd() * 140;
        blob(
          a,
          v,
          23 + rnd() * 58,
          36 + rnd() * 46,
          blend(v - 60, v + 30, '#386791', '#163566', '#0c2855'),
        );
        if (j % 3) continue;
        for (let k = 0; k < 6; k++) {
          c.beginPath();
          c.moveTo(a, v);
          c.bezierCurveTo(a - 23, v - 36, a + 27, v - 46, a + (rnd() - 0.5) * 49, v - 54 - rnd() * 69);
          c.strokeStyle = ['#12b5a5', '#1786a0', '#56ddb4'][k % 3];
          c.lineWidth = 4 + rnd() * 6;
          c.stroke();
        }
      }
      if (place === places.cave) {
        for (let j = 0; j < 90; j++) {
          const a = side * rnd() * edge,
            v = 70 + Math.max(0, 140 - Math.abs(a)) * 0.79;
          for (const f of [-1, 1])
            blob(a, f * (v + rnd() * 80), 42, 74, blend(-132, 120, '#12204e', '#033f6a', '#14194c'));
        }
      }
    }
  }
  // Follow the same leaf from the spring to the broad river mouth.
  function river() {
    const mouth = place === places.delta;
    if (mouth) {
      sun(-88, -66, 29);
      water(-11, -88);
      for (const side of [-1, 1]) {
        const end = side < 0 ? L : R;
        path(blend(-14, 84, '#8ce887', '#33a783'), side * 43, -11, end, -18, end, 131, side * 165, 24);
        for (let i = 0; i < 31; i++) {
          const pos = rnd() ** 2,
            a = side * (96 + pos * 270);
          pine(a, -9 + pos * 87, 10 + pos * rnd() * 94, '#227d73');
        }
      }
      return;
    }
    path('#206e78', -80, 14, -41, -45, 11, -92, 54, -37, 82, 20);
    path('#478e88', -134, 20, -50, -37, -14, 2, 12, -68, 118, 20);
    path('#d6ffff', -4, -74, 13, -96, 37, -64, 22, -75, 12, -68, 7, -77);
    // One small stream curves down the mountainside, then rushes towards the viewer.
    function bank(side: number, t: number) {
      const centre = 22 * Math.sin(t * 10.2) * (1 - t);
      return centre + side * (1.5 + 122 * t ** 3);
    }
    const from = -56;
    c.beginPath();
    for (let i = 0; i <= 130; i++) c.lineTo(bank(-1, i / 100), from + i * 1.78);
    c.lineTo(L, B);
    c.lineTo(R, B);
    for (let i = 130; i >= 0; i--) c.lineTo(bank(1, i / 100), from + i * 1.78);
    fill(blend(from, 137, '#deffff', '#60e2fb', '#1689ca'));
    for (let i = 0; i < 120; i++) {
      const t = rnd(),
        a = bank(rnd() * 2 - 1, t);
      blob(a, from + t * 178, 1 + t * rnd() * 5, 0.5 + t * 0.64, '#e6ffff9c');
    }
    for (let i = 0; i < 37; i++) {
      const t = 0.41 + rnd() * 0.69,
        a = bank((i % 2 ? 1 : -1) * (1 + rnd() * 0.52), t);
      blob(a, from + t * 178, 11 * t, 5 * t, blend(from + 172 * t, from + 181 * t, '#b4c7b9', '#355c62'));
    }
  }
  function grove() {
    const snow = place === places.winter,
      rain = place === places.rain;
    area(T, B, blend(T, 20, '#084788', snow ? '#b2e8ff' : rain ? '#94a3ba' : '#7ee4ff', '#fff8c1'));
    if (!rain) cloud(115, -85, 128);
    mountains(13, 182, snow ? '#679bc5' : '#5aa5aa');
    mountains(34, 114, snow ? '#9acbe0' : '#3f947e');
    area(20, B, blend(20, 265, snow ? '#e2faff' : '#b9e576', snow ? '#72b1d6' : '#359f65', '#287870'));
    if (k === 'river') {
      river();
      if (place === places.delta) return;
    } else {
      path(
        blend(26, 173, snow ? '#fff' : '#ffef9e', snow ? '#c2e4fe' : '#df9f68'),
        -8,
        20,
        8,
        20,
        610,
        393,
        -610,
        393,
      );
    }
    for (let i = 0; i < 435; i++) {
      const a = L + width * rnd(),
        v = 20 + rnd() * 197;
      if (Math.abs(a) < (v - 20) * 1.65 + (k === 'river' ? 31 : 0)) continue;
      blob(a, v, 1 + rnd() * 3, rnd() * 2, ['#fff9a8', '#ffffff', '#fff99c', '#ffc5ae'][i % 4]);
    }
    if (k === 'wood' || k === 'river') {
      for (let i = 0; i < 8; i++)
        for (const side of [-1, 1]) {
          const size = 36 * Math.pow(1.42, i),
            a = side * (44 + size * 0.73),
            b = 19 + size * 0.34;
          if (size > width * 1.1) continue;
          if (snow || k === 'river' || place === places.cottage) {
            pine(a, b, size, snow ? '#155773' : '#186c61');
            if (snow) pine(a, b - size * 0.24, size * 0.78, '#ddfaff');
            continue;
          }
          c.fillStyle = blend(b - size, b, '#53334f', '#ab6547');
          c.fillRect(a - size * 0.065, b - size * 0.63, size * 0.13, size * 0.63);
          const g = blend(b - size, b - size * 0.26, '#f9ee60', '#89ce3d', '#279660', '#147565');
          for (let j = 0; j < 20; j++)
            blob(
              a + (rnd() - 0.5) * size * 0.47,
              b - size * (0.68 + rnd() * 0.25),
              size * 0.22,
              size * 0.22,
              g,
            );
          if (place === places.apples)
            for (let j = 0; j < 14; j++) {
              const col = side < 0 ? '#fb4b40' : '#ffdd40';
              blob(
                a + (rnd() - 0.5) * size * 0.64,
                b - size * (0.55 + rnd() * 0.4),
                size * 0.045,
                size * 0.052,
                col,
              );
            }
        }
    }
    if (place === places.tracks)
      for (let i = 0; i < 7; i++) {
        const a = 13 - i * 12,
          b = 45 + i * 8 + (i % 2) * 6;
        for (let j = -1; j <= 1; j++) blob(a + j * 4, b, 1.5, 5, '#744932', j * 0.8);
      }
  }
  function air() {
    area(T, B, blend(T, 155, '#0d2677', '#076cd4', '#28baff', '#ffedc5'));
    sun(-Math.min(-L * 0.6, 208), -70, 36);
    if (k === 'ridge') {
      for (const [a, b, s] of [
        [-143, -25, 183],
        [162, -46, 199],
        [0, -100, 252],
      ]) {
        path('#716da4', a - s, b + s, a, b, a + s, b + s);
        path('#3b559b', a, b, a + 44, b + s, a + s, b + s);
        path(
          '#fffee9',
          a - s * 0.48,
          b + s * 0.48,
          a,
          b,
          a + s * 0.46,
          b + s * 0.46,
          a + 42,
          b + 70,
          a + 18,
          b + 92,
          a - 28,
          b + 65,
        );
      }
    }
    for (let i = 0; i < width / 69; i++) {
      const a = L + rnd() * width;
      if (Math.abs(a) > 128) cloud(a, -94 + 144 * rnd(), 62 + rnd() * 137);
    }
    for (let j = 0; j < 3; j++) {
      for (let a = L - 60; a < R + 100; a += 112)
        cloud(a + j * 28, 112 + j * 31 + rnd() * 16, 172 + rnd() * 144);
      area(125 + j * 31, B, '#cdeaff');
    }
  }
  function room() {
    if (k === 'orbit') {
      area(T, B, '#0b173f');
      stars();
      glow(0, 0, 230, '#488aea9c');
      return;
    }
    if (k === 'prize') {
      area(T, B, blend(T, 105, '#180d47', '#87348c', '#ff8c86'));
      for (const side of [-1, 1]) {
        const a = side * Math.min(203, -L * 0.72);
        path(
          blend(-151, 94, '#ffffc6b8', '#fff58b21'),
          a - 12,
          -151,
          a + 12,
          -151,
          -side * 191,
          99,
          side * 86,
          99,
        );
      }
      blob(0, 84, 170, 31, '#c13d62');
      blob(0, 76, 170, 29, '#ffd081');
      return;
    }
    if (k === 'tunnel') {
      area(T, B, '#29345b');
      for (let i = 0; i < 24; i++) {
        const a = L + i * 105;
        c.fillStyle = '#7885af';
        c.fillRect(a - 16, T, 26, B - T);
        blob(a, -81, 25, 6, '#fff9c2');
        glow(a, -81, 74, '#fff9ce86');
      }
      area(90, B, '#131831');
      area(90, 96, '#949bb5');
      area(112, 119, '#a3abd6');
      return;
    }
    const night = k === 'bed';
    area(T, B, night ? '#282660' : blend(T, 61, '#72499e', '#f4959d', '#ffdcaa'));
    for (let a = L; a < R; a += 37) {
      c.fillStyle = '#ffffff12';
      c.fillRect(a, T, 18, B - T);
    }
    const sx = Math.min(R * 0.65, 177);
    c.save();
    c.beginPath();
    c.roundRect(sx - 71, -137, 142, 184, 64);
    c.clip();
    area(-147, 114, night ? '#132061' : '#78d9ff');
    if (night) {
      stars();
      sun(sx, -78, 24, true);
    } else cloud(sx, -43, 111);
    c.restore();
    c.strokeStyle = night ? '#9a86d4' : '#fff4de';
    c.lineWidth = 8;
    c.stroke();
    area(64, B, blend(64, 247, night ? '#7061ab' : '#dc8c5a', night ? '#15133d' : '#8e3a54'));
    glow(0, 0, 170, '#fffcce8b');
  }
  if (k === 'reef') reef();
  else if (k === 'lake' || k === 'moon' || k === 'sea') ocean();
  else if (k === 'wood' || k === 'field' || k === 'river') grove();
  else if (k === 'air' || k === 'ridge') air();
  else room();
  if (place.features.some((f) => f[4] === 'sail' || !f[4]) && k !== 'reef' && k !== 'river')
    blob(0, 76, 96, 11, '#0f235c36');
}
