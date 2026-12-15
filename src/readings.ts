import type { Mission } from './expedition';
import { spokenGloss } from './lesson';

// Tree words can have fewer study stars than syllables. 상록수 awards 樹
// first, but the reader follows the syllables on screen from left to right.
export function readingsFor({ word, stars }: Pick<Mission, 'word' | 'stars'>) {
  return stars
    .map((sense, i) => ({
      sense,
      index: stars.length === word.length ? i : word.indexOf(sense.char),
      text: spokenGloss(sense) + ' ' + sense.char,
    }))
    .sort((a, b) => a.index - b.index);
}

export function audioFile(text: string) {
  return text.normalize('NFC').replaceAll(' ', '-') + '.mp3';
}
