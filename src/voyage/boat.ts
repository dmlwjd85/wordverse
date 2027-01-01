import { make, btn } from '../ui';
import { playSound } from './sounds';
import { floating, capacity, type Cargo, type Slot } from './boatPhysics';
import './boat.css';
import { moving } from '../motion';
import { rescueCue } from './flightPath';

export function launchBoat(parent: HTMLElement, back: () => void, rescue = false) {
  const initial = (): Cargo =>
    rescue ? { loads: [-1, -1], sail: false, wind: 1 } : { loads: [], sail: false, wind: 0 };
  const state = initial();
  const root = make(parent, 'section', 'boat-lab');
  const bay = make(root, 'div', 'boat-bay');
  const c = make(bay, 'canvas') as HTMLCanvasElement;
  c.width = 224;
  c.height = 126;
  c.setAttribute('role', 'img');
  const note = make(bay, 'div', 'boat-note');
  const bomi = rescue ? make(bay, 'div', 'ff-crew') : null;
  const secret = rescue ? make(bay, 'span', 'ff-jump', '✦ 날치 떼 발견!') : null;
  note.setAttribute('role', 'status');
  const box = make(root, 'div', 'boat-panel');
  const head = make(box, 'div', 'boat-line');
  const count = make(head, 'b');
  const select = btn(
    head,
    'bp-nav',
    '옮길 짐 바꾸기',
    () => {
      if (state.loads.length < 2) return;
      state.loads.push(state.loads.shift()!);
      update('다른 짐이 금빛으로 바뀌었어. 어디로 옮겨 볼까?');
    },
    '짐 바꾸기',
  );
  const start = btn(
    head,
    'bp-nav',
    rescue ? '구조 다시 시작' : '빈 배로 다시 시작',
    () => {
      Object.assign(state, initial());
      voyage = velocity = 0;
      update('짐을 하나씩 싣고 물에 얼마나 잠기는지 봐!');
    },
    '처음으로',
  );
  const load = make(box, 'div', 'boat-pair');
  const add = btn(
    load,
    'bp-main',
    '짐 싣기',
    () => {
      if (state.loads.length >= capacity) return;
      state.loads.push(0);
      update(
        state.loads.length === 1
          ? '금빛 짐을 왼쪽이나 오른쪽으로 옮겨 봐!'
          : '무거워진 배가 더 깊이 잠겨. 밀어낸 물이 많아져 위로 받치는 힘인 부력도 커져.',
      );
    },
    '＋ 짐 싣기',
  );
  const remove = btn(
    load,
    'bp-nav',
    '짐 내리기',
    () => {
      state.loads.pop();
      update('가벼워지니 배가 올라왔어! 물에 잠긴 부분이 줄었어.');
    },
    '－ 내리기',
  );
  make(box, 'p', 'boat-label', '금빛 짐을 어디에 놓을까?');
  const slots = make(box, 'div', 'boat-slots');
  const sides = ['왼쪽', '가운데', '오른쪽'];
  const moves = sides.map((side, i) =>
    btn(
      slots,
      'bp-nav',
      '금빛 짐을 ' + side + '에 놓기',
      () => {
        const x = (i - 1) as Slot;
        const had = state.loads.length;
        if (!had) return;
        state.loads[had - 1] = x;
        const slope = floating(state).slope;
        update(
          !slope
            ? '양쪽이 균형을 잡았어. 배가 반듯해졌지?'
            : '무게중심이 ' + (slope < 0 ? '왼쪽' : '오른쪽') + '에 있어서 그쪽이 더 잠겨.',
        );
      },
      ['◀ 왼쪽', '가운데', '오른쪽 ▶'][i],
    ),
  );
  const rig = make(box, 'div', 'boat-pair');
  const sail = btn(rig, 'bp-nav', '돛 달기', () => {
    state.sail = !state.sail;
    breeze();
  });
  const wind = btn(rig, 'bp-nav', '바람 바꾸기', () => {
    state.wind = (state.wind + 1) % 3;
    breeze();
  });
  function breeze() {
    update(
      !state.wind
        ? '바람이 없으면 돛이 있어도 배는 천천히 멈춰.'
        : state.sail
          ? '같은 바람도 넓은 돛을 밀면 배가 더 빨라져. 물 위의 부표를 봐!'
          : '바람이 배 옆을 스쳐 가. 돛을 달고 속도를 비교해 볼까?',
    );
  }
  const next = btn(
    box,
    'kit-next',
    rescue ? '수중 열차 만나기' : '조립한 종이배로 돌아가기',
    back,
    rescue ? '물속으로  ↓' : '‹ 내 종이배',
  );
  let voyage = 0,
    velocity = 0,
    lean = floating(state).slope,
    depth = floating(state).draft,
    clock = 0,
    last = 0;
  const quiet = () => !moving();
  const g = c.getContext('2d')!;
  function update(text: string) {
    if (rescue) {
      const cue = rescueCue(state);
      const solved = cue === 'go' || cue === 'jump';
      if (solved && root.dataset.ready !== 'yes') playSound('arrive');
      if (cue === 'jump' && root.dataset.cue !== 'jump') playSound('giggle');
      root.dataset.ready = solved ? 'yes' : 'no';
      root.dataset.cue = cue;
      bomi!.dataset.pose = cue === 'jump' ? '7' : solved ? '4' : cue === 'sail' ? '2' : '5';
      secret!.hidden = cue !== 'jump';
      const tip = {
        load: '봄이의 짐 두 개를 다 실어 줘!',
        select: '다른 짐을 골라서 옮겨 볼까?',
        center: '금빛 짐을 가운데 놓으면 어떨까?',
        left: '오른쪽이 무거워! 금빛 짐을 옮겨 줘.',
        right: '왼쪽이 무거워! 금빛 짐을 옮겨 줘.',
        sail: '반듯해졌어! 돛을 달아 바람을 받아 볼까?',
        wind: '바람이 멎었어. 바람을 불러 줘!',
        go: '고마워! 물속에서 기적 소리가 나. 들여다볼까?',
        jump: '우와, 센 바람에 배가 빨라지니 날치도 따라와!',
      };
      text = tip[cue];
      next.hidden = !solved;
      for (const el of [select, add, ...moves, sail, wind]) el.classList.remove('ff-guide');
      const guide = {
        select,
        load: add,
        left: moves[0],
        center: moves[1],
        right: moves[2],
        sail,
        wind,
        go: null,
        jump: null,
      }[cue];
      guide?.classList.add('ff-guide');
    }
    note.textContent = text;
    count.textContent = '짐 ' + state.loads.length + ' / ' + capacity;
    add.disabled = state.loads.length >= capacity;
    remove.disabled = !state.loads.length;
    select.hidden = state.loads.length < 2;
    moves.forEach((el, i) => {
      el.disabled = !state.loads.length;
      el.setAttribute('aria-pressed', String(state.loads.at(-1) === i - 1));
    });
    sail.textContent = state.sail ? '돛 내리기' : '돛 달기';
    sail.setAttribute('aria-label', sail.textContent);
    sail.setAttribute('aria-pressed', String(state.sail));
    wind.textContent = ['바람 없음', '산들바람', '센 바람'][state.wind] + ' ↻';
    wind.setAttribute('aria-label', '바람 바꾸기 · ' + wind.textContent);
    const { slope, speed, draft } = floating(state);
    c.setAttribute(
      'aria-label',
      [
        count.textContent,
        slope < 0 ? '왼쪽 기울기' : slope > 0 ? '오른쪽 기울기' : '수평',
        state.sail ? '돛 있음' : '돛 없음',
        wind.textContent,
      ].join(' · '),
    );
    if (quiet()) {
      lean = slope;
      depth = draft;
      velocity = speed;
    }
    paintBay(g, state, clock, voyage, lean, depth, velocity, root.dataset.cue === 'jump');
    if (last) playSound('click');
  }
  function animate(now: number) {
    if (!root.isConnected || root.closest('dialog')?.open === false) return;
    if (!quiet() && !document.hidden) {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      const { draft, slope, speed } = floating(state);
      velocity += (speed - velocity) * (1 - Math.exp(-dt * 2));
      lean += (slope - lean) * (1 - Math.exp(-dt * 9));
      depth += (draft - depth) * (1 - Math.exp(-dt * 8));
      voyage += velocity * dt;
      clock += dt;
      paintBay(g, state, clock, voyage, lean, depth, velocity, root.dataset.cue === 'jump');
      last = now;
    }
    if (!quiet() || rescue) requestAnimationFrame(animate);
  }
  update('짐을 하나씩 싣고 물에 얼마나 잠기는지 봐!');
  if (!rescue) start.focus({ preventScroll: true });
  requestAnimationFrame(animate);
}

