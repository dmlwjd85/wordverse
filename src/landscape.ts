import { picture } from './picture';
import { moving } from './motion';
import { paintLandscape } from './panorama';
import { places, artFile, type Place } from './places';
import { make } from './ui';
import './landscape.css';

let current:
  { layer: HTMLElement; observer?: ResizeObserver; place: Place; slot?: HTMLElement } | undefined;
export function landscape(host: HTMLElement, place?: Place & { artwork?: string }, slot?: HTMLElement) {
  if (current?.place === place && current?.slot === slot) return;
  const old = current;
  old?.observer?.disconnect();
  current = undefined;
  if (!place) {
    old?.layer.remove();
    host.querySelectorAll('.diorama').forEach((n) => n.remove());
    delete host.dataset.place;
    delete host.dataset.scenery;
    return;
  }
  // Keep only the previous landscape behind the incoming view on quick taps.
  host.querySelectorAll('.diorama[aria-hidden]').forEach((n) => n.remove());
  if (old) {
    const prev = old.layer;
    if (moving() && prev.isConnected) {
      prev.setAttribute('aria-hidden', 'true');
      window.setTimeout(() => prev.remove(), 560);
    } else prev.remove();
  }
  host.dataset.place = slot ? 'study' : 'map';
  const layer = document.createElement('div');
  layer.className = 'diorama';
  layer.setAttribute('role', 'img');
  layer.setAttribute('aria-label', place.description);
  const frame = place.artwork ?? place.frame;
  const illustrated = frame !== undefined;
  if (illustrated && slot) slot.append(layer);
  else host.insertBefore(layer, host.querySelector('.space'));
  if (illustrated) host.dataset.scenery = place.habitat;
  else delete host.dataset.scenery;
  const { habitat } = place;
  const water = habitat === 'sea' || habitat === 'lake' || habitat === 'moon';
  const dive = habitat === 'reef',
    high = habitat === 'air' || habitat === 'ridge';
  layer.dataset.enter =
    dive || habitat === 'tunnel'
      ? 'down'
      : high || old?.place.habitat === 'reef'
        ? 'up'
        : water
          ? 'across'
          : 'near';
  layer.dataset.habitat = habitat;
  if (old && moving()) old.layer.dataset.exit = layer.dataset.enter;
  function particles() {
    if (place === places.rain || [42, 43, 44, 45].includes(place?.frame ?? -1)) return 'rain';
    if (place === places.winter || place?.frame === 46) return 'snow';
    if (dive) return 'bubble';
    if (habitat === 'prize') return 'confetti';
    if (high) return 'wisp-cloud';
    if (habitat === 'wood') return 'leaf';
    return 'glitter';
  }
  const effect = particles();
  const count = illustrated
    ? effect === 'glitter'
      ? 0
      : effect === 'wisp-cloud'
        ? 2
        : 6
    : effect === 'wisp-cloud'
      ? 7
      : 20;
  for (let i = 0; i < count; i++) {
    const dot = make(layer, 'i', 'airborne ' + effect);
    dot.style.left = ((i * 43.83) % 100) + '%';
    dot.style.top = (effect === 'glitter' && water ? 49 + ((i * 13.85) % 50) : (i * 13.85) % 98) + '%';
    dot.style.setProperty('--f', String(0.31 + ((i * 0.87) % 1)));
    dot.style.setProperty('--delay', -i * 0.63 + 's');
    if (effect === 'confetti') dot.style.background = ['#fda4ea', '#ffdb61', '#55eeec', '#ffdcd2'][i % 4];
  }
  // The panel fits its own slot, so scrolling or opening a hint cannot
  // move it behind the question. Only the free-map drawings need a canvas.
  if (frame !== undefined) {
    picture(layer, frame);
    current = { layer, place, slot };
    return;
  }
  const painting = make(layer, 'canvas', 'panorama') as HTMLCanvasElement;
  const centre = make(layer, 'div', 'landmark');
  function prop(name: string, a: number, b: number, size: number, motion = 'rest') {
    const container = make(centre, 'div', 'feature ' + motion);
    container.style.cssText = 'left:' + a + 'px;top:' + b + 'px;width:' + size + 'px;height:' + size + 'px';
    const img = make(container, 'img') as HTMLImageElement;
    img.alt = '';
    img.src = import.meta.env.BASE_URL + artFile(name);
    return container;
  }
  if (dive) {
    prop('jellyfish', -176, -37, 64, 'float');
    prop('coral', -150, 89, 105, 'rest');
    prop('coral', 165, 69, 140, 'rest').style.scale = '-1 1';
  }
  for (const feature of place.features) prop(...feature);
  if (water && place.features.some((f) => f[4] === 'sail')) {
    for (let j = 0; j < 10; j++) {
      const wave = make(centre, 'i', 'wake');
      wave.style.cssText =
        'left:' +
        (-122 + Math.random() * 190) +
        'px;top:' +
        (73 + Math.random() * 22) +
        'px;animation-delay:-' +
        Math.random() * 2 +
        's';
    }
  }
  const destination = place;
  const observer = new ResizeObserver(layout);
  let lastLayout = '';
  function layout() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const phone = w <= 590;
    const box = slot?.getBoundingClientRect();
    const x = box ? w * 0.5 : phone ? w * 0.5 : w * 0.175;
    const y = box
      ? box.top - host.getBoundingClientRect().top + box.height * 0.5
      : phone
        ? h * 0.292
        : h * 0.46;
    const scale = box
      ? Math.min(w / 317, Math.max(0.61, box.height / 230), 1.96)
      : phone
        ? Math.min(w / 640, h / 1350)
        : Math.min(w / 810, h / 860, 1.5);
    const bounds = [w, h, x, y, scale, devicePixelRatio].join();
    if (bounds === lastLayout) return;
    lastLayout = bounds;
    centre.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
    paintLandscape(painting, destination, x, y, scale);
  }
  observer.observe(host);
  if (slot) observer.observe(slot);
  layout();
  current = { layer, observer, place, slot };
}
