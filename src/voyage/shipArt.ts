import { sheetFile } from './atlas';

const pictures = new Map<number, Promise<HTMLImageElement>>();
export const picture = (layer: number) => {
  let job = pictures.get(layer);
  if (!job) {
    const image = new Image();
    image.src = sheetFile(layer);
    job = image.decode().then(() => image);
    job.catch(() => pictures.delete(layer));
    pictures.set(layer, job);
  }
  return job;
};
/** 콩별이의 노란 몸은 두고 배만 다른 빛깔로 칠한다. 화면을 그리는 붓(screen.ts)과 같은 셈이다. */
export function repaint(d: Uint8ClampedArray, hue: number) {
  if (!hue) return;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), c = hi - lo;
    if (c < 0.09) continue;
    let h = (hi === r ? ((g - b) / c + 6) % 6 : hi === g ? (b - r) / c + 2 : (r - g) / c + 4) / 6;
    if (h > 0.095 && h < 0.185 && c / hi > 0.35 && hi > 0.62) continue;
    h = (h + hue + 1) % 1;
    for (const [k, n] of [[0, 5], [1, 3], [2, 1]]) {
      const q = (n + h * 6) % 6;
      d[i + k] = Math.round((hi - c * Math.max(0, Math.min(1, Math.min(q, 4 - q)))) * 255);
    }
  }
}
