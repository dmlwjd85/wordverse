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

// The final cue is spoken as a word, including any syllables without a study star.
export function readingScript(mission: Pick<Mission, 'word' | 'stars'>) {
  return [...readingsFor(mission).map((part) => part.text), mission.word];
}

export function audioFile(text: string) {
  return text.normalize('NFC').replace(/[ ()·]+/gu, '-') + '.mp3';
}
