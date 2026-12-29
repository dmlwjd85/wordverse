// 누르고 있는 동안만 나는 단추와 글쇠.
import type { Input } from './steer';

type Axis = 'ahead' | 'rise' | 'side';
type Move = { axis: Axis; value: number };
const buttons: [string, string, string, Move, string][] = [
  ['voy-up', '위로 날기', '위', { axis: 'rise', value: 1 }, 'M3 8h2V6h2V4h2v2h2v2h2v2H3z'],
  ['voy-go', '앞으로 날기', '앞', { axis: 'ahead', value: 1 }, 'M7 1h2v2h2v2h2v2h-3v2H6V7H3V5h2V3h2zM6 11h4v2H6z'],
  ['voy-down', '아래로 날기', '아래', { axis: 'rise', value: -1 }, 'M3 5h10v2h-2v2H9v2H7V9H5V7H3z'],
  ['voy-back', '뒤로 날기', '뒤', { axis: 'ahead', value: -1 }, 'M6 2h4v2H6zM6 6h4v2h3v2h-2v2H9v2H7v-2H5v-2H3V8h3z'],
];
const keys: Record<string, Move> = {
  ArrowUp: { axis: 'ahead', value: 1 }, KeyW: { axis: 'ahead', value: 1 },
  ArrowDown: { axis: 'ahead', value: -1 }, KeyS: { axis: 'ahead', value: -1 },
  ArrowLeft: { axis: 'side', value: -1 }, KeyA: { axis: 'side', value: -1 },
  ArrowRight: { axis: 'side', value: 1 }, KeyD: { axis: 'side', value: 1 },
  KeyE: { axis: 'rise', value: 1 }, PageUp: { axis: 'rise', value: 1 },
  KeyQ: { axis: 'rise', value: -1 }, PageDown: { axis: 'rise', value: -1 },
};
export class Pad {
  private pressed = new Map<string, Move>();
  private group: HTMLElement;
  private host: HTMLElement;
  private input: Input;
  private wake: () => void;
  constructor(host: HTMLElement, input: Input, wake: () => void) {
    this.host = host;
    this.input = input;
    this.wake = wake;
    const group = document.createElement('div');
    group.className = 'voy-pad';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', '우주 날기 단추');
    this.group = group;
    for (const [cls, label, text, move, art] of buttons) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls + ' cursor-interaction';
      b.setAttribute('aria-label', label);
      b.innerHTML = `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${art}"/></svg><span>${text}</span>`;
      const on = () => {
        b.classList.add('on');
        this.press(cls, move);
      };
      const off = () => {
        b.classList.remove('on');
        this.release(cls);
      };
      b.addEventListener('pointerdown', (e) => {
        if (e.button) return;
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        on();
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(type, off);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      b.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) on();
      });
      b.addEventListener('keyup', off);
      group.append(b);
    }
    host.append(group);
    window.addEventListener('keydown', (e) => {
      const move = keys[e.code];
      if (!move || !this.listening(e)) return;
      e.preventDefault();
      if (!e.repeat) this.press(e.code, move);
    });
    window.addEventListener('keyup', (e) => this.release(e.code));
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('visibilitychange', () => document.hidden && this.clear());
  }
  /** 글을 쓰거나 창이 떠 있을 때는 글쇠를 가로채지 않는다. */
  private listening(e: KeyboardEvent) {
    if (this.host.hidden || !this.host.isConnected || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return false;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable], .voy-card')) return false;
    return !document.querySelector('dialog[open], .floater:not([hidden]), .drawer:not([hidden])');
  }
  private press(id: string, move: Move) {
    if (this.pressed.has(id)) return;
    if (!this.pressed.size) this.wake();
    this.pressed.set(id, move);
    this.sum();
  }
  private release(id: string) {
    if (this.pressed.delete(id)) this.sum();
  }
  private sum() {
    const total = { ahead: 0, rise: 0, side: 0 };
    for (const { axis, value } of this.pressed.values()) total[axis] += value;
    for (const axis of ['ahead', 'rise', 'side'] as const) this.input[axis] = Math.max(-1, Math.min(1, total[axis]));
  }
  clear() {
    this.pressed.clear();
    this.sum();
    this.input.hold = false;
    this.group.querySelectorAll('.on').forEach((b) => b.classList.remove('on'));
  }
}
