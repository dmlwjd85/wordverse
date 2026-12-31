import { parts, techWords } from './power';
import { colorWord } from '../ui';
import { wordRanks } from '../lexicon';
import glossary from '../glossary.json';
import { keep } from './keep';
import { depthKey, sealKey, plans, readWorkshop, discovered, type Plan } from './plans';

export const terms: Record<string, string[]> = {
  ...glossary,
  ...Object.fromEntries(Object.entries(parts).map(([k, [h, m]]) => [k, [h, m]])),
  [depthKey]: ['水壓', '물이 일정한 넓이를 누르는 힘'],
  [sealKey]: ['防水', '물이 스며들거나 새지 않도록 막는 일'],
};
export function namePlan(box: HTMLElement, p: Plan) {
  let title = p.title;
  while (title) {
    const key = p.needs.find((k) => title.startsWith(k.split('/')[0]));
    const tech =
      ['dam', 'park', 'ev', 'lily', 'fan'].includes(p.id) && Object.keys(techWords).find((t) => title.startsWith(t));
    if (!key && tech) {
      colorWord(box, tech, wordRanks(tech, techWords[tech]));
      title = title.slice(tech.length);
    } else if (key) {
      word(box, key);
      title = title.slice(key.split('/')[0].length);
    } else {
      box.append(title[0]);
      title = title.slice(1);
    }
  }
}
export function word(box: HTMLElement, key: string) {
  colorWord(box, key.split('/')[0], wordRanks(key.split('/')[0], terms[key][0]));
}
export const serial = (p: Plan) => String(plans.indexOf(p) + 1).padStart(2, '0');
export const saved = () => readWorkshop(keep.json('workshop'));
export function progress() {
  const n = keep.json('subsea');
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 4 ? n : 0;
}

export function rememberDrawing(p: Plan) {
  const old = saved();
  if (discovered(p, old, progress())) return false;
  keep.set('workshop', JSON.stringify(readWorkshop([...old, 'found:' + p.id])), true);
  return true;
}
