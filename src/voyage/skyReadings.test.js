import { readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { audioFor } from '../answerReading';
import { dictionaryEntries } from '../malbitFeed';
import { audioFile } from '../readings';
import { starMap } from '../skyMap';
import { skyMeanings } from './skyMeanings';
import { readingFor, unread } from './voice';

it('사전의 글자까지 펼쳐진 우주에서도 별이 돌아 나오는 모든 뜻과 음에 녹음이 있다', () => {
  const files = new Set(readdirSync('public/voyage/readings').map((f) => f.normalize('NFC')));
  const used = new Set(), missing = new Set();
  for (const char of new Set([...starMap.letters, ...dictionaryEntries().map(([key]) => key[0])]))
    for (const { spoken } of [...skyMeanings(char, true), ...skyMeanings(char, false)]) {
      if (unread.has(spoken) || audioFor(spoken)) continue;
      const file = audioFile(spoken);
      used.add(file);
      if (!files.has(file)) missing.add(spoken);
    }
  // 녹음할 목록이 필요하면 VITE_DUB=1 npx vitest run src/voyage/skyReadings.test.js --disable-console-intercept
  if (import.meta.env.VITE_DUB) console.log('SKY' + JSON.stringify([...missing]));
  expect([...missing]).toEqual([]);
  // 사전에서 빠진 뜻의 녹음은 지운다.
  expect([...files].filter((f) => f.endsWith('.mp3') && !used.has(f))).toEqual([]);
});

it('수업의 뜻은 수업 녹음으로, 사전의 뜻은 따로 둔 녹음으로 읽고, 글로만 두는 뜻은 읽지 않는다', () => {
  expect(readingFor('물 수')).toBe(audioFor('물 수'));
  expect(readingFor('거둘 수')).toContain('voyage/readings/' + encodeURIComponent('거둘-수.mp3'));
  for (const text of unread) expect(readingFor(text)).toBeUndefined();
});
