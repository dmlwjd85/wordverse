import { frames } from './atlas';
import { pixels } from './pixels';
import { picture, repaint } from './shipArt';

// Independent foreground for manual flight. Only the selected ship's views and
// companion have a composited sprite. Never read back the WebGL scene.
export class Pilot {
  private art = new Map<string, HTMLCanvasElement | null>();
  private outfit = '';
  private anchor: HTMLElement;
  private hull?: HTMLCanvasElement;
  private pet?: HTMLCanvasElement;

  constructor(space: HTMLElement) {
    this.anchor = space;
  }

  get visible() {
    return !!this.hull;
  }

  prepare(back: string, front: string, hue: number, mascot?: string) {
    const key = back + '/' + front + '/' + hue + '/' + (mascot ?? '');
    if (this.outfit === key) return;
    this.outfit = key;
    this.hide();
    this.art = new Map();
    const views = this.art;
    const load = (name: string, tint: number) => {
      const box = frames[name];
      if (!box || views.has(name)) return;
      views.set(name, null);
      void picture(box[4])
        .then((image) => {
          if (views !== this.art) return;
          const tile = pixels(image, box);
          const c = document.createElement('canvas');
          c.className = 'voy-pilot';
          c.setAttribute('aria-hidden', 'true');
          c.width = tile.width;
          c.height = tile.height;
          const ctx = c.getContext('2d', { willReadFrequently: true })!;
          ctx.drawImage(tile, 0, 0);
          if (tint) {
            const data = ctx.getImageData(0, 0, c.width, c.height);
            repaint(data.data, tint);
            ctx.putImageData(data, 0, 0);
          }
          views.set(name, c);
        })
        .catch(() => {
          /* Keep the original depth-tested sprite when unavailable. */
        });
    };
    if (back.startsWith('bug')) {
      for (const suffix of ['1','2']) {
        load(back + suffix, hue);
        load(front + suffix, hue);
      }
    }
    load(back, hue);
    load(front, hue);
    if (back === 'boat') load('boatL', hue);
    if (mascot) load(mascot, 0);
  }

  show(
    name: string,
    pet: string | undefined,
    x: number,
    y: number,
    width: number,
    height: number,
    lean: number,
    flip: boolean,
    squash: number,
    t: number,
  ) {
    const hull = this.art.get(name);
    const friend = pet && this.art.get(pet);
    if (!hull || (pet && !friend)) {
      this.hide();
      return false;
    }
    if (this.hull !== hull) {
      this.hull?.remove();
      this.anchor.before(hull);
      this.hull = hull;
    }
    this.move(
      hull,
      x,
      y,
      ((flip ? -1 : 1) * width * (1 + squash)) / hull.width,
      (height * (1 - squash)) / hull.height,
      -lean,
    );
    if (this.pet !== friend) {
      this.pet?.remove();
      this.pet = friend || undefined;
      if (friend) hull.after(friend);
    }
    if (friend) {
      const scale = (height * 0.4) / Math.max(friend.width, friend.height);
      this.move(
        friend,
        x + width * 0.46,
        y + height * (0.2 - Math.abs(Math.sin(t * 2.6)) * 0.05),
        scale,
        scale,
        -Math.sin(t * 1.7) * 0.08,
      );
    }
    return true;
  }
  private move(tile: HTMLCanvasElement, x: number, y: number, sx: number, sy: number, angle: number) {
    tile.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0) translate(-50%,-50%) rotate(${angle}rad) scale(${sx},${sy})`;
  }

  hide() {
    this.hull?.remove();
    this.pet?.remove();
    this.hull = this.pet = undefined;
  }
}
