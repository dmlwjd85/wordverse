import { refresh } from './icons';
import { btn, icon, make } from './ui';
import './fullscreen.css';

export function setupFullscreen(root: HTMLElement) {
  const button = root.querySelector<HTMLButtonElement>('.fullscreen')!;
  const world = root.querySelector<HTMLElement>('.wvworld')!;
  const app = root.parentElement!;
  const html = document.documentElement;
  const hint = make(world, 'div', 'screen-hint');
  hint.setAttribute('role', 'status');
  const safari = document as Document & {
    webkitFullscreenElement?: Element;
    webkitExitFullscreen?: () => Promise<void>;
  };
  const native = () => document.fullscreenElement || safari.webkitFullscreenElement;
  const tip = make(root.querySelector('header')!, 'div', 'screen-guide');
  const key = 'malbit.fullscreen-guide.v1';
  try {
    tip.hidden = localStorage.getItem(key) === 'seen';
  } catch { /* Storage is optional. */ }
  function dismiss() {
    tip.hidden = true;
    try {
      localStorage.setItem(key, 'seen');
    } catch { /* Session only. */ }
  }
  btn(tip, 'screen-start', '전체화면으로 시작하기', () => button.click(), '전체화면으로 크게 봐요');
  btn(tip, 'screen-dismiss', '전체화면 안내 닫기', dismiss, '×');
  let timer = 0;
  // The display can resize a frame after fullscreenchange. Keep the entire
  // sky, including the input, inside short landscape windows as well.
  function fit() {
    const height = window.innerHeight;
    const scale = Math.min(1, height / (world.classList.contains('opening') ? 635 : 540));
    app.style.zoom = scale < 1 ? String(scale) : '';
    world.style.height = scale < 1 ? Math.floor(height / scale) + 'px' : '';
  }
  function sync() {
    const on = !!native() || html.classList.contains('window-fit');
    const label = on ? '전체화면 닫기' : '전체화면';
    if (on) dismiss();
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', label);
    button.title = label;
    button.replaceChildren();
    icon(button, on ? 'minimize' : 'maximize');
    make(button, 'span', '', on ? '화면 줄이기' : label);
    refresh();
    fit();
  }
  button.onclick = async () => {
    dismiss();
    clearTimeout(timer);
    hint.textContent = '';
    if (html.classList.contains('window-fit')) {
      html.classList.remove('window-fit');
      sync();
      return;
    }
    try {
      if (native()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else await safari.webkitExitFullscreen?.();
      } else if (html.requestFullscreen) await html.requestFullscreen();
      else await (html as HTMLElement & { webkitRequestFullscreen: () => Promise<void> }).webkitRequestFullscreen();
    } catch {
      if (native()) return;
      // Embedded browsers and some phones don't allow native fullscreen.
      html.classList.add('window-fit');
      hint.textContent = '이 브라우저에서는 창 크기에 맞춰 보여 줄게.';
      timer = window.setTimeout(() => (hint.textContent = ''), 3200);
      sync();
    }
  };
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
  window.addEventListener('resize', fit);
  new MutationObserver(fit).observe(world, { attributeFilter: ['class'] });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && html.classList.contains('window-fit')) button.click();
  });
  sync();
}
