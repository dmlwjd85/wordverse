import { expect, it } from 'vitest';
import { teenChapters, teenDays, teenSteps, teenDrill, teenStatus, teenRecord } from './teenSchedule';
import { approved, publishedHun } from './malbitFeed';
import { terms } from './school';
import { days, readLog } from './expedition';
import { journal, combine } from './journal';
import { courseAccess } from './access';
import { adultCalendar, conceptKey } from './generalTerms';
import { adultStatus } from './adultProgress';

const complete = days.map((d) => d.count);
const done = Object.fromEntries(teenDays.map((t) => [t.key, teenSteps]));
it('checks every concept, the classroom origin and all 1460 practice slots', () => {
  expect(teenDays).toHaveLength(365);
  expect(new Set(teenDays.map((d) => d.word)).size).toBe(365);
  expect(teenChapters.map((m) => m.length)).toEqual([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
  for (const [day, t] of teenDays.entries()) {
    expect(
      terms[t.word]?.[1].some(([h]) => h === t.roots),
      t.word,
    ).toBe(true);
    expect(t.roots).toHaveLength(t.word.length);
    expect(t.meaning).not.toContain(t.word);
    for (const [i, ch] of [...t.word].entries())
      if (t.roots[i] !== '·') expect(approved(ch, t.roots[i]), t.word).toBeDefined();
    for (let slot = 0; slot < teenSteps; slot++) {
      const { target, age, other } = teenDrill(day, slot);
      expect(target).toBe(teenDays[day - age]);
      expect(age).toBeGreaterThanOrEqual(0);
      const options = [target, ...other];
      for (const key of ['word', 'meaning'] as const)
        expect(new Set(options.map((o) => o[key])).size).toBe(4);
      if (slot === 1)
        expect(
          new Set(
            options.map((o) => [...o.word].map((ch, i) => publishedHun(ch, o.roots[i]) ?? ch).join(' ')),
          ).size,
        ).toBe(4);
    }
  }
});
it('requires both years in sequence even for existing accounts with adult history', () => {
  const key = conceptKey(adultCalendar[0]);
  const week = readLog(JSON.stringify({ steps: complete, adultV1: { [key]: 63 } }));
  for (const mode of ['master', 'existing', 'sequential'] as const) {
    expect(courseAccess(mode, week).teenUnlocked).toBe(true);
    expect(courseAccess(mode, week).adultUnlocked).toBe(false);
    expect(courseAccess(mode, { ...week, teenV1: done }).adultUnlocked).toBe(true);
    for (const index of [0, 120, 364]) {
      const steps = complete.slice();
      steps[index]--;
      const gate = courseAccess(mode, { ...week, steps, teenV1: done });
      expect(gate.teenUnlocked).toBe(false);
      expect(gate.adultUnlocked).toBe(false);
      const partial = { ...week, teenV1: { ...done, [teenDays[index].key]: 3 } };
      expect(courseAccess(mode, partial).adultUnlocked).toBe(false);
      expect(teenStatus(partial).next).toBe(index);
      expect(adultStatus(partial).completed).toBe(1);
    }
  }
});
it('restores incomplete work and merges per concept without double counting', () => {
  const [a, b] = teenDays;
  expect(teenRecord({ [a.key]: 9, [b.key]: -1, invalid: 4 })).toEqual({});
  const left = journal({
    week: { steps: complete, teenV1: { [a.key]: 4, [b.key]: 1 }, retry: ['teen-1-1'] },
  });
  const right = journal({ week: { steps: complete, teenV1: { [a.key]: 1, [b.key]: 3 } } });
  expect(left.week.retry).toEqual(['teen-1-1']);
  const both = combine(left, right);
  expect(both.week.teenV1).toEqual({ [a.key]: 4, [b.key]: 3 });
  expect(both.week.steps).toEqual(complete);
  expect(teenStatus(both.week).completed).toBe(1);
  expect(teenStatus(journal(JSON.parse(JSON.stringify(both))).week).next).toBe(1);
});

import { writingHits } from './schoolInk';
import { analyze } from './lexicon';
it('colours free writing without adding stars or matching particles', () => {
  const text = '수상 스키 대회에서 수상했어요. 전자기 유도와 분수.';
  const hits = writingHits(text, analyze(text));
  expect(hits.filter((h) => h.word === '수상').map((h) => h.tones[0])).toEqual(
    ['水', '受'].map((h) => approved('수', h)!.grade - 1),
  );
  expect(hits.find((h) => h.word === '전자기 유도')?.tones[3]).toBe(-1);
  expect(hits.find((h) => h.word === '분수')?.provisional).toBe(true);
  expect(hits.find((h) => h.word === '분수')?.tones.every((tone) => tone >= 0)).toBe(true);
  expect(writingHits('증시', [])[0]).toMatchObject({ word: '증시', provisional: true });
});
