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
  turn: () => [{ f: 698, len: 0.18, gain: 0.024, wave: 'sine' }],
  coin: () => run([988, 1318.5], 0.08, 0.3, 0.035),
};
export const playSound = (name: string, step = 0) => {
  const notes = sounds[name];
  if (notes) chirp(notes(step));
};
