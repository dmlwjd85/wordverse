import './floatingDrawing.css';
import { btn, make } from '../ui';
import { minus, plus, size, type Vec } from './steer';
import { driftingDrawing, type Plan } from './plans';
import { rememberDrawing, progress, saved } from './drawings';
import type { Voyage } from './voyage';

/** 자유 탐험의 도면은 우주 좌표에 하나만 둔다. 터치하기 전에는 수집하지 않는다. */
export class FloatingDrawing {
  private button: HTMLButtonElement;
  private sea: Voyage;
  private readonly reaction: HTMLElement;
  private readonly parking: HTMLElement;
  private learned: () => ReadonlySet<string>;
  private day: () => number;
  private plan?: Plan;
  private pos?: Vec;
  private last?: Vec;
  private wait = 0;
  private elapsed = 0;
  private missed = 0;
  private exhausted = false;

  constructor(sea: Voyage, learned: () => ReadonlySet<string>, day: () => number, open: (plan: Plan) => void) {
    this.sea = sea;
    this.reaction = sea.root.querySelector<HTMLElement>('.voy-ouch')!;
    this.parking = sea.root.querySelector<HTMLElement>('.voy-park')!;
    this.learned = learned;
    this.day = day;
    this.button = btn(sea.root, 'voy-paper', '떠 있는 설계도 줍기', () => {
      const plan = this.plan;
      if (!plan || this.button.hidden || sea.parked || sea.play || sea.auto || sea.traveling || sea.docked) return;
      this.reset();
      this.wait = 78;
      if (rememberDrawing(plan)) open(plan);
    });
    this.button.hidden = true;
    make(this.button, 'i');
    make(this.button, 'span', '', '도면 줍기');
  }

  reset() {
    this.button.hidden = true;
    this.plan = this.pos = this.last = undefined;
    this.elapsed = this.missed = this.wait = 0;
    this.exhausted = false;
  }

  frame(dt: number, free: boolean, near?: string) {
    if (!free) {
      if (!this.button.hidden) this.button.hidden = true;
      this.pos = this.last = undefined;
      this.missed = this.elapsed = 0;
      return;
    }
    if (this.exhausted) return;
    const eye = this.sea.view;
    if (this.wait > 0) {
      if (this.last) this.wait -= size(minus(eye.pos, this.last));
      this.last = eye.pos;
      return;
    }
    const [w, h] = this.sea.dots;
    if (!this.pos) {
      this.elapsed += dt;
      if (this.elapsed < 0.45 || !w || !h) return;
      this.plan = driftingDrawing(this.learned(), saved(), progress(), near, this.day());
      if (!this.plan) {
        this.exhausted = true;
        return;
      }
      const d = 48,
        top = d * Math.tan(eye.fov / 2);
      const ahead = plus(eye.pos, eye.forward, d);
      // 주차와 조종을 가리지 않도록 도면은 위쪽 빈자리에서 시작한다.
      const tall = !this.sea.wide;
      this.pos = plus(
        plus(ahead, eye.up, top * (tall ? 0.32 : 0.19)),
        eye.right,
        (top * (tall ? 0.54 : 0.44) * w) / h,
      );
    }
    const [x, y, z] = this.sea.at(this.pos);
    if (z < 4 || x < w * 0.29 || x > w * 0.86 || y < h * 0.22 || y > h * 0.72) {
      this.button.hidden = true;
      this.missed += dt;
      // 지나쳤다면 방향을 바꾼 뒤에도 다시 발견할 수 있다.
      if (this.missed > 3) {
        this.reset();
      }
      return;
    }
    this.missed = 0;
    if (this.button.hidden) this.button.hidden = false;
    const k = this.sea.grain, px = Math.round(Math.min(w*k - 58, Math.max(58, x*k)));
    const py = Math.round(y*k);
    this.button.style.transform = `translate3d(${px}px,${py}px,0) translate(-50%,-50%)`;
    const scale = Math.min(1.24, Math.max(0.88, Math.sqrt(48 / z))).toFixed(2);
    if (this.button.style.getPropertyValue('--paper-scale') !== scale) this.button.style.setProperty('--paper-scale', scale);
    // Keep the drawing in its world position. Yield only while it covers a reaction or its parking button.
    const covered = !this.reaction.hidden && this.overlapsReply();
    this.button.style.visibility = covered ? 'hidden' : '';
  }

  private overlapsReply() {
    const paper = this.button.getBoundingClientRect();
    for (const item of [this.reaction, this.parking]) {
      if (item.hidden) continue;
      const box = item.getBoundingClientRect();
      if (box.width && paper.left < box.right + 4 && paper.right > box.left - 4 &&
          paper.top < box.bottom + 4 && paper.bottom > box.top - 4) return true;
    }
    return false;
  }
}
