import { make } from './ui';

// The browser loads and decodes just the current panel, including in the word trail.
export function sceneFile(frame: number) {
  return 'scenes/' + String(frame).padStart(3, '0') + (frame>=180 ? '.svg' : '.webp');
}

export function picture(layer: HTMLElement, frame: number) {
  layer.dataset.frame = String(frame);
  const image = make(layer, 'img', 'page-field') as HTMLImageElement;
  image.alt = ''; // The surrounding illustration has the accessible description.
  image.width = 500;
  image.height = 244;
  image.decoding = 'async';
  image.onload = () => image.classList.add('visible');
  image.onerror = () => {
    image.remove();
    layer.dataset.missing = 'true';
  };
  image.src = import.meta.env.BASE_URL + sceneFile(frame);
}
