import { make } from './ui';

// The browser loads and decodes just the current panel, including in the word trail.
export function sceneFile(frame: number) {
  return 'scenes/' + String(frame).padStart(3, '0') + (frame>=180 ? '.svg' : '.webp');
}

export function picture(layer: HTMLElement, frame: number | string) {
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
    if (typeof frame === 'string') {
      make(layer, 'p', 'picture-description', layer.getAttribute('aria-label') ?? '');
    }
  };
  image.src = import.meta.env.BASE_URL + (typeof frame === 'string' ? frame : sceneFile(frame));
}
