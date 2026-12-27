import './school/stars.css';
import { senseAttrs } from './school/rarity';
import { wordKey } from './lexicon';
import { lessonText } from './lesson';
import { colors, type Hit } from './lexicon';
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
export function tint(el: HTMLElement, rank: number, key?: string) {
  if (el.dataset.bichumStars) {
    delete el.dataset.bichumStars;
    delete el.dataset.bichumOrder;
    el.removeAttribute('aria-description');
  }
  if (rank >= 8) {
    for (const [name, value] of Object.entries(senseAttrs(key, rank + 1))) {
      if (value != null) el.setAttribute(name, String(value));
    }
  }
  el.style.color = colors[rank];
}
export function colorWord(el: HTMLElement, text: string, ranks: number[]) {
  text.split('').forEach((ch, i) => {
    const g = make(el, 'span', '', ch);
    if (ranks[i] != null && ranks[i] >= 0) tint(g, ranks[i], wordKey(ranks, i));
  });
}

export function spell(el: HTMLElement, text: string, hits: Hit[]) {
  let pos = 0;
  el.replaceChildren();
  for (const h of hits) {
    el.append(text.slice(pos, h.at));
    if (h.provisional) {
      const suggestion = make(el, 'span', '');
      suggestion.style.textDecoration = 'underline dotted';
      suggestion.style.textUnderlineOffset = '0.2em';
      suggestion.title = '비춤 사전 추천';
      colorWord(suggestion, h.word, h.tones);
    } else colorWord(el, h.word, h.tones);
    pos = h.at + h.word.length;
  }
  el.append(text.slice(pos));
}

// Repaint only annotations. Never remount a question or reset its answers.
const refreshers = new WeakMap<HTMLElement, () => void>();
export function liveInk(el: HTMLElement, paint: () => void) {
  refreshers.set(el, paint);
  el.classList.add('live-ink');
  paint();
}
export function refreshInk(scope: HTMLElement) {
  scope.querySelectorAll<HTMLElement>('.live-ink').forEach(el => refreshers.get(el)?.());
}

// Keep prose in a single inline container even inside flex buttons with icons.
export function lesson<T extends HTMLElement>(el: T, source: string) {
  liveInk(el, () => {
    const { text, hits } = lessonText(source);
    spell(el, text, hits);
  });
  el.classList.add('wording');
  return el;
}
