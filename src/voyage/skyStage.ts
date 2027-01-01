import { make, btn, tint } from '../ui';
import { wordRanks } from '../lexicon';
import { moving } from '../motion';
import { balls, frames } from './atlas';
import { picture } from './shipArt';
import { pixels } from './pixels';
import { Dots, wheel } from './fairArt';
import { closest, homePosition, moveTo, skyLayout, stops, type Point, type Stop } from './flightPath';
import { playSound } from './sounds';

const { round: R, sin: S, cos: C, PI } = Math;
const tau = 2 * PI;
const light = ['#e5ffff', '#acf4ff', '#ffcfa8', '#ffa3db', '#fcdf5a'];
const random = (n: number) => {
  const v = S(n * 85.29 + 91) * 67191;
  return v - Math.floor(v);
};
const names = { 수: 'p_sea', 상: 'p_blossom', 중: 'p_wind' };
const labels = { 수: '물 수', 상: '위 상', 중: '속 중' };
export const flightColors = {
  수: wordRanks('수상', '水上')[0],
  상: wordRanks('수상', '水上')[1],
  중: wordRanks('수중', '水中')[1],
};

// Cache distant layers. Input, planets and particle trails share the same grid.
function paintNight(c: HTMLCanvasElement) {
  const d = new Dots(c),
    w = c.width,
    h = c.height;
  const horizon = d.g.createLinearGradient(0, 0, 0, h);
  for (const [v, shade] of [
    [0, '#070b27'],
    [0.34, '#161949'],
    [0.63, '#262671'],
    [0.89, '#773c84'],
    [1, '#ec786b'],
  ] as const)
    horizon.addColorStop(v, shade);
  d.g.fillStyle = horizon;
  d.g.fillRect(0, 0, w, h);
  for (let k = 0; k < 230; k++) {
    const q = random(k),
      x = w * q,
      y = (0.42 - 0.34 * q + 0.075 * S(10 * q) + random(k + 2) * 0.23) * h;
    d.g.globalAlpha = 0.04;
    d.oval(
      x,
      y,
      8 + random(k + 4) * w * 0.13,
      6 + random(k + 8) * h * 0.11,
      ['#9571eb', '#398fd3', '#6c69fb'][k % 3],
    );
  }
  d.g.globalAlpha = 1;
  for (let i = 0; i < (w * h) / 375; i++) {
    d.g.globalAlpha = 0.28 + 0.72 * random(70 + i);
    const x = random(i) * w,
      y = random(i + 291) * h;
    if (i % 28 === 1) d.star(x, y, light[i % 5], 2);
    else d.box(x, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2, light[i % 5]);
  }
  d.g.globalAlpha = 1;
  for (let j = 0; j < 3; j++) {
    const b = h * (0.9 + 0.045 * j);
    for (let x = -5; x < w + 10; x += 4) {
      const y = b - h * (0.01 + 0.04 * S(x * 0.035 + j) + 0.05 * random(x + j));
      d.box(x, y, 6, h - y + 1, ['#583774', '#33275c', '#181e4d'][j]);
      if (j && random(x + j) < 0.6) d.box(x + 1, y + 4, 2, 1, light[(x + 25) % 5]);
    }
  }
  // The lit viaduct and cabins are visible before there is anything to collect.
  for (let x = 0; x < w; x += 17) {
    const y = h * 0.96 + 4 * S(x * 0.027);
    d.line(x, y, x + 17, h * 0.96 + 4 * S((x + 17) * 0.027), '#100f33', 4);
    d.box(x, y, 3, h - y + 2, '#110f36');
    d.box(x, y, 2, 2, '#ffe19a');
  }
}

