import { FlightCanvas } from './flightCanvas';
import { FIELDS, Screen, View, type Eye, type Scene } from './screen';
import type { Vec } from './steer';

type Atlas = { frames: number[][]; layers: number };
export type WorldJob =
  | { type: 'init'; canvas: OffscreenCanvas; atlas: Atlas; touch: boolean }
  | { type: 'colors'; rows: number[][][] }
  | { type: 'track'; mesh?: Float32Array }
  | { type: 'sheet'; index: number; bitmap: ImageBitmap; height: number }
  | {
      type: 'frame';
      width: number;
      height: number;
      scale: number;
      eye: Eye;
      time: number;
      scene: Scene;
      flow: Vec;
      sprites: Float32Array;
      solid: number;
      glow: number;
    };
export type WorldReply = { type: 'ready' } | { type: 'error' } | { type: 'painted'; sprites: Float32Array };

/** One transferable buffer is also the permit to draw. Never enqueue a run of
 * obsolete camera positions when the compositor or a slow GPU falls behind. */
export class WorldSurface extends View {
  private worker?: Worker;
  private local?: Screen;
  private canvas: HTMLCanvasElement;
  private touch: boolean;
  private swap: (replacement: HTMLCanvasElement) => void;
  private lost: () => void;
  private atlas!: Atlas;
  private images = new Map<number, { image: HTMLImageElement; height: number }>();
  private palette?: number[][][];
  private mesh?: Float32Array;
  private scale = 1;
  private sprites?: Float32Array;
  private transferred = false;
  private submittedAt = 0;
  private lastBusyCheck = 0;
  private renderTime = 0;
  takeRenderTime() {
    const ms = this.renderTime;
    this.renderTime = 0;
    return ms;
  }

  constructor(
    canvas: HTMLCanvasElement,
    touch: boolean,
    swap: (replacement: HTMLCanvasElement) => void,
    lost: () => void,
  ) {
    super();
    this.canvas = canvas;
    this.touch = touch;
    this.swap = swap;
    this.lost = lost;
  }

  frameTable(frames: number[][], layers: number) {
    this.atlas = { frames, layers };
  }

  async start() {
    if (
      typeof Worker !== 'undefined' &&
      typeof createImageBitmap === 'function' &&
      typeof this.canvas.transferControlToOffscreen === 'function'
    ) {
      try {
        const worker = new Worker(new URL('./world.worker.ts', import.meta.url), {
          type: 'module',
          name: 'voyage-sky',
        });
        this.worker = worker;
        const canvas = this.canvas.transferControlToOffscreen();
        this.transferred = true;
        await new Promise<void>((resolve, reject) => {
          const timer = window.setTimeout(() => reject(new Error('World renderer timeout')), 10000);
          const finish = (ok: boolean) => {
            window.clearTimeout(timer);
            if (ok) resolve();
            else reject(new Error('Offscreen WebGL unavailable'));
          };
          worker.onerror = (e) => {
            e.preventDefault();
            finish(false);
          };
          worker.onmessage = (e: MessageEvent<WorldReply>) => finish(e.data.type === 'ready');
          const init: WorldJob = { type: 'init', canvas, atlas: this.atlas, touch: this.touch };
          worker.postMessage(init, [canvas]);
        });
        this.sprites = new Float32Array(this.solid.data.length + this.glow.data.length);
        worker.onerror = (e) => {
          e.preventDefault();
          this.fallback();
        };
        worker.onmessageerror = () => this.fallback();
        worker.onmessage = ({ data }: MessageEvent<WorldReply>) => {
          if (this.worker !== worker) return;
          if (data.type === 'painted') {
            this.renderTime = performance.now() - this.submittedAt;
            this.sprites = data.sprites;
          } else if (data.type === 'error') this.fallback();
        };
        return;
      } catch {
        /* An unsupported worker or a CSP restriction must not disable flight. */
      }
    }
    this.useLocal();
  }

  private fallback() {
    if (!this.worker) return;
    try {
      this.useLocal();
    } catch {
      this.lost();
    }
  }

