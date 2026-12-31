import { activityNow, cancelStudy, studyFrame } from '../activity';
import { playSound } from './sounds';
import { make } from '../ui';

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const colors = ['#5034b7', '#9a65ff', '#ed97ff', '#4968ee', '#47dcff', '#a7fff3', '#fff8d7'];

// The real ship, with the current paint and passenger. Swap the view behind
// the doorway only after the aperture completely covers the cockpit.
export function transfer(root: HTMLElement, ship: HTMLCanvasElement, arrive: () => void, done: () => void) {
  const gate = make(root, 'dialog', 'voy-gate') as HTMLDialogElement;
  gate.setAttribute('aria-label', '차원문을 지나 차고로 이동 중');
  const canvas = make(gate, 'canvas', '') as HTMLCanvasElement;
  gate.showModal();
  const c = canvas.getContext('2d')!;
  const start = activityNow();
  let id = 0,
    opened = false;
  const open = () => {
    if (opened) return;
    opened = true;
    arrive();
  };
  function end(skip = false) {
    cancelStudy(id);
    if (skip) open();
    gate.close();
    gate.remove();
    done();
  }
  gate.oncancel = (e) => {
    e.preventDefault();
    end(true);
  };
  const frame = (now: number) => {
    const t = (now - start) / 1000;
    if (t >= 1.65) return end(true);
    const width = gate.clientWidth,
      height = gate.clientHeight;
    const scale = Math.min(2, 1700 / Math.max(width, height));
    const w = Math.round(width * scale),
      h = Math.round(height * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, w, h);
    const x = w >> 1,
      y = h >> 1;
    const r = Math.min(w, h) * 0.32;
    const unfold = 1 - (1 - clamp(t / 0.45)) ** 3;
    const zoom = clamp((t - 0.83) / 0.38) ** 3;
    const radius = r * unfold + Math.hypot(x, y) * zoom;
    const dot = Math.max(2, Math.round(r / 68));
    function pixel(a: number, b: number, size: number, color: string) {
      c.fillStyle = color;
      c.fillRect(x + Math.round(a / dot) * dot, y + Math.round(b / dot) * dot, size * dot, size * dot);
    }
    // Solid stepped rings, at the same grid pitch as the stars.
    function disk(rad: number, color: string) {
      c.fillStyle = color;
      for (let row = -Math.floor(rad / dot); row <= rad / dot; row++) {
        const half = Math.round(Math.sqrt(Math.max(0, rad ** 2 - (row * dot) ** 2)) / dot);
        c.fillRect(x - half * dot, y + row * dot, (2 * half + 1) * dot, dot);
      }
    }
    c.fillStyle = 'rgba(10,8,45,' + clamp(t * 4) * 0.9 + ')';
    c.fillRect(0, 0, w, h);
    for (const [j, color] of [
      '#312274',
      '#7450d5',
      '#fa9fff',
      '#edfbff',
      '#64f6ff',
      '#5765ee',
      '#171254',
    ].entries())
      disk(radius * (1.18 - j * 0.05), color);
    // Draw outside-in so each receding ring stays visible across wraparound.
    const rings = Array.from({ length: 6 }, (_, i) => ({ i, phase: (i / 6 + t * 0.88) % 1 })).sort(
      (a, b) => b.phase - a.phase,
    );
    for (const { i, phase } of rings) {
      const d = radius * phase ** 1.45 * 0.87;
      disk(d, ['#6354cc', '#c58bff', '#6275ef', '#389bdd', '#7972eb', '#7455cd'][i]);
      disk(Math.max(0, d - dot * (0.55 + phase * 1.45)), '#191246');
    }
    // Paired violet and turquoise ribbons are made of individual square sparks.
    for (let arm = 0; arm < 4; arm++)
      for (let s = 0; s < 64; s++) {
        const u = s / 64,
          a = (arm * Math.PI) / 2 + t * 3.2 - u * 1.75;
        const d = radius * (0.86 - u * 0.62);
        pixel(
          d * Math.cos(a),
          d * Math.sin(a),
          u < 0.16 ? 2 : 1,
          arm % 2 ? (u < 0.2 ? '#e6fbff' : '#6e90ff') : u < 0.2 ? '#ffe1f7' : '#b866ea',
        );
      }
    for (let j = 0; j < 164; j++) {
      const phase = (j * 0.618 + t * 1.1) % 1,
        a = j * 2.36 + phase * 1.5 + t * 2;
      const dist = radius * (j % 4 === 0 ? 1.09 + 0.45 * phase : 0.08 + 0.93 * phase ** 2);
      const xx = Math.sin(a) * dist,
        yy = Math.cos(a) * dist;
      const color = colors[j % 7];
      pixel(xx, yy, phase > 0.76 ? 2 : 1, color);
      if (j % 9 === 0) {
        pixel(xx - dot, yy, 1, color);
        pixel(xx + dot, yy, 1, color);
        pixel(xx, yy - dot, 1, color);
        pixel(xx, yy + dot, 1, color);
        pixel(xx, yy, 1, '#fff');
      }
    }
    const travel = clamp(t / 1.04);
    const k = r * 1.08 * (1 - travel ** 5);
    if (k > 1) {
      const px = -0.69 * r * Math.sin(Math.PI * travel * 2) * (1 - travel);
      const py = 1.8 * r * (1 - travel) ** 2 - 0.22 * r * Math.sin(Math.PI * travel);
      for (let i = 0; i < 28; i++) {
        const u = i / 28;
        pixel(
          px + Math.sin(i * 5 + t * 19) * k * 0.11,
          py + k * (0.18 + u * 0.68),
          i < 13 ? 3 : 2,
          colors[(i + 3) % 7],
        );
      }
      c.drawImage(
        ship,
        Math.round(x + px - k / 2),
        Math.round(y + py - k * 0.39),
        Math.round(k),
        Math.round(k * 0.773),
      );
    }
    if (t > 1.03) disk(Math.hypot(x, y) * 1.1 * clamp((t - 1.03) / 0.18), '#b4fcff');
    if (t >= 1.21) {
      open();
      gate.style.opacity = String(1 - clamp((t - 1.21) / 0.44));
    }
    id = studyFrame(frame);
  };
  playSound('zoom');
  id = studyFrame(frame);
  return () => end();
}
