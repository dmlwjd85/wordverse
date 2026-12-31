// 도트 게임처럼 작고 둥근 소리. 배경 음악 위에 살짝 얹힌다.
import { chirp, type Note } from '../ambience';

const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];
const run = (notes: number[], gap: number, len: number, gain: number, wave: OscillatorType = 'triangle'): Note[] =>
  notes.map((f, i) => ({ f, at: i * gap, len, gain, wave }));
const sounds: Record<string, (step: number) => Note[]> = {
  // 별사탕을 이어 먹을수록 음이 높아진다.
  candy: (n) => {
    const f = scale[Math.min(n, scale.length - 1)];
    return [{ f, len: 0.16, gain: 0.05, wave: 'triangle' }, { f: f * 2, at: 0.04, len: 0.14, gain: 0.02, wave: 'sine' }];
  },
  depart: () => [
    { f: 260, to: 620, len: 0.34, gain: 0.05, wave: 'sine' },
    ...run([392, 523, 659, 784], 0.075, 0.24, 0.035).map((n) => ({ ...n, at: n.at! + 0.12 })),
  ],
  arrive: () => [...run([523, 659, 784, 1046.5], 0.085, 0.55, 0.042), { f: 261.6, at: 0.02, len: 0.9, gain: 0.04, wave: 'sine' }],
  boing: () => [
    { f: 170, to: 420, len: 0.13, gain: 0.1, wave: 'sine' },
    { f: 420, to: 190, at: 0.12, len: 0.16, gain: 0.085, wave: 'sine' },
    { f: 210, to: 330, at: 0.28, len: 0.14, gain: 0.05, wave: 'sine' },
  ],
  giggle: () => [880, 1175, 988, 1319, 1047, 1397].map((f, i) => ({ f, to: f * 1.12, at: i * 0.068, len: 0.075, gain: 0.034, wave: 'triangle' as const })),
  snore: () => [{ f: 120, to: 84, len: 0.5, gain: 0.07, wave: 'triangle' }, { f: 300, to: 520, at: 0.55, len: 0.35, gain: 0.02, wave: 'sine' }],
  yawn: () => [{ f: 300, to: 470, len: 0.42, gain: 0.05, wave: 'sine' }, { f: 470, to: 210, at: 0.4, len: 0.62, gain: 0.05, wave: 'sine' }],
  pop: () => [{ f: 300, to: 1500, len: 0.07, gain: 0.1, wave: 'sine' }, ...run([988, 784], 0.12, 0.12, 0.03).map((n) => ({ ...n, at: n.at! + 0.24 }))],
  hiccup: () => [{ f: 330, to: 880, len: 0.09, gain: 0.1, wave: 'sine' }, ...run([1047, 1319, 1568, 2093], 0.05, 0.14, 0.03).map((n) => ({ ...n, at: n.at! + 0.16 }))],
  toot: () => [{ f: 128, to: 88, len: 0.2, gain: 0.05, wave: 'sawtooth' }, { f: 100, to: 142, at: 0.21, len: 0.13, gain: 0.04, wave: 'sawtooth' }, { f: 180, to: 1100, at: 0.4, len: 0.7, gain: 0.035, wave: 'triangle' }],
  knock: () => [0, 0.16].map((at) => ({ f: 240, to: 150, at, len: 0.08, gain: 0.12, wave: 'sine' as const })),
  puff: () => [{ f: 420, to: 190, len: 0.32, gain: 0.045, wave: 'sine' }],
  plink: () => [{ f: 1318, len: 0.2, gain: 0.03, wave: 'sine' }, { f: 1760, at: 0.06, len: 0.22, gain: 0.022, wave: 'sine' }],
  zoom: () => [{ f: 180, to: 1100, len: 0.7, gain: 0.04, wave: 'triangle' }, { f: 1100, to: 160, at: 0.72, len: 0.75, gain: 0.036, wave: 'triangle' }],
  thump: () => [0, 0.19, 0.38].flatMap((at) => [{ f: 190, to: 80, at, len: 0.12, gain: 0.11, wave: 'sine' as const }, { f: 640, at: at + 0.01, len: 0.05, gain: 0.025, wave: 'triangle' as const }]),
  whale: () => [
    { f: 196, to: 294, len: 0.9, gain: 0.07, wave: 'sine' },
    { f: 294, to: 220, at: 0.85, len: 1, gain: 0.07, wave: 'sine' },
    { f: 392, to: 440, at: 0.5, len: 1.3, gain: 0.022, wave: 'triangle' },
  ],
  hum: () => run([392, 330, 294, 262], 0.24, 0.5, 0.04, 'sine'),
  friend: () => run([523, 659, 784, 659, 1046.5], 0.11, 0.26, 0.045),
  letter: () => run([1046.5, 1318.5, 1568, 2093], 0.1, 0.5, 0.028, 'sine'),
  catch: () => run([784, 988, 1175, 1568, 2093], 0.055, 0.2, 0.04),
  splash: () => [{ f: 900, to: 240, len: 0.16, gain: 0.05, wave: 'triangle' }, ...[620, 760, 540, 880, 700].map((f, i) => ({ f, to: f * 1.5, at: 0.1 + i * 0.06, len: 0.07, gain: 0.03, wave: 'sine' as const }))],
  rise: () => run([330, 392, 494, 587, 740, 880], 0.07, 0.16, 0.036),
  drop: () => [{ f: 1100, to: 150, len: 0.62, gain: 0.045, wave: 'triangle' }, { f: 110, to: 60, at: 0.64, len: 0.2, gain: 0.12, wave: 'sine' }],
  whirl: () => [523, 659, 784, 1046, 784, 1046, 1318].map((f, i) => ({ f, at: i * 0.09, len: 0.14, gain: 0.032, wave: 'triangle' as const })),
  crack: () => [{ f: 1400, to: 500, len: 0.05, gain: 0.06, wave: 'square' }, { f: 900, to: 260, at: 0.07, len: 0.07, gain: 0.05, wave: 'square' }, { f: 784, to: 1175, at: 0.24, len: 0.2, gain: 0.035, wave: 'triangle' }],
  click: () => [{ f: 420, to: 900, len: 0.08, gain: 0.05, wave: 'sine' }, { f: 1568, at: 0.38, len: 0.22, gain: 0.045, wave: 'triangle' }, { f: 2093, at: 0.42, len: 0.26, gain: 0.03, wave: 'sine' }],
  magic: () => [1568, 1318, 1046, 784, 1046, 1568, 2093, 2637].map((f, i) => ({ f, at: i * 0.055 + (i > 3 ? 0.5 : 0), len: 0.18, gain: 0.028, wave: 'sine' as const })),
  bell: () => [{ f: 1046, len: 0.7, gain: 0.05, wave: 'sine' }, { f: 2093, len: 0.4, gain: 0.02, wave: 'sine' }, { f: 1318, at: 0.12, len: 0.7, gain: 0.04, wave: 'sine' }],
  candies: () => run([1046, 1175, 1318, 1568, 1760, 2093], 0.06, 0.12, 0.03),
  sizzle: () => [240, 410, 300, 520, 360, 610, 280].map((f, i) => ({ f, to: f * 1.7, at: i * 0.055, len: 0.05, gain: 0.032, wave: 'sawtooth' as const })),
  sink: () => [{ f: 420, to: 110, len: 0.7, gain: 0.06, wave: 'sine' }, ...[300, 380, 460].map((f, i) => ({ f, to: f * 1.6, at: 0.5 + i * 0.13, len: 0.08, gain: 0.04, wave: 'sine' as const }))],
  open: () => [{ f: 180, to: 260, len: 0.3, gain: 0.04, wave: 'sawtooth' }, ...run([659, 880, 1175], 0.08, 0.24, 0.035).map((n) => ({ ...n, at: n.at! + 0.28 }))],
  slam: () => [{ f: 150, to: 48, at: 0.36, len: 0.3, gain: 0.16, wave: 'sine' }, { f: 90, to: 60, at: 0.42, len: 0.2, gain: 0.07, wave: 'triangle' }],
  crash: () => [{ f: 200, to: 70, at: 0.24, len: 0.2, gain: 0.14, wave: 'sine' }, { f: 1500, to: 300, at: 0.24, len: 0.1, gain: 0.05, wave: 'square' }, { f: 660, to: 990, at: 0.5, len: 0.12, gain: 0.03, wave: 'triangle' }],
  found: () => run([659, 784, 988, 1318, 1568], 0.075, 0.24, 0.04).map((n) => ({ ...n, at: n.at! + 0.5 })),
  // 열차
  whistle: () => [0, 0.34].flatMap((at) => [{ f: 740, to: 784, at, len: 0.26, gain: 0.035, wave: 'triangle' as const }, { f: 932, to: 988, at, len: 0.26, gain: 0.03, wave: 'triangle' as const }]),
  clack: () => [0, 0.09].flatMap((at, i) => [
    { f: 172 - i * 30, to: 64, at, len: 0.102, gain: 0.053, wave: 'triangle' as const },
    { f: 1030 - i * 95, to: 375, at, len: 0.024, gain: 0.011, wave: 'square' as const },
    { f: 74, to: 52, at: at + 0.018, len: 0.132, gain: 0.038, wave: 'sine' as const },
  ]),
  wheee: () => [{ f: 520, to: 1320, len: 0.5, gain: 0.03, wave: 'sine' }, { f: 1320, to: 760, at: 0.5, len: 0.6, gain: 0.028, wave: 'sine' }],
  gate: () => run([523, 784, 1046, 1568], 0.06, 0.34, 0.036),
  boost: () => [{ f: 110, to: 660, len: 0.42, gain: 0.07, wave: 'sawtooth' }, ...run([784, 988, 1318, 1760], 0.055, 0.18, 0.034).map((n) => ({ ...n, at: n.at! + 0.16 }))],
  empty: () => [{ f: 200, to: 150, len: 0.12, gain: 0.05, wave: 'triangle' }, { f: 170, to: 120, at: 0.14, len: 0.14, gain: 0.05, wave: 'triangle' }],
  // 놀이
  count: () => [{ f: 659, len: 0.16, gain: 0.05, wave: 'triangle' }],
  go: () => [{ f: 1318, len: 0.42, gain: 0.05, wave: 'triangle' }, { f: 1976, len: 0.3, gain: 0.02, wave: 'sine' }],
  right: () => run([784, 1046, 1318], 0.07, 0.24, 0.045),
  wrong: () => [{ f: 330, to: 262, len: 0.2, gain: 0.045, wave: 'triangle' }, { f: 262, to: 220, at: 0.2, len: 0.26, gain: 0.04, wave: 'triangle' }],
  win: () => [...run([523, 659, 784, 1046, 784, 1046, 1318, 1568], 0.1, 0.32, 0.042), { f: 261.6, len: 1.2, gain: 0.04, wave: 'sine' }],
  pad: (n) => [{ f: [523.25, 659.25, 783.99, 1046.5][n % 4], len: 0.42, gain: 0.07, wave: 'triangle' }, { f: [523.25, 659.25, 783.99, 1046.5][n % 4] * 2, len: 0.2, gain: 0.02, wave: 'sine' }],
  turn: () => [{ f: 698, len: 0.18, gain: 0.024, wave: 'sine' }],
  coin: () => run([988, 1318.5], 0.08, 0.3, 0.035),
};
export const playSound = (name: string, step = 0) => {
  const notes = sounds[name];
  if (notes) chirp(notes(step));
};
