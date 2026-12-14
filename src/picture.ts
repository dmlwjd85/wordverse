import { make } from './ui';

// A page contains four rows of three story panels. Sample the inside of the
// panel so neither a neighbouring illustration nor its border ever bleeds in.
export const sheetURL = (frame: number) =>
  import.meta.env.BASE_URL + 'pages/' + (Math.floor(frame / 12) + 1) + '.webp';
export function picture(layer: HTMLElement, frame: number) {
  layer.dataset.frame = String(frame);
  const field = make(layer, 'div', 'page-field');
  const cover = make(field, 'canvas', 'page-cover') as HTMLCanvasElement;
  const page = make(field, 'div', 'page-focus');
  const soft = make(page, 'canvas', 'page-soft') as HTMLCanvasElement;
  const subject = make(page, 'canvas', 'page-subject') as HTMLCanvasElement;
  const image = new Image();
  image.onload = () => {
    if (!field.isConnected) return;
    const w = image.naturalWidth / 3,
      h = image.naturalHeight / 4;
    const x = (frame % 3) * w,
      y = (Math.floor(frame / 3) % 4) * h;
    for (const canvas of [cover, soft, subject]) {
      canvas.width = w - 12;
      canvas.height = h - 12;
      canvas.getContext('2d')!.drawImage(image, x + 6, y + 6, w - 12, h - 12, 0, 0, w - 12, h - 12);
    }
    field.classList.add('visible');
  };
  image.onerror = () => {
    field.remove();
    layer.dataset.missing = 'true';
  };
  image.src = sheetURL(frame);
  return (x: number, y: number, width: number) => {
    page.style.left = x + 'px';
    page.style.top = y + 'px';
    page.style.width = width + 'px';
  };
}