  private useLocal() {
    this.worker?.terminate();
    this.worker = undefined;
    this.sprites = undefined;
    // A transferred element cannot be rebound to a different WebGL context.
    if (this.transferred) {
      const replacement = this.canvas.cloneNode(false) as HTMLCanvasElement;
      this.canvas.replaceWith(replacement);
      this.canvas = replacement;
      this.swap(replacement);
      this.transferred = false;
    }
    const screen = (this.local = new Screen(this.canvas, this.touch, this));
    screen.frameTable(this.atlas.frames, this.atlas.layers);
    for (const [index, { image, height }] of this.images) screen.sheet(index, image, height);

    if (this.palette) screen.colors(this.palette);
    if (this.mesh) screen.lay(this.mesh);
    screen.resize(this.dots[0], this.dots[1], this.scale);
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost();
    });
  }

  async sheet(index: number, image: HTMLImageElement, height: number) {
    this.images.set(index, { image, height });
    if (this.local) return this.local.sheet(index, image, height);
    try {
      const bitmap = await createImageBitmap(image, { premultiplyAlpha: 'none' });
      if (!this.worker) {
        bitmap.close();
        return;
      }
      const job: WorldJob = { type: 'sheet', index, bitmap, height };
      this.worker.postMessage(job, [bitmap]);
    } catch {
      this.fallback();
    }
  }
  colors(rows: number[][][]) {
    this.fast?.clear();
    this.palette = rows;
    if (this.local) this.local.colors(rows);
    else this.worker?.postMessage({ type: 'colors', rows } satisfies WorldJob);
  }
  lay(mesh?: Float32Array) {
    this.mesh = mesh;
    if (this.local) this.local.lay(mesh);
    else this.worker?.postMessage({ type: 'track', mesh } satisfies WorldJob);
  }
  resize(width: number, height: number, scale: number) {
    if (this.dots[0] === width && this.dots[1] === height && this.scale === scale) return false;
    this.dots = [width, height];
    this.scale = scale;
    this.local?.resize(width, height, scale);
    return true;
  }
  get busy() {
    if (this.worker && !this.sprites) {
      const now = performance.now();
      // A hidden tab or a parked ship doesn't run animation frames.
      if (document.hidden || now - this.lastBusyCheck > 1000) this.submittedAt = now;
      else if (now - this.submittedAt > 4000) this.fallback();
      this.lastBusyCheck = now;
    }
    return !!this.worker && !this.sprites;
  }
  private fast?: FlightCanvas;
  private flight = false;
  get fastFlight() {
    return this.flight;
  }
  private preparing = false;
  private warmFlight() {
    if (this.preparing || this.fast || typeof requestIdleCallback !== 'function') return;
    this.preparing = true;
    requestIdleCallback(() => {
      this.preparing = false;
      if (this.canvas.isConnected) this.fast ??= new FlightCanvas();
    });
  }
  freeFlight(pilot: boolean, slow: boolean) {
    if (!pilot && slow) this.warmFlight();
    this.flight = pilot && (this.flight || slow);
    if (!this.flight && this.fast && this.fast.canvas.isConnected) {
      this.fast.canvas.remove();
      this.canvas.style.visibility = '';
    }
    return this.flight;
  }
  render(eye: Eye, time: number, scene: Scene, flow: Vec) {
    if (this.flight) {
      const fast = (this.fast ??= new FlightCanvas());
      if (!fast.canvas.isConnected) {
        fast.canvas.className = 'voy-space voy-flight';
        fast.canvas.setAttribute('aria-hidden', 'true');
        this.canvas.after(fast.canvas);
        this.canvas.style.visibility = 'hidden';
      }
      fast.canvas.style.width = this.canvas.style.width;
      fast.canvas.style.height = this.canvas.style.height;
      fast.draw(this, eye, scene, this.atlas.frames, this.images, this.palette ?? []);
      return true;
    }
    if (this.busy) return false;
    if (this.local) {
      this.local.render(eye, time, scene, flow);
      return true;
    }
    const sprites = this.sprites;
    if (!this.worker || !sprites) return false;
    const solid = this.solid.count,
      glow = this.glow.count;
    sprites.set(this.solid.data.subarray(0, solid * FIELDS));
    sprites.set(this.glow.data.subarray(0, glow * FIELDS), solid * FIELDS);
    const job: WorldJob = {
      type: 'frame',
      width: this.dots[0],
      height: this.dots[1],
      scale: this.scale,
      eye,
      time,
      scene,
      flow,
      sprites,
      solid,
      glow,
    };
    this.lastBusyCheck = this.submittedAt = performance.now();
    this.sprites = undefined;
    try {
      this.worker.postMessage(job, [sprites.buffer]);
      return true;
    } catch {
      this.fallback();
      return false;
    }
  }
}
