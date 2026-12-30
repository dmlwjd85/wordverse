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
let apply = () => {};
function choose(on: boolean) {
  preference = on;
  try {
    localStorage.setItem(key, on ? 'on' : 'off');
  } catch {
    /* session only */
  }
  apply();
}
/** 기기의 '움직임 줄이기'가 켜져 있어도 아이가 직접 고르면 켠다. 고른 것은 다음에도 기억한다. */
export const startMoving = () => choose(true);

export function setupMotion(root: HTMLElement) {
  const toggle = root.querySelector<HTMLButtonElement>('.motion')!;
  apply = () => {
    const on = moving();
    root.classList.toggle('still', !on);
    toggle.setAttribute('aria-label', on ? '움직임 끄기' : '움직임 켜기');
    toggle.title = on ? '움직임 끄기' : '움직임 켜기';
    toggle.replaceChildren();
    icon(toggle, on ? 'pause' : 'play');
    make(toggle, 'span', '', on ? '움직임 끄기' : '움직임 켜기');
    refresh();
    root.dispatchEvent(new Event('motion-change'));
  };
  toggle.onclick = () => choose(!moving());
  system.addEventListener('change', () => apply());
  apply();
}
