import { playSound } from './sounds';
import { btn, make } from '../ui';

const key = 'bichum:train:';
type Effect = 'sound' | 'buzz';
function load(key: string) {
  try { return localStorage.getItem(key) !== 'off'; } catch { return true; }
}
const on = { sound: load(key + 'sound'), buzz: load(key + 'buzz') };
export function trainOptions(host: HTMLElement) {
  const row = make(host, 'div', 'voy-train-options');
  const add = (effect: Effect, name: string) => {
    const button = btn(row, 'voy-button', name, () => {
      on[effect] = !on[effect];
      try { localStorage.setItem(key + effect, on[effect] ? 'on' : 'off'); } catch { /* local to this page */ }
      update();
      if (effect === 'sound' && on.sound) playSound('clack');
      if (effect === 'buzz' && on.buzz) pulse();
    });
    const update = () => {
      button.setAttribute('aria-pressed', String(on[effect]));
      button.textContent = name + (on[effect] ? ' 켬' : ' 끔');
    };
    update();
  };
  add('sound', '바퀴 소리');
  if (typeof navigator.vibrate === 'function') add('buzz', '진동');
  else make(row, 'small', '', '이 기기는 진동을 지원하지 않아.');
  return row;
}
function pulse() {
  try { navigator.vibrate?.(8); } catch { /* browser may forbid vibration */ }
}
export class Wheels {
  private distance = 0;
  private last = -1000;
  roll(metres: number) {
    if (document.hidden || metres <= 0) return;
    this.distance += metres;
    if (this.distance < 8) return;
    this.distance %= 8;
    const now = performance.now();
    if (now - this.last < 235) return;
    this.last = now;
    if (on.sound) playSound('clack');
    if (on.buzz) pulse();
  }
}
