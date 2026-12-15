import { activityNow, studyFrame } from './activity';
import { moving } from './motion';
import { art } from './sky';

// Fly past a field of stars. Switch scenes only once the destination fills the view.
export function fly(host: HTMLElement, destination: number, arrive: () => void, origin?: HTMLElement) {
  if (host.querySelector('.flight')) return;
  if (!moving()) return arrive();
  const canvas = document.createElement('canvas');
  canvas.className = 'flight';
  canvas.setAttribute('aria-hidden', 'true');
  const bounds = host.getBoundingClientRect(),
    from = origin?.getBoundingClientRect();
  const w = bounds.width,
    h = bounds.height,
    r = Math.hypot(w, h);
  const pixel = Math.min(devicePixelRatio || 1, 1.35, Math.sqrt(1500000 / (w * h)));
  canvas.width = w * pixel;
  canvas.height = h * pixel;
  const context = canvas.getContext('2d');
  if (!context) return arrive();
  const c = context;
  host.append(canvas);
  const image = new Image();
  image.src = art[destination];
  const stars = Array.from({ length: 210 }, (_, i) => {
    const a = i * 2.4,
      radius = (0.02 + Math.random() * 0.68) * r;
    return {
      x: Math.cos(a) * radius,
      y: Math.sin(a) * radius,
      z: Math.random() * 3 + 0.25,
      size: Math.random() * 1.6 + 0.3,
      tint: ['#f7fbff', '#a0eeff', '#ffda96', '#bbb3ff'][i % 4],
    };
  });
  c.scale(pixel, pixel);
  const fog = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.62);
  fog.addColorStop(0, '#abeaff');
  fog.addColorStop(0.16, '#4957bf');
  fog.addColorStop(0.53, '#1c1c56');
  fog.addColorStop(1, '#050720');
  const start = activityNow();
  let arrived = false;
  function change() {
    if (!arrived) {
      arrived = true;
      arrive();
    }
  }
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  function frame(now: number) {
    if (!canvas.isConnected) return;
    const t = clamp((now - start) / 940);
    if (!moving() || t >= 1) {
      canvas.remove();
      change();
      return;
    }
    const shift = (1 - clamp(t * 1.85)) ** 2;
    const x = w / 2 + shift * (from ? from.left + from.width / 2 - bounds.left - w / 2 : 0);
    const y = h / 2 + shift * (from ? from.top + from.height / 2 - bounds.top - h / 2 : -h * 0.12);
    c.save();
    c.clearRect(0, 0, w, h);
    c.translate(x, y);
    c.globalAlpha = clamp(t * 3.2);
    c.fillStyle = fog;
    c.fillRect(-w, -h, 2 * w, 2 * h);
    c.rotate(t * t * 0.28);
    c.globalAlpha = clamp(t * 8);
    for (const star of stars) {
      const z = ((star.z + 6 - 3.8 * t * t) % 3) + 0.01;
      const tail = z + 0.008 + t * t * 0.58;
      c.beginPath();
      c.moveTo(star.x / tail, star.y / tail);
      c.lineTo(star.x / z, star.y / z);
      c.strokeStyle = star.tint;
      c.lineWidth = star.size / Math.max(0.64, z);
      c.stroke();
    }
    if (image.naturalWidth) {
      const size = r * (0.015 + 0.078 * t + Math.pow(t / 0.8, 7) * 1.2);
      c.drawImage(image, -size / 2, -size / 2, size, size);
    }
    c.restore();
    if (t > 0.7) change();
    canvas.style.opacity = String(clamp((1 - t) * 4.5));
    studyFrame(frame);
  }
  studyFrame(frame);
}
