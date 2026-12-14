import { analyze, byLetter, parts, trees, type Hit, type Sense } from './lexicon';
import { words, type Word } from './words';

// Authored examples name each reading explicitly. In "물 [수/물]에 위 [상/위]",
// only the two sounds are marked. A gloss can be omitted for an unambiguous entry.
export function reading(ref: string) {
  const [word, gloss] = ref.split('/');
  if (trees.includes(word) && !gloss) return analyze(word)[0].tones;
  const matches =
    word.length === 1
      ? byLetter
          .get(word)
          ?.filter((s) => !gloss || s.gloss === gloss)
          .map((s) => [s.rank])
      : words
          .filter((w) => w[0] === word && (!gloss || w[1] === gloss))
          .map((w) => parts(w).map((s) => s.rank));
  if (matches?.length !== 1) throw Error('설명에 쓰인 음과 뜻을 확인해 주세요. ' + ref);
  return matches[0];
}

export const senseRef = (s: Sense) => '[' + s.char + '/' + s.gloss + ']';
export const wordRef = (row: Word) => '[' + row[0] + '/' + row[1] + ']';

export function lessonText(source: string) {
  const hits: Hit[] = [];
  let text = '',
    pos = 0;
  for (const match of source.matchAll(/\[([^\[\]]+)\]/g)) {
    const [token, ref] = match;
    const word = ref.split('/')[0];
    text += source.slice(pos, match.index);
    hits.push({ at: text.length, word, tones: reading(ref) });
    text += word;
    pos = match.index + token.length;
  }
  return { text: text + source.slice(pos), hits };
}
