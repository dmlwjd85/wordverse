// 누르고 있는 동안만 나는 단추와 글쇠.
import { joystickArt } from './joystick';
import type { Input } from './steer';

type Axis = 'ahead' | 'rise' | 'side';
type Move = { axis: Axis; value: number };
const buttons: [string, string, string, Move, string][] = [
  ['voy-up', '위로 날기', '위', { axis: 'rise', value: 1 }, 'M3 8h2V6h2V4h2v2h2v2h2v2H3z'],
  ['voy-down', '아래로 날기', '아래', { axis: 'rise', value: -1 }, 'M3 5h10v2h-2v2H9v2H7V9H5V7H3z'],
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
  private stick: HTMLElement;
  private rocket: HTMLButtonElement;
  private host: HTMLElement;
  private input: Input;
  private wake: () => void;
  observeMove?: (e: PointerEvent) => void;
  steerPilot?: () => void;
  private stickId = -1;
  private lean = { x: 0, y: 0 };
  constructor(host: HTMLElement, input: Input, wake: () => void, blast: () => void) {
    this.host = host;
    this.input = input;
    this.wake = wake;
    this.stick = this.makeStick();
    const group = document.createElement('div');
    group.className = 'voy-pad';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', '우주 날기 단추');
    this.group = group;
    // 누르는 순간 바로 쌩 달리도록 손을 떼기 전에 켠다.
    const rocket = (this.rocket = document.createElement('button'));
    rocket.type = 'button';
    rocket.className = 'voy-rocket cursor-interaction';
    rocket.setAttribute('aria-label', '부스터');
    rocket.innerHTML = '<i></i><svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M7 1h2v1h1v2h1v5h1v1h1v3h-2v-1H5v1H3v-3h1V9h1V4h1V2h1zM7 5v2h2V5zM6 13h4v1H9v2H7v-2H6z"/></svg><span>부스터</span>';
    rocket.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      e.preventDefault();
      blast();
    });
    rocket.addEventListener('keydown', (e) => {
      if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
      e.preventDefault();
      e.stopPropagation();
      blast();
    });
    rocket.addEventListener('contextmenu', (e) => e.preventDefault());
    group.append(rocket);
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
    host.append(this.stick, group);
    window.addEventListener('keydown', (e) => {
      const move = keys[e.code];
      if (e.code === 'Space' && this.listening(e) && !(e.target instanceof Element && e.target.closest('button, a'))) {
        e.preventDefault();
        if (!e.repeat) blast();
        return;
      }
      if (!move || !this.listening(e)) return;
      e.preventDefault();
      if (!e.repeat) this.press(e.code, move);
    });
    window.addEventListener('keyup', (e) => this.release(e.code));
    window.addEventListener('blur', () => this.clear());
    window.addEventListener('resize', () => { if (this.stickId >= 0) this.center(); });
    document.addEventListener('visibilitychange', () => document.hidden && this.clear());
  }
  /** 엄지로 미는 조종 막대. 위로 밀면 앞으로, 옆으로 밀면 그쪽으로 돈다. */
  private makeStick() {
    const stick = document.createElement('div');
    stick.className = 'voy-stick cursor-interaction';
    stick.setAttribute('aria-hidden', 'true');
    stick.innerHTML = '<i class="voy-knob"></i>';
    const knob = stick.firstElementChild as HTMLElement;
    joystickArt(stick, knob);
    // Read geometry once before changing any styles. Pointer moves can arrive
    // several times within one screen refresh.
    let cx = 0, cy = 0, reach = 1, cell = 1, lastX = 0, lastY = 0;
    let newest = -1, px = NaN, py = NaN;
    const move = (e: PointerEvent) => {
      // Some browsers deliver raw motion before the next animation frame
      // and then replay its end point as a regular pointermove.
      if (e.pointerId !== this.stickId || e.timeStamp < newest) return;
      newest = e.timeStamp;
      if (px === e.clientX && py === e.clientY) return;
      if (e.type !== 'pointerdown') this.observeMove?.(e);
      px = e.clientX;
      py = e.clientY;
      let x = (e.clientX - cx) / reach, y = (cy - e.clientY) / reach;
      const far = Math.hypot(x, y);
      if (far > 1) {
        x /= far;
        y /= far;
      }
      // 가운데 조금은 쉬는 자리다. 손이 떨려도 배가 흔들리지 않는다.
      const soft = (v: number) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
      this.lean.x = soft(x);
      this.lean.y = soft(y);
      const dx = Math.round(x * 8) * cell, dy = Math.round(-y * 8) * cell;
      if (dx !== lastX || dy !== lastY) {
        knob.style.transform = `translate3d(${dx}px,${dy}px,0)`;
        lastX = dx;
        lastY = dy;
      }
      if (this.lean.x || this.lean.y) this.wake();
      this.sum();
      this.steerPilot?.();
    };
    const off = (e: PointerEvent) => {
      if (e.pointerId === this.stickId) this.center();
    };
    stick.addEventListener('pointerdown', (e) => {
      if (e.button || this.stickId >= 0) return;
      e.preventDefault();
      e.stopPropagation();
      const b = stick.getBoundingClientRect();
      cx = b.left + b.width / 2;
      cy = b.top + b.height / 2;
      reach = Math.max(1, b.width * 0.36);
      cell = stick.offsetWidth / 41;
      lastX = lastY = 0;
      newest = -1;
      px = py = NaN;
      this.stickId = e.pointerId;
      stick.setPointerCapture(this.stickId);
      stick.classList.add('on');
      move(e);
    });
    stick.addEventListener('pointermove', move, { passive: true });
    if ('onpointerrawupdate' in window) {
      stick.addEventListener('pointerrawupdate', move as EventListener, { passive: true });
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) stick.addEventListener(type, off);
    stick.addEventListener('contextmenu', (e) => e.preventDefault());
    return stick;
  }
  private center() {
    this.stickId = -1;
    this.lean = { x: 0, y: 0 };
    this.stick.classList.remove('on');
    (this.stick.firstElementChild as HTMLElement).style.transform = '';
    this.sum();
  }
  /** 부스터에 남은 별빛. */
  gauge(fuel: number, on: boolean) {
    const full = Math.floor(fuel / 0.34 + 0.001), mark = full + (on ? '!' : '') + Math.round(fuel * 24);
    if (this.rocket.dataset.mark === mark) return;
    this.rocket.dataset.mark = mark;
    this.rocket.style.setProperty('--fuel', `${Math.round(fuel * 24) / 0.24}%`);
    this.rocket.classList.toggle('on', on);
    this.rocket.classList.toggle('empty', full < 1);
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
    if (!this.pressed.size) {
      this.input.ahead = this.lean.y;
      this.input.side = this.lean.x;
      this.input.rise = 0;
      return;
    }
    const total = { ahead: this.lean.y, rise: 0, side: this.lean.x };
    for (const { axis, value } of this.pressed.values()) total[axis] += value;
    for (const axis of ['ahead', 'rise', 'side'] as const) this.input[axis] = Math.max(-1, Math.min(1, total[axis]));
  }
  clear() {
    this.pressed.clear();
    this.center();
    this.input.hold = false;
    this.group.querySelectorAll('.on').forEach((b) => b.classList.remove('on'));
  }
}