// Draw directly in the pixel grid. Trim and cargo share the same local coordinates.
function paintBay(
  g: CanvasRenderingContext2D,
  state: Cargo,
  t: number,
  dist: number,
  slope: number,
  draft: number,
  v: number,
  jump: boolean,
) {
  const r = Math.round,
    ink = '#14194b',
    cream = '#fff8da',
    yellow = '#ffce56',
    dark = '#824246',
    red = '#f55945',
    white = '#ffffff';
  function rect(x: number, y: number, w: number, h: number, color: string) {
    g.fillStyle = color;
    g.fillRect(r(x), r(y), w, h);
  }
  function dot(x: number, y: number, a: number, b: number, color: string) {
    for (let j = -b; j <= b; j++) {
      const d = r(a * Math.sqrt(1 - (j * j) / (b * b)));
      rect(x - d, y + j, 2 * d + 1, 1, color);
    }
  }
  const wrap = (x: number, w: number) => ((x % w) + w) % w;
  const wave = Math.sin(t * 2);
  rect(0, 0, 224, 126, '#505ccc');
  rect(0, 16, 224, 58, '#8c8eed');
  rect(0, 34, 224, 36, '#f6afad');
  rect(0, 47, 224, 23, '#ffd295');
  dot(174, 35, 17, 17, '#ffc879');
  dot(174, 35, 14, 14, cream);
  for (let i = 0; i < 7; i++) {
    const x = wrap(36 + i * 83 + t * 1.2 - dist * 0.18, 270) - 24,
      y = 9 + ((i * 11) % 31);
    rect(x - 13, y, 26, 3, '#ffd3cb');
    rect(x - 7, y - 3, 14, 4, cream);
    rect(x - 4, y - 5, 8, 2, cream);
  }
  for (let i = 0; i < 10; i++) {
    const x = wrap(i * 31 - dist * 0.23, 310) - 36;
    for (let j = 0; j < 13; j++) rect(x + j * 2, 57 - j, 54 - 4 * j, 14 + j, i % 2 ? '#6862b0' : '#9168b8');
  }
  const tower = wrap(51 - dist * 0.38, 290) - 32;
  dot(tower, 70, 28, 8, ink);
  dot(tower, 68, 25, 7, '#344585');
  for (let i = 0; i < 3; i++) rect(tower - 6 + i, 54 - i * 8, 13 - 2 * i, 9, i === 1 ? red : cream);
  rect(tower - 8, 36, 17, 3, ink);
  rect(tower - 5, 28, 11, 8, ink);
  rect(tower - 3, 29, 7, 6, yellow);
  for (let i = 0; i < 5; i++) rect(tower - 7 + i, 27 - i, 15 - i * 2, 1, red);
  rect(0, 69, 224, 57, '#338fcd');
  rect(0, 77, 224, 49, '#2763b4');
  rect(0, 96, 224, 30, '#174394');
  for (let i = 0; i < 40; i++)
    rect(wrap(i * 47 - dist * 0.7, 242) - 10, 70 + ((i * 17) % 47), 4 + (i % 10), 1, i % 3 ? '#55bed9' : '#61dfd5');
  for (let i = 0; i < 3; i++) {
    const x = wrap(20 + i * 119 - dist, 357) - 9,
      y = 78 + r(wave * 1.2);
    dot(x, y, 6, 4, ink);
    dot(x, y, 5, 3, red);
    rect(x - 1, y - 14, 2, 11, ink);
    rect(x + 1, y - 13, 6, 4, yellow);
    rect(x - 7, y, 15, 2, cream);
  }
  for (let i = 0; i < state.wind * 6; i++) {
    const x = wrap(i * 37 + t * (25 + state.wind * 19), 258) - 22,
      y = 9 + ((i * 13) % 34);
    rect(x, y, 7 + (i % 6), 1, white);
    rect(x + 11, y - 1, 3, 1, cream);
  }
  const xx = 112,
    base = 81 + draft + wave * 0.7;
  const tilt = (x: number) => base + x * slope;
  const plank = (x: number, y: number, w: number, h: number, c: string) => {
    for (let i = 0; i < w; i++) rect(xx + x + i, tilt(x + i) + y, 1, h, c);
  };
  if (state.sail) {
    for (let i = 0; i < 48; i++) rect(xx + slope * i, base - i - 11, 3, 1, ink);
    for (let i = 0; i < 36; i++) {
      const w = r(4 + i * 0.78 + state.wind * 2 * Math.sin(i * 0.09));
      rect(xx + 3 + (52 - i) * slope, base - 52 + i, w, 1, ink);
      if (i > 1 && i < 34)
        rect(xx + 4 + (52 - i) * slope, base - 52 + i, w - 2, 1, i > 13 && i < 20 ? '#ff6949' : cream);
    }
    rect(xx + 58 * slope, base - 59, 13, 5, red);
  } else {
    for (let j = 0; j < 17; j++) plank(-j, -31 + j, 2 * j + 1, 1, j < 4 ? yellow : '#bfdbff');
  }
  const stacks = [0, 0, 0];
  state.loads.forEach((slot, i) => {
    const n = stacks[slot + 1]++,
      x = slot * 29 + (n % 2 ? -7 : 6),
      y = -27 - Math.floor(n / 2) * 13;
    const hot = i === state.loads.length - 1;
    plank(x - 6, y, 13, 13, ink);
    plank(x - 5, y + 1, 11, 11, hot ? yellow : '#cb774f');
    plank(x - 4, y + 2, 9, 2, hot ? cream : '#ffd586');
    plank(x - 4, y + 9, 9, 2, dark);
    for (let j = 0; j < 6; j++) plank(x - 3 + j, y + 3 + j, 2, 1, dark);
    if (hot) {
      plank(x - 3, y - 7, 7, 2, ink);
      plank(x - 2, y - 5, 5, 2, yellow);
      plank(x - 1, y - 3, 3, 2, yellow);
    }
  });
  // Folded sides with a visible submerged band below the waterline.
  for (let j = 0; j < 20; j++) {
    const half = 54 - j;
    plank(-half, j - 16, half * 2, 1, ink);
    if (j > 1 && j < 18) plank(2 - half, j - 16, half * 2 - 4, 1, j > 13 ? '#60bad7' : j > 10 ? '#9bcdf7' : cream);
    if (j > 1 && j < 14) plank(2 - half, j - 16, 2 * j, 1, '#f0a989');
  }
  for (let i = 0; i < 5; i++) plank(-24 + i * 12, -10, 5, 3, '#475ea5');
  for (let i = -58; i < 58; i++) {
    const y = 84 + Math.sin(i * 0.22 + t * 2.5);
    if (tilt(i) + 2 > y && Math.abs(i) < 38) rect(xx + i, y, 1, r(tilt(i) + 3 - y), '#459fc9');
    if (i % 9 !== 0) rect(xx + i, y, 1, 1, '#9deefa');
  }
  for (let i = 0; i < r(v); i++) {
    const x = wrap(t * 34 + i * 7, 55);
    rect(65 - x, 84 + (i % 6), 2 + (i % 4), 1, white);
  }
  for (let i = 0; i < 4; i++) {
    const x = wrap(i * 67 + t * (6 + i) - dist, 250) - 12,
      y = jump ? 89 - 44 * Math.max(0, Math.sin(t * 3.1 + i * 1.7)) : 104 + ((i * 13) % 18) + Math.sin(t * 2 + i) * 2;
    if (jump) {
      const phase = Math.sin(t * 3.1 + i * 1.7);
      for (let n = 0; n < 5; n++) rect(x - n * 4, Math.min(94, y + 3 + n * n), 1, 2, white);
      if (phase > 0) {
        rect(x - 6, y - 5, 4, 3, cream);
        rect(x - 7, y - 7, 3, 2, '#acfaff');
      }
    }
    dot(x, y, 6, 3, i % 2 ? yellow : '#ff9487');
    rect(x - 9, y - 2, 4, 5, red);
    rect(x + 3, y - 1, 2, 2, ink);
  }
}
