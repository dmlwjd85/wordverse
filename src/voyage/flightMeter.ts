// Opt-in on-device test. All counters are ephemeral and stay on this page.
// Measure through the rAF after the frame that handled the control / collision.
// Includes the browser's wait for a frame, not physical display or audio latency.
export class FlightMeter {
  private label = document.createElement('div');
  private pending?: number;
  private submitted?: number;
  private hit?: number;
  private elapsed = 0;
  private frames = 0;
  private fps = '–';
  private control = '–';
  private collision = '–';

  constructor(root: HTMLElement) {
    this.label.className = 'voy-perf';
    this.label.setAttribute('aria-hidden', 'true');
    root.append(this.label);
    const observe = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest('.voy-stick, .voy-pad button')) return;
      if (e.type === 'pointermove' && !e.target.closest('.voy-stick.on')) return;
      const at = e.timeStamp > 1e12 ? e.timeStamp - performance.timeOrigin : e.timeStamp;
      this.pending ??= at > 0 ? at : performance.now();
    };
    root.addEventListener('pointerdown', observe, true);
    root.addEventListener('pointermove', observe, true);
    document.addEventListener('visibilitychange', () => this.reset());
    this.display();
  }
  reset() {
    this.pending = this.submitted = this.hit = undefined;
    this.frames = this.elapsed = 0;
  }
  impact() {
    this.hit = performance.now();
  }
  startFrame(ms: number) {
    const now = performance.now();
    const update = this.submitted !== undefined || this.hit !== undefined;
    if (this.submitted !== undefined) this.control = Math.max(0, Math.round(now - this.submitted)) + 'ms';
    if (this.hit !== undefined) this.collision = Math.round(now - this.hit) + 'ms';
    this.submitted = this.pending;
    this.pending = this.hit = undefined;
    this.elapsed += ms;
    this.frames++;
    if (this.elapsed >= 750) {
      this.fps = String(Math.round((this.frames * 1000) / this.elapsed));
      this.frames = this.elapsed = 0;
      this.display();
    } else if (update) this.display();
  }
  private display() {
    this.label.textContent = `조작 ${this.control} · 충돌 ${this.collision} · ${this.fps} FPS`;
  }
}
