import examples from './senseExamples.json';
import { malbitKey } from './malbitKeys';

// Snapshot of example words, indexed independently of the editable gloss and
// colour. Only colour the known syllable if the whole spelling is unverified.
const bank: Record<string, string[]> = examples;
export function senseExample(sound: string, root: string) {
  const entry = bank[malbitKey(sound, root)];
  if (!entry) return;
  const [word, spelling] = entry;
  const roots = spelling ?? Array.from(word.replaceAll(' ', ''), c => c === sound ? root : '·').join('');
  return { word, roots, meaning: '‘' + sound + '’이 쓰인 예시 낱말' };
}

export function containsSense(word: string, roots: string, sound: string, root: string) {
  const key = malbitKey(sound, root);
  const signs = Array.from(roots.replaceAll(' ', ''));
  return Array.from(word.replaceAll(' ', '')).some((c, i) =>
    c === sound && !!signs[i] && malbitKey(c, signs[i]) === key);
}
