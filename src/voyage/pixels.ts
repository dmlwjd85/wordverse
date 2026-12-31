// Scale2x for the 2D renderer. Match the quadrant rule in screen.ts.
// Work on complete RGBA words: no averaged colors on outlines or sloped edges.
export function expand(src: Uint32Array, w: number, h: number) {
  const dest = new Uint32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        p = src[i],
        u = y ? src[i - w] : p,
        d = y + 1 < h ? src[i + w] : p;
      const l = x ? src[i - 1] : p,
        r = x + 1 < w ? src[i + 1] : p;
      const j = y * w * 4 + 2 * x;
      const corner = u !== d && l !== r;
      dest[j] = corner && l === u ? l : p;
      dest[j + 1] = corner && r === u ? r : p;
      dest[j + 2 * w] = corner && l === d ? l : p;
      dest[j + 2 * w + 1] = corner && r === d ? r : p;
    }
  return dest;
}

// Only expand cutouts that are actually visible. Unused atlas pages never
// allocate a second full-size bitmap on a phone.
const cache = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>();
export function pixels(img: HTMLImageElement, box = [0, 0, img.naturalWidth, img.naturalHeight]) {
  const [x, y, w, h] = box,
    key = box.join('/');
  let crops = cache.get(img);
  if (!crops) {
    crops = new Map();
    cache.set(img, crops);
  }
  const old = crops.get(key);
  if (old) return old;
  const tile = document.createElement('canvas');
  tile.width = w * 2;
  tile.height = h * 2;
  const ctx = tile.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, x, y, w, h, 0, 0, w, h);
  const input = ctx.getImageData(0, 0, w, h).data;
  const data = ctx.createImageData(w * 2, h * 2);
  new Uint32Array(data.data.buffer).set(expand(new Uint32Array(input.buffer), w, h));
  ctx.putImageData(data, 0, 0);
  crops.set(key, tile);
  return tile;
}

export function pixelBackground(el: HTMLElement, file: string, prop: string) {
  const img = new Image();
  img.src = import.meta.env.BASE_URL + 'voyage/' + file;
  void img
    .decode()
    .then(() => {
      if (el.isConnected) el.style.setProperty(prop, `url(${pixels(img).toDataURL()})`);
    })
    .catch(() => {
      /* The CSS fallback remains available. */
    });
}
