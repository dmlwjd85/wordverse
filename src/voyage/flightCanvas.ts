import { FIELDS, type Eye, type Scene, type View } from './screen';
import { pixels } from './pixels';
import { rasterSize } from './flightPace';

const tau = 2 * Math.PI;
const wrap = (x: number) => x - Math.floor(x);
const color = (c: ArrayLike<number>, i = 0) =>
  `rgb(${Math.round(255 * c[i])} ${Math.round(255 * c[i + 1])} ${Math.round(255 * c[i + 2])})`;
function tile(w: number, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
type Sheets = Map<number, { image: HTMLImageElement }>;
type Stamp = { d: Float32Array; i: number; x: number; y: number; z: number; w: number; h: number; glow: boolean };

// The sky is a periodic strip of pixel clusters. Scroll with the heading, never
// the clock. Draw only the changing palette and the two nearest horizons.
function galaxy() {
  const c = tile(512, 512),
    g = c.getContext('2d')!;
  let s = 211;
  const rand = () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 520; i++) {
    const x = 512 * rand(),
      y = 230 + 61 * Math.sin((tau * x) / 512) + (rand() + rand() - 1) * 178;
    g.fillStyle = i % 3 ? '#879cff0a' : '#ff96ee0d';
    for (let j = 0; j < 20; j++) {
      const u = Math.floor(x + rand() * 38),
        v = Math.floor(y + rand() * 27),
        size = 1 + Math.floor(12 * rand());
      g.fillRect(u % 512, v, size, size);
      if ((u % 512) + size > 512) g.fillRect((u % 512) - 512, v, size, size);
    }
  }
  for (let i = 0; i < 1350; i++) {
    const x = Math.floor(512 * rand()),
      y = Math.floor(512 * rand());
    g.fillStyle = i % 5 ? '#afbdff87' : '#fff4c9';
    g.fillRect(x, y, 1, 1);
    if (i % 41 === 1) {
      g.fillRect(x - 1, y, 3, 1);
      g.fillRect(x, y - 1, 1, 3);
    }
  }
  return c;
}

// Turn longitude, latitude and lambertian light into lookups, shared by every
// rotating planet at this diameter. Colour sectors follow the same rotation and
// land cutout as the GPU shader, so the label still meets the correct face.
class Sphere {
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  data: ImageData;
  points: Float32Array;
  count = 0;
  cache = new Map<number, { bucket: number; img: HTMLCanvasElement }>();
  constructor(n: number) {
    this.canvas = tile(n);
    this.g = this.canvas.getContext('2d', { willReadFrequently: true })!;
    this.data = this.g.createImageData(n, n);
    this.points = new Float32Array(n * n * 5);
    const c = Math.cos(0.2),
      s = Math.sin(0.2);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (((x + 0.5) * 2) / n - 1) * 1.02,
          v = (1 - ((y + 0.5) * 2) / n) * 1.02,
          r = u * u + v * v;
        if (r > 1) continue;
        const a = c * u - s * v,
          b = s * u + c * v,
          z = Math.sqrt(1 - r),
          l = -0.45 * a + 0.62 * b + 0.64 * z;
        const p = this.points;
        p[this.count++] = y * n + x;
        p[this.count++] = Math.atan2(a, z) / tau;
        p[this.count++] = 0.5 - Math.asin(b) / Math.PI;
        p[this.count++] = (0.36 + l * 0.5) * 4.6;
        p[this.count++] = r > 0.9 ? (l > -0.2 ? 5 : 6) : -1;
      }
  }
  paint(turn: number, colors: number[][], land: ImageData, row: number) {
    const n = this.canvas.width,
      bucket = Math.floor(wrap(turn / tau) * n * 2);
    const entry = this.cache.get(row);
    if (entry?.bucket === bucket) return entry.img;
    const out = new Uint32Array(this.data.data.buffer),
      p = this.points;
    const ramp = new Uint8ClampedArray(colors.length * 28);
    for (let m = 0; m < colors.length; m++)
      for (let tone = 0; tone < 7; tone++) {
        const i = m * 28 + tone * 4;
        for (let a = 0; a < 3; a++) {
          const b = colors[m][a],
            night = (a === 2 ? 0.3 : 0.085) * 0.65 + b * 0.14,
            k = tone === 0 ? 0.24 : tone === 1 ? 0.52 : 0.8;
          ramp[i + a] =
            255 *
            (tone >= 5
              ? (tone === 5 ? 1 : 0.62) * (b * 0.45 + (a === 0 ? 0.62 : 0.97) * 0.55)
              : tone === 4
                ? b * 0.55 + 0.44
                : tone === 3
                  ? b
                  : night * (1 - k) + b * k);
        }
        ramp[i + 3] = 255;
      }
    const paint = new Uint32Array(ramp.buffer),
      { data, width, height } = land;
    for (let j = 0; j < this.count; j += 5) {
      const i = p[j],
        lon = p[j + 1] + turn / tau;
      const x = Math.floor((width - 1) * Math.abs(wrap(lon * 1.5) * 2 - 1)),
        y = Math.floor((height - 1) * p[j + 2]);
      const k = 4 * (y * width + x),
        L = (data[k] * 0.3 + data[k + 1] * 0.59 + data[k + 2] * 0.11) / 255 - 0.5;
      const base = Math.floor(wrap(lon + (L * 0.34 + 0.5) / colors.length) * colors.length);
      const tone = p[j + 4] >= 0 ? p[j + 4] : Math.max(0, Math.min(4, Math.floor(p[j + 3] + L * 4.37)));
      out[i] = paint[7 * base + tone];
    }
    if (!entry && this.cache.size >= Math.max(4, Math.floor(170000 / (n * n))))
      this.cache.delete(this.cache.keys().next().value!);
    const img = entry?.img ?? tile(n);
    img.getContext('2d', { willReadFrequently: true })!.putImageData(this.data, 0, 0);
    this.cache.set(row, { bucket, img });
    return img;
  }
}

