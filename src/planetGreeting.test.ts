import { expect, it } from 'vitest';
import { greeting } from './planetGreeting';
import { planets, type PlanetBook } from './planetStory';
import { lessonText } from './lesson';

const now = Date.parse('2026-12-21T00:01:00+09:00');
const at = now - 120000;
const steps = planets.map(() => 6);
it('uses the most recent real edit across districts and Korea midnight, including a changed homonym', () => {
  const book: PlanetBook = { steps, planetV1: {
    0: { pick: 1, at: at - 30 }, 4: { pick: 0, at }, 36: { pick: 1, at: at - 10 },
  } };
  expect(greeting(book, now)).toMatchObject({ speaker: '꼬마 문어', when: '어제', index: 4 });
  expect(greeting(book, now)?.message).toContain('[수상/물] 무대');
  book.planetV1![4] = { pick: 1, at: now };
  expect(greeting(book, now)?.message).toContain('[수상/받다]');
  expect(greeting(book, now)?.message).not.toContain('무대');
  expect(greeting(book, now + 120 * 86400000)?.when).toBe('지난번');
});
it('does not invent a buddy, a choice, a future edit or an unearned day', () => {
  expect(greeting({ steps })).toBeUndefined();
  expect(greeting({ steps: [6], planetV1: {0:{pick:4,at},1:{pick:1,at}} }, now)).toBeUndefined();
  expect(greeting({ steps, planetV1: { 0: {pick:2, at:now+1} } }, now)).toBeUndefined();
  expect(greeting({ steps, planetV1: {36:{pick:1,at}} }, now)?.speaker).toBe('호수 친구');
});
it('keeps the chosen word and exact meaning across all 365 scenes', () => {
  for (const [i, scene] of planets.entries()) {
    for (const [pick, [ref]] of scene.choices.entries()) {
      const note = greeting({ steps, planetV1: { [i]: { pick, at } } }, now)!;
      expect(note.message, 'day ' + (i+1)).toContain(ref);
      expect(lessonText(note.message).text).not.toContain('[');
    }
  }
});
