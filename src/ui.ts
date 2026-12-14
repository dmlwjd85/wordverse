import { colors } from './lexicon';
export function make(parent: HTMLElement, tag: string, cls = '', text = '') {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = text;
  parent.append(el);
  return el;
}
export function btn(parent: HTMLElement, cls: string, title: string, fn: () => void, text = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls + ' cursor-interaction';
  b.setAttribute('aria-label', title);
  b.textContent = text;
  b.onclick = fn;
  parent.append(b);
  return b;
}
export function icon(el: HTMLElement, name: string) {
  const i = make(el, 'i');
  i.dataset.lucide = name;
  i.setAttribute('aria-hidden', 'true');
}
export function tint(el: HTMLElement, rank: number) {
  el.style.color = colors[rank];
  if (rank === 8) el.classList.add('graphite');
  if (rank === 9) el.classList.add('eclipse');
}
export function colorWord(el: HTMLElement, text: string, ranks: number[]) {
  text.split('').forEach((ch, i) => {
    const g = make(el, 'span', '', ch);
    if (ranks[i] != null && ranks[i] >= 0) tint(g, ranks[i]);
  });
}
