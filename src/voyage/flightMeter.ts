// Opt-in on-device test. All counters are ephemeral and stay on this page.
// Measure through the rAF after the frame that handled the control / collision.
// Includes the browser's wait for a frame, not physical display or audio latency.
export class FlightMeter {
  private label = document.createElement('div');
  private pending?: number;
  private submitted?: number;
  private received = 0;
  private delivery = 0;
  private recentDelivery = new Float64Array(120);
  private hit?: number;
  private elapsed = 0;
  private frames = 0;
  private scenes = 0;
  private worldFps = '–';
  private dirty = false;
  private refreshed = 0;
  private fps = '–';
  private control = '–';
  private collision = '–';
  private recent: number[] = [];
  private cursor = 0;

  constructor(root: HTMLElement) {
    this.label.className = 'voy-perf';
    this.label.setAttribute('aria-hidden', 'true');
    root.append(this.label);
    const observe = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest('.voy-stick, .voy-pad button')) return;
      this.input(e);
    };
    root.addEventListener('pointerdown', observe, true);
    document.addEventListener('visibilitychange', () => this.reset());
    this.display();
  }
  input(e: PointerEvent) {
    const at = e.timeStamp > 1e12 ? e.timeStamp - performance.timeOrigin : e.timeStamp;
    // Keep the oldest accepted event in each frame, even on a 240 Hz digitizer.
    if (this.pending === undefined) {
      this.received = performance.now();
      this.pending = at > 0 ? at : this.received;
    }
  }
  reset() {
    this.recent.length = this.cursor = 0;
    this.control = this.collision = this.worldFps = this.fps = '–';
    this.dirty = true;
    this.pending = this.submitted = this.hit = undefined;
    this.frames = this.scenes = this.elapsed = 0;
  }
  // Count accepted background submissions independently of pilot updates.
  worldFrame() {
    this.scenes++;
  }
  impact() {
    this.hit = performance.now();
  }
  startFrame(ms: number) {
    const now = performance.now();
    const impacted = this.hit !== undefined;
    const update = this.submitted !== undefined || impacted;
    if (this.submitted !== undefined) {
      const ms = Math.max(0, now - this.submitted);
      this.control = Math.round(ms) + 'ms';
      this.recent[this.cursor] = ms;
      this.recentDelivery[this.cursor] = this.delivery;
      this.cursor = (this.cursor + 1) % 120;
    }
    if (this.hit !== undefined) this.collision = Math.round(now - this.hit) + 'ms';
    this.submitted = this.pending;
    if (this.pending !== undefined) this.delivery = Math.max(0, this.received - this.pending);
    this.pending = this.hit = undefined;
    this.dirty ||= update;
    this.elapsed += ms;
    this.frames++;
    if (this.elapsed >= 750) {
      this.worldFps = String(Math.round((this.scenes * 1000) / this.elapsed));
      this.fps = String(Math.round((this.frames * 1000) / this.elapsed));
      this.frames = this.scenes = this.elapsed = 0;
      this.dirty = true;
    }
    if (this.dirty && (now - this.refreshed >= 150 || impacted)) {
      this.dirty = false;
      this.refreshed = now;
      this.display();
    }
  }
  private display() {
    const times = this.recent.slice().sort((a, b) => a - b);
    const n = times.length;
    const stats =
      n < 10
        ? ''
        : `\n최근 ${n}회 · P95 ${Math.ceil(times[Math.ceil(n * 0.95) - 1])}ms · 최대 ${Math.ceil(times[n - 1])}ms`;
    // Pair timings from the same event, not maxima from different frames.
    let split = '';
    const worst = times[n - 1];
    if (worst >= 100 && n >= 10) {
      const wait = Math.round(this.recentDelivery[this.recent.indexOf(worst)]);
      split = `\n최대 지연 중 입력 대기 ${wait}ms · 이후 ${Math.ceil(worst) - wait}ms`;
    }
    this.label.textContent = `조작 ${this.control} · 충돌 ${this.collision}\n조종 ${this.fps} FPS · 배경 ${this.worldFps} FPS${stats}${split}`;
  }
}