export function fly(stage: HTMLElement, visit: (key: Stop, first: boolean) => void) {
  const canvas = make(stage, 'canvas', 'ff-universe') as HTMLCanvasElement;
  canvas.setAttribute('aria-hidden', 'true');
  const background = document.createElement('canvas');
  const sprites = new Map<string, HTMLCanvasElement>();
  const brush = new Dots(canvas),
    g = brush.g;
  let w = 0,
    h = 0,
    sky = skyLayout(w, h),
    p = { x: 0, y: 0 },
    target = p;
  let pressed = -1,
    active: Stop | undefined,
    age = 0,
    time = 0,
    dirty = true,
    steered = false;
  const keys = new Set<string>(),
    found = new Set<Stop>();
  const planets = stops.map((k) => {
    const el = btn(stage, 'ff-orb', labels[k] + ' 행성으로 비행', () => navigate(k));
    const label = make(el, 'b', '', k);
    tint(label, flightColors[k]);
    const echo = make(el, 'span', 'ff-note', k === '수' ? 'Z z z' : labels[k].split(' ')[0]);
    return { el, echo, k };
  });
  const arrow = make(stage, 'div', 'ff-arrow', '▼');
  const redraw = () => {
    dirty = true;
  };
  void picture(0)
    .then((img) => {
      for (const key of [...Object.values(names), 'boatF', 'whale', 'z_star', 'bubble2', 'r_light'])
        sprites.set(key, pixels(img, frames[key]));
      redraw();
    })
    .catch(redraw);
  function size() {
    const width = stage.clientWidth,
      height = stage.clientHeight;
    if (!width || !height) return;
    const k = Math.max(0.85, width / 830, height / 620, Math.min(width / 330, height / 320));
    const W = R(width / k),
      H = R(height / k);
    if (W === w && H === h) return;
    p = w ? { x: (p.x * W) / w, y: (p.y * H) / h } : homePosition(W, H);
    target = p;
    w = W;
    h = H;
    sky = skyLayout(w, h);
    background.width = canvas.width = w;
    background.height = canvas.height = h;
    g.imageSmoothingEnabled = false;
    paintNight(background);
    planets.forEach(({ el, k }) => {
      const { x, y, r } = sky[k];
      Object.assign(el.style, {
        left: (x / w) * 100 + '%',
        top: (y / h) * 100 + '%',
        width: ((2 * r) / w) * 100 + '%',
        height: ((2 * r) / h) * 100 + '%',
        fontSize: Math.round(Math.max(20, ((r * width) / w) * 0.87)) + 'px',
      });
    });
    redraw();
  }
  function sprite(id: string, x: number, y: number, width: number) {
    const tile = sprites.get(id);
    if (!tile) return;
    const height = (width * tile.height) / tile.width;
    g.drawImage(tile, R(x - width / 2), R(y - height / 2), R(width), R(height));
  }
  const trail: Point[] = [];
  let sampleAge = 0;
  let visitor: Stop | undefined;
  function draw() {
    g.drawImage(background, 0, 0);
    for (let i = 0; i < 18; i++) {
      const gain = S(time * 1.7 + i * 67);
      if (gain > 0.1) brush.star(random(i + 10) * w, random(i + 88) * h * 0.81, light[i % 5], gain * 2);
    }
    const span = Math.min(w, h);
    const wheelSize = Math.max(14, span * 0.076);
    // A permanently level camera keeps the horizon still even when turning.
    g.save();
    g.translate(R(w * 0.812), R(h * 0.868));
    const scale = wheelSize / 52;
    g.scale(scale, scale);
    wheel(brush, 0, 0, 52, time, 11, time * 0.29);
    g.restore();
    const rail = ((time * 23) % (w + 90)) - 40;
    for (let i = 0; i < 4; i++) {
      const x = rail - i * 12,
        y = h * 0.96 + 4 * S(x * 0.027) - 5;
      brush.box(x, y, 11, 5, i ? '#723a83' : '#ea7765');
      brush.box(x + 1, y + 1, 8, 2, '#ffdf87');
    }
    for (const key of ['상', '중'] as const) {
      const a = sky.수,
        b = sky[key];
      for (let i = 0; i < 21; i++) {
        const f = (i + ((time * 4) % 1)) / 21;
        const x = a.x + (b.x - a.x) * f,
          y = a.y + (b.y - a.y) * f - 12 * S(f * PI);
        brush.box(x, y, 2, 2, found.has(key) && found.has('수') ? '#fff598' : '#b6c6ff75');
        if (found.has(key) && found.has('수') && i % 6 === 1) brush.star(x, y, '#fff598', 2);
      }
    }
    for (const { k } of planets) {
      const { x, y, r } = sky[k];
      const awake = found.has(k),
        hit = k === active && age < 0.45;
      const radius = r * (hit ? 1 + 0.1 * S(age * 14) : 1);
      const id = names[k],
        frame = frames[id],
        ball = balls[id];
      if (awake || k === '수') brush.glow(x, y, r * 1.6, k === '수' ? '#27ddff' : '#ffbc5a');
      if (!awake && k !== '수') g.globalAlpha = 0.72;
      if (!sprites.has(id)) brush.oval(x, y, r, r, k === '수' ? '#37bfd0' : '#645baa');
      else {
        const factor = radius / ball[2];
        sprite(id, x + (frame[2] / 2 - ball[0]) * factor, y + (frame[3] / 2 - ball[1]) * factor, frame[2] * factor);
      }
      g.globalAlpha = 1;
      if (awake)
        for (let i = 0; i < 6; i++) {
          const q = (tau * i) / 6 + time * 0.46;
          brush.star(x + radius * 1.14 * C(q), y + radius * 1.14 * S(q), light[i % 5], 2);
        }
      if (hit) brush.ring(x, y, r * (1 + age * 1.35), '#fff3b6');
    }
    // Surface and deep-water combinations summon different visitors.
    if (active && age < 3.9) {
      const { x, y, r } = sky[active];
      for (let j = 0; j < 28 && age < 1.12; j++) {
        const f = age / 1.12,
          a = (tau * j) / 28,
          d = r * (1 + f * (1 + random(j)));
        brush.star(x + d * C(a), y + d * S(a) + f * f * 26, light[j % 5], R(3 * (1 - f)));
      }
      if (visitor === '중') {
        const f = age / 3.9;
        sprite('whale', w * (1.24 - 1.48 * f), h * (0.71 - 0.14 * S(PI * f)), span * 0.4);
        for (let j = 1; j <= 8; j++)
          brush.ring(w * (1.29 - 1.48 * f) + j * 6, h * 0.7 - j * 3 - 16 * S(PI * f), 2 + (j % 4), '#a9faff');
      } else if (visitor === '상') {
        const f = age / 3.9;
        for (let j = 0; j < 3; j++)
          sprite(
            'z_star',
            w * (f * 1.4 - 0.06) - j * span * 0.12,
            h * (0.72 - 0.115 * Math.abs(S(PI * 3 * f + j * 0.72))),
            span * 0.097,
          );
      }
    }
    for (let i = 0; i < trail.length; i++) brush.star(trail[i].x, trail[i].y, light[i % 5], 1 + i / 6);
    const py = p.y + S(time * 3) * 1.8;
    const ship = span * 0.161;
    brush.glow(p.x, py + ship * 0.34, ship * 0.56, '#ffe088');
    if (sprites.has('boatF')) sprite('boatF', p.x, py, ship);
    else {
      brush.tri(p.x, py, 10, 22, '#ffb951');
      brush.box(p.x - 11, py + 10, 22, 7, '#fff2ca');
    }
  }
  function touch(k: Stop) {
    const first = !found.has(k);
    found.add(k);
    active = k;
    age = 0;
    visitor = found.has('수')
      ? k !== '수'
        ? k
        : found.has('상')
          ? '상'
          : found.has('중')
            ? '중'
            : undefined
      : undefined;
    playSound(!first ? 'giggle' : k === '수' ? 'pop' : k === '상' ? 'arrive' : 'whale');
    const spot = sky[k],
      side = k === '중' ? -1 : 1;
    target = { x: spot.x + side * spot.r * 0.64, y: spot.y + spot.r * 1.43 };
    for (const { el, echo, k: key } of planets) {
      if (found.has(key)) {
        el.classList.add('lit');
        echo.textContent = labels[key].split(' ')[0];
      }
    }
    visit(k, first);
  }
  function navigate(k: Stop) {
    target = sky[k];
    steered = true;
    redraw();
  }
  function aim(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    const point = { x: (w * (e.clientX - rect.left)) / rect.width, y: (h * (e.clientY - rect.top)) / rect.height };
    const k = closest(sky, point, 6);
    if (k) navigate(k);
    else {
      target = { x: Math.min(w - 12, Math.max(12, point.x)), y: Math.min(h - 16, Math.max(16, point.y)) };
      steered = true;
      redraw();
    }
  }
  stage.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    pressed = e.pointerId;
    stage.setPointerCapture(pressed);
    aim(e);
  };
  stage.onpointermove = (e) => {
    if (pressed === e.pointerId) aim(e);
  };
  stage.onpointerup = stage.onpointercancel = () => {
    pressed = -1;
  };
  stage.tabIndex = 0;
  stage.setAttribute('aria-label', '눌러서 날아가거나 방향키로 비행선을 움직여요.');
  stage.onkeydown = (e) => {
    if (!/^Arrow/.test(e.key)) return;
    e.preventDefault();
    keys.add(e.key);
    redraw();
  };
  stage.onkeyup = (e) => {
    keys.delete(e.key);
  };
  stage.addEventListener('focusout', () => keys.clear());
  const wrap = stage.parentElement;
  wrap?.addEventListener('trip-motion', redraw);
  const observer = new ResizeObserver(size);
  observer.observe(stage);
  size();
  function frame(dt: number) {
    if (!w) return;
    const quiet = !moving();
    if (!dirty && quiet && !keys.size) return;
    dirty = false;
    time = quiet ? 0 : time + dt;
    age += dt;
    const speed = Math.max(190, Math.min(w, h) * 1.35);
    const step = speed * dt;
    if (keys.size) {
      const x = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'));
      const y = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'));
      target = {
        x: Math.max(10, Math.min(w - 10, p.x + x * step)),
        y: Math.max(12, Math.min(h - 15, p.y + y * step)),
      };
      steered = true;
    }
    const next = moveTo(p, target, dt, quiet ? 1e6 : speed);
    // Keep the wake's lifetime in seconds, including on 120 Hz displays.
    if (quiet) trail.length = 0;
    sampleAge += dt;
    if (sampleAge >= 1 / 30) {
      sampleAge %= 1 / 30;
      if (!quiet && Math.hypot(next.x - p.x, next.y - p.y) > 0.1) trail.push(p);
      else trail.shift();
      if (trail.length > 12) trail.shift();
    }
    p = next;
    const k = closest(sky, p, 2);
    if (
      steered &&
      k &&
      (active !== k || age > 0.6 || quiet) &&
      (target === sky[k] || !stops.some((s) => target === sky[s]))
    ) {
      touch(k);
      steered = false;
      if (quiet) {
        p = target;
        age = 0.54;
      }
    }
    const nextHint = !found.has('수') ? '수' : !found.has('상') ? '상' : !found.has('중') ? '중' : undefined;
    arrow.hidden = !nextHint;
    if (nextHint) {
      const s = sky[nextHint];
      arrow.style.left = (s.x / w) * 100 + '%';
      arrow.style.top = Math.max(4, ((s.y - s.r * 1.67) / h) * 100) + '%';
    }
    draw();
  }
  return {
    frame,
    navigate,
    close() {
      observer.disconnect();
      wrap?.removeEventListener('trip-motion', redraw);
      keys.clear();
    },
  };
}
