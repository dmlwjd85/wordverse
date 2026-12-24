import { expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { days, loadDay, readLog, targetsAt } from './expedition';
import { earlierWord, secret } from './curiosity';
import { insights } from './insights';
import { lessonText, readAloud } from './lesson';
import { skyWord } from './constellation';
import pictures from './pictureDays.json';
import cards from './curiosity.json';

it('365일 모든 문제의 뜻, 그림, 열기, 같은 날 다른 질문을 확인한다', async () => {
  const log = readLog(null);
  const seen = new Set();
  const echoes = [];
  const exist = (name) => expect(existsSync('public/places/' + name + '.svg'), name).toBe(true);
  Object.values(pictures).flat().forEach(exist);
  for (const [i, day] of days.entries()) {
    const loaded = await loadDay(i);
    const prompts = new Set();
    for (const [slot, m] of loaded.missions.entries()) {
      seen.add(m.target);
      const { left, right, motion, prompt, reveal } = secret(loaded, slot);
      exist(left);
      exist(right);
      expect(motion).toMatch(/^[bdfghjkopstuvwz]$/);
      expect(prompt.length).toBeGreaterThan(6);
      expect(prompts.has(prompt)).toBe(false);
      prompts.add(prompt);
      expect(lessonText(reveal).text).not.toMatch(/\[|\]|@/);
    }
    const cue = earlierWord(loaded, log);
    if (cue) {
      expect(log.steps[cue.i]).toBe(6);
      expect(i - cue.i).toBeGreaterThanOrEqual(2);
      expect(targetsAt(i, log)).toContain(cue.pair);
      expect(targetsAt(cue.i, log)).toContain(cue.target);
      const at = cue.word.indexOf(cue.sense.char);
      expect(skyWord(cue.target).roots[at]).toBe(cue.sense.root);
      expect(lessonText(readAloud(cue.sense)).text).toContain(cue.sense.char);
      echoes.push([i + 1, cue.target, cue.pair, cue.sense.id, cue.clue].join(' '));
    }
    log.steps[i] = day.count;
  }
  expect(echoes.length).toBeGreaterThan(200);
  expect([...seen].sort()).toEqual(Object.keys(cards).sort());
}, 30000);
it('그림 조각은 한 번씩만 모으고 예전 기록과 서로 다른 기기의 첫 답을 보존한다', () => {
  const a = { piecesV1: { 0: 1, 1: 64 }, echoV1: { 2: 1, 3: 1 } },
    b = { piecesV1: { 0: 62 }, echoV1: { 2: 2 } };
  const combined = insights(a, b, a);
  expect(combined).toEqual({ piecesV1: { 0: 63 }, echoV1: { 2: 3, 3: 1 } });
  expect(readLog(JSON.stringify({ steps: [6], ...combined }))).toMatchObject(combined);
  expect(readLog(null).echoV1).toBeUndefined();
});
