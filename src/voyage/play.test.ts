import { it, expect } from 'vitest';
import { floating, capacity, type Slot } from './boatPhysics';
import { episodes, storyWord, storyHanja, choices } from './episodes';
import { meaningsFor, wordRanks } from '../lexicon';
import { pacing, familiarFirst } from './pace';
import { railQuestion } from './games';
import { won } from './challenge';

it('같은 질량에서 위치는 기울기에만, 돛은 바람이 불 때 속도에만 영향을 준다', () => {
  const boat = (loads: Slot[], wind = 0, sail = false) => floating({ loads, wind, sail });
  expect(boat([0]).draft).toBeGreaterThan(boat([]).draft);
  expect(boat([-1]).slope).toBeLessThan(0);
  expect(boat([-1, 1]).slope).toBe(0);
  expect(boat([1, 1]).draft).toBe(boat([-1, 1]).draft);
  expect(boat([1], 0, true).speed).toBe(0);
  expect(boat([1], 1, true).speed).toBeGreaterThan(boat([1], 1).speed);
  expect(boat([1], 2, true).speed).toBeGreaterThan(boat([1], 1, true).speed);
  expect(boat(Array(capacity).fill(1)).slope).toBeCloseTo(-boat(Array(capacity).fill(-1)).slope);
});
it('문장과 십색의 한자, 두 글자의 정답이 일치하고 보기에 같은 한자가 겹치지 않는다', () => {
  expect(episodes).toHaveLength(3);
  for (const { scenes } of episodes) {
    expect(scenes).toHaveLength(3);
    expect(storyWord(scenes[0])).toBe(storyWord(scenes[2]));
    expect(storyHanja(scenes[0])).not.toBe(storyHanja(scenes[2]));
    for (const s of scenes) {
      const term = storyWord(s),
        roots = storyHanja(s);
      expect(s.line.split(term)).toHaveLength(2);
      expect(wordRanks(term, roots).every((x) => x >= 0)).toBe(true);
      s.parts.forEach((p, k) => {
        const senses = meaningsFor(term[k]),
          match = senses.find((m) => m.root === roots[k]);
        expect(match?.gloss, s.key + term[k]).toBe(p[0]);
        for (const d of p.slice(1)) expect(senses.some((m) => m.gloss === d && m.root !== roots[k])).toBe(true);
        for (const hard of [false, true]) {
          const set = choices(p, hard);
          expect(set).toContain(p[0]);
          expect(new Set(set).size).toBe(set.length);
        }
      });
    }
  }
});
it('쉬움은 기다리고, 보통과 어려움은 충분한 시간과 달성 가능한 도전 목표를 준다', () => {
  expect(pacing(1).gate).toBe(Infinity);
  expect(pacing(1).clock).toBe(Infinity);
  expect(pacing(1).hearts).toBe(Infinity);
  for (const n of [1, 2, 3] as const) {
    const pace = pacing(n);
    expect(won('echo', n, { score: pace.pattern })).toBe(true);
    expect(!!pace.gate && pace.gate >= 7).toBe(true);
  }
  expect(pacing(2).clock).toBeGreaterThan(pacing(3).clock);
  expect(pacing(2).gate).toBeGreaterThan(pacing(3).gate);
  expect(
    familiarFirst(
      { word: '우산', meaning: '비를 막아', ranks: [] },
      { word: '반도체', meaning: '전기가 통하는 정도를 조절하는 물질', ranks: [] },
    ),
  ).toBeLessThan(0);
});
it('한 빈칸의 답이 여럿이면 다른 자리에서 출제하고 보기가 없으면 열지 않는다', () => {
  const q = { word: '수상', meaning: '물 위', ranks: [] };
  const all = new Set(['수상', '수중', '수영', '수온']);
  expect(railQuestion(q, all, ['수', '상', '중', '온', '영'])?.at).toBe(0);
  expect(railQuestion(q, all, ['수', '상'])).toBeUndefined();
});
