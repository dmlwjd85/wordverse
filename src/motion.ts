import { refresh } from './icons';
import { icon, make } from './ui';

const key = 'malbit:motion';
const system = matchMedia('(prefers-reduced-motion: reduce)');
let preference: boolean | undefined;
try {
  const value = localStorage.getItem(key);
  if (value === 'on' || value === 'off') preference = value === 'on';
} catch {
  /* Keep a session preference if storage is unavailable. */
}
export const moving = () => preference ?? !system.matches;

export function setupMotion(root: HTMLElement) {
  const toggle = root.querySelector<HTMLButtonElement>('.motion')!;
  function apply() {
    const on = moving();
    root.classList.toggle('still', !on);
    toggle.setAttribute('aria-label', on ? '움직임 끄기' : '움직임 켜기');
    toggle.title = on ? '움직임 끄기' : '움직임 켜기';
    toggle.replaceChildren();
    icon(toggle, on ? 'pause' : 'play');
    make(toggle, 'span', '', on ? '움직임 끄기' : '움직임 켜기');
    refresh();
    root.dispatchEvent(new Event('motion-change'));
  }
  toggle.onclick = () => {
    preference = !moving();
    try {
      localStorage.setItem(key, preference ? 'on' : 'off');
    } catch {
      /* session only */
    }
    apply();
  };
  system.addEventListener('change', apply);
  apply();
}
