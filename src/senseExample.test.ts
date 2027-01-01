import { expect, it } from 'vitest';
import { dictionaryEntries } from './malbitFeed';
import { containsSense, senseExample } from './senseExample';
import { wordRanks } from './lexicon';

it('every published sound and root has an example containing that exact coloured syllable', () => {
  const missing = dictionaryEntries().filter(([key, entry]) => {
    const sound = key[0], root = key.slice(1), eg = senseExample(sound, root);
    if (!eg || eg.word.length < 2 || !containsSense(eg.word, eg.roots, sound, root)) return true;
    const ranks = wordRanks(eg.word, eg.roots);
    return ![...eg.word].some((c, i) => c === sound && ranks[i] === entry.grade - 1);
  });
  expect(missing.map(([k]) => k)).toEqual([]);
});

it('keeps the two readings of 수상 separate and ignores shared colour ranks', () => {
  expect(containsSense('수상','水上','수','受')).toBe(false);
  expect(containsSense('수상','受賞','수','受')).toBe(true);
  expect(containsSense('수상','水上','상','水')).toBe(false);
  expect(senseExample('수','手')).toMatchObject({word:'악수', roots:'握手'});
});