/** Free flight has no mesh. Every camera-facing quad has a constant depth.
 * On slow GPUs we can project the same culled batches, back to front, with
 * nearest-neighbour draws instead of submitting a full sky shader every tick. */
export class FlightCanvas {
  canvas = tile(1);
  private g = this.canvas.getContext('2d', { alpha: false, willReadFrequently: true })!;
  private sky = galaxy();
  private lights = new Map<string, HTMLCanvasElement>();
  clear() {
    this.spheres.clear();
  }
  private spheres = new Map<number, Sphere>();
  private land?: ImageData;
  private readonly enlarged = new Map<number, HTMLCanvasElement>();
  private tones = new Map<string, HTMLCanvasElement>();
  // Small candy and confetti sprites share a handful of colour variants.
  // Bake each variant once, keeping each outline texel fully transparent or solid.
  private tint(img: HTMLImageElement, box: number[], d: Float32Array, i: number) {
    const mix = Math.round(d[i + 12] * 4) / 4;
    const key = d[i + 6] + '/' + color(d, i + 8) + '/' + mix;
    const cached = this.tones.get(key);
    if (cached) return cached;
    const src = pixels(img, box),
      crop = tile(src.width, src.height),
      g = crop.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(src, 0, 0);
    const data = g.getImageData(0, 0, crop.width, crop.height);
    for (let k = 0; k < data.data.length; k += 4)
      for (let j = 0; j < 3; j++) data.data[k + j] = (data.data[k + j] * (1 - mix) + 255 * mix) * d[i + j + 8];
    g.putImageData(data, 0, 0);
    if (this.tones.size >= 100) this.tones.delete(this.tones.keys().next().value!);
    this.tones.set(key, crop);
    return crop;
  }
  private stamps: Stamp[] = [];
  private pool: Stamp[] = [];
  private light(c: string) {
    let lamp = this.lights.get(c);
    if (!lamp) {
      if (this.lights.size >= 96) this.lights.clear();
      lamp = tile(64);
      const g = lamp.getContext('2d')!;
      g.fillStyle = c;
      for (let r = 31; r >= 3; r -= 4) {
        g.globalAlpha = (1 - r / 36) * 0.15;
        for (let y = -r; y <= r; y++) {
          const dx = Math.round(Math.sqrt(r * r - y * y));
          g.fillRect(32 - dx, 32 + y, dx * 2, 1);
        }
      }
      this.lights.set(c, lamp);
    }
    return lamp;
  }
  private horizon(eye: Eye, scene: Scene, images: Sheets, f: number) {
    const g = this.g,
      w = this.canvas.width,
      h = this.canvas.height;
    const yaw = Math.atan2(eye.forward[0], -eye.forward[2]) / tau,
      mid = Math.round(h / 2 + f * Math.asin(eye.forward[1]));
    g.fillStyle = color(scene.warm, 0);
    g.fillRect(0, 0, w, h);
    const band = Math.round(h / 13);
    for (let i = -5; i <= 5; i++) {
      g.fillStyle = color(i < 0 ? scene.cool : scene.warm, 3 * Math.round((5 - Math.abs(i)) * 0.6 * scene.lush));
      g.fillRect(0, mid + i * band, w, band);
    }
    const unit = Math.ceil(Math.max(h, (f * tau) / 4)),
      start = -Math.round(wrap(yaw * 4) * unit);
    g.globalAlpha = 0.23 + 0.77 * scene.glow;
    for (let x = start; x < w; x += unit)
      for (let y = ((mid - unit / 2) % unit) - unit; y < h; y += unit)
        g.drawImage(this.sky, x, Math.floor(y), unit, unit);
    for (const l of scene.wide) {
      const img = images.get(l.layer)?.image;
      if (!img || l.show < 0.015) continue;
      const [a, b, c, d] = l.box,
        top = Math.round(mid - l.top * f),
        height = Math.ceil(l.span * f),
        width = Math.round((f * tau) / 6);
      g.globalAlpha = 0.82 * l.show;
      g.fillStyle = color(l.floor);
      g.fillRect(0, top + height, w, Math.max(0, h - top - height));
      const offset = w / 2 - yaw * width * 6;
      for (let i = Math.floor(-offset / width); offset + i * width < w; i++) {
        const flip = i % 2 ? -1 : 1;
        g.setTransform(flip, 0, 0, 1, Math.round(offset + (flip < 0 ? i + 1 : i) * width), top);
        g.drawImage(img, a, b, c, d, 0, 0, width, height);
      }
      g.resetTransform();
    }
    g.globalAlpha = 1;
  }
  draw(view: View, eye: Eye, scene: Scene, frames: number[][], images: Sheets, palette: number[][][]) {
    const [w, h] = rasterSize(
      view.dots[0],
      view.dots[1],
      Math.min(0.5, Math.sqrt(960000 / (view.dots[0] * view.dots[1]))),
    );
    const g = this.g;
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      g.imageSmoothingEnabled = false;
    }
    const f = h / (2 * Math.tan(eye.fov * 0.5));
    this.horizon(eye, scene, images, f);
    const { pos, right, up, forward } = eye;
    let n = 0;
    for (const batch of [view.solid, view.glow]) {
      const d = batch.data;
      for (let i = 0; i < batch.count * FIELDS; i += FIELDS) {
        const dx = d[i] - pos[0],
          dy = d[i + 1] - pos[1],
          dz = d[i + 2] - pos[2],
          z = dx * forward[0] + dy * forward[1] + dz * forward[2];
        if (z < 0.39) continue;
        const k = f / z,
          x = w / 2 + k * (dx * right[0] + dy * right[1] + dz * right[2]),
          y = h / 2 - k * (dx * up[0] + dy * up[1] + dz * up[2]),
          a = d[i + 4] * k,
          b = d[i + 5] * k;
        const pad = (Math.abs(a) + Math.abs(b)) * 0.5;
        if (pad < 0.4 || x < -pad || y < -pad || x > w + pad || y > h + pad) continue;
        const item = this.pool[n] ?? (this.pool[n] = {} as Stamp);
        item.d = d;
        item.i = i;
        item.x = x;
        item.y = y;
        item.w = a;
        item.h = b;
        item.z = z;
        item.glow = batch === view.glow;
        this.stamps[n++] = item;
      }
    }
    this.stamps.length = n;
    this.stamps.sort((a, b) => b.z - a.z);
    for (const item of this.stamps) {
      const { d, i, x, y, w: a, h: b, z, glow } = item,
        kind = d[i + 7] % 10,
        alpha = d[i + 11] * Math.max(0.16, 1 - Math.max(0, z - 70 * scene.haze * scene.haze) / (250 * scene.haze));
      if (alpha < 0.03 || (kind === 1 && (Math.abs(a) < 3 || alpha < 0.09))) continue;
      g.globalAlpha = Math.min(alpha, 1);
      if (kind === 1) {
        g.drawImage(this.light(color(d, i + 8)), x - a / 2, y - b / 2, a, b);
        continue;
      }
      const box = frames[d[i + 6]],
        img = images.get(box[4])?.image;
      if (!img) continue;
      const [sx, sy, sw, sh] = box;
      if (kind === 3 && palette[d[i + 13]]?.length) {
        if (!this.land) {
          const crop = tile(sw, sh),
            ctx = crop.getContext('2d')!;
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
          this.land = ctx.getImageData(0, 0, sw, sh);
        }
        const res = a < 22 ? 20 : a < 44 ? 40 : a < 85 ? 72 : a < 172 ? 120 : 176;
        let sphere = this.spheres.get(res);
        if (!sphere) this.spheres.set(res, (sphere = new Sphere(res)));
        g.drawImage(sphere.paint(d[i + 3], palette[d[i + 13]], this.land, d[i + 13]), x - a / 2, y - b / 2, a, b);
        continue;
      }
      const flip = d[i + 7] >= 10 ? -1 : 1,
        rot = -d[i + 3],
        s = Math.sin(rot),
        c = Math.cos(rot);
      g.setTransform(c * flip, s * flip, -s, c, x, y);
      const split = kind === 4 || kind === 5,
        off = split && (kind === 5) === (flip === 1) ? 0.5 : 0,
        part = split ? 0.5 : 1;
      if (glow) g.globalCompositeOperation = 'lighter';
      if (sw * sh <= 4096 && kind !== 6 && (d[i + 8] !== 1 || d[i + 9] !== 1 || d[i + 10] !== 1 || d[i + 12] !== 0)) {
        g.drawImage(
          this.tint(img, box, d, i),
          off * sw * 2,
          0,
          part * sw * 2,
          sh * 2,
          (off - 0.5) * a,
          -b / 2,
          a * part,
          b,
        );
      } else if (a > sw || b > sh) {
        const tile = d[i + 6];
        let crop = this.enlarged.get(tile);
        if (!crop) {
          crop = pixels(img, box);
          this.enlarged.set(tile, crop);
        }
        g.drawImage(crop, off * sw * 2, 0, part * sw * 2, sh * 2, (off - 0.5) * a, -b / 2, a * part, b);
      } else g.drawImage(img, sx + off * sw, sy, part * sw, sh, (off - 0.5) * a, -b / 2, a * part, b);
      if (glow) g.globalCompositeOperation = 'source-over';
      g.resetTransform();
    }
    g.globalAlpha = 1;
  }
}
