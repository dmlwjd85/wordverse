import { moving } from '../motion';

// Blend from a single still at a viewpoint change. Only the current view
// animates, and the controls above it remain interactive throughout.
export function fadeView(canvas: HTMLCanvasElement, reduced = false) {
  const last = canvas.nextElementSibling;
  if (last?.hasAttribute('data-previous-view')) last.remove();
  if (reduced || !moving() || !canvas.clientWidth || !canvas.animate) return;
  const still = document.createElement('canvas');
  still.width = canvas.width;
  still.height = canvas.height;
  const ctx = still.getContext('2d');
  if (!ctx) return;
  ctx.drawImage(canvas, 0, 0);
  still.setAttribute('aria-hidden', 'true');
  still.dataset.previousView = '';
  Object.assign(still.style, {
    pointerEvents: 'none',
    position: 'absolute',
    inset: '0',
    width: '100%',
    height: '100%',
    imageRendering: 'pixelated',
  });
  canvas.after(still);
  const transition = still.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease-in-out' });
  transition.onfinish = transition.oncancel = () => still.remove();
}
