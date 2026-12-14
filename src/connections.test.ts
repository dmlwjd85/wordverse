import { describe, it, expect } from 'vitest';
import { words, extras, type Word } from './words';
import { colors, parts, senses } from './lexicon';
import { connections, keyOf, rowFor, specialKeys } from './connections';
import { days, loadDay } from './expedition';
const week = await Promise.all(days.map((_, i) => loadDay(i)));

describe('꼬리 낱말', () => {
  it('모든 뜻에 색과 다음 낱말이 있다', () => {
    expect(new Set(words.map(keyOf)).size).toBe(words.length);
    expect(senses.filter((s) => !colors[s.rank]).map((s) => s.id)).toEqual([]);
    expect(words.filter((w) => !connections(w).length).map(keyOf)).toEqual([]);
    expect(words.filter((w) => connections(w).includes(w))).toEqual([]);
  });
  it('상황에 따라 같은 소리의 다른 뜻을 만나고 낙엽에서 낙석, 운석으로 건너간다', () => {
    const water = rowFor('수상', '물')!;
    expect(
      connections(water)
        .slice(0, 2)
        .map((w) => w[0]),
    ).toEqual(['수상', '상공']);
    expect(parts(connections(water)[0])[0]).not.toBe(parts(water)[0]);
    const leaves = words.find((w) => w[0] === '낙엽')!;
    const rock = connections(leaves)[0];
    expect(rock[0]).toBe('낙석');
    expect(connections(rock)[0][0]).toBe('운석');
  });
  it('탐험에서 출발해 모든 숨은 낱말까지 갈 수 있다', () => {
    const seen = new Set<Word>();
    for (const d of week)
      for (const m of d.missions) {
        const w = rowFor(m.word, m.stars[0].gloss);
        if (w) seen.add(w);
      }
    for (const w of seen) for (const next of connections(w)) seen.add(next);
    expect(specialKeys.size).toBe(extras.size);
    expect([...specialKeys].filter((k) => ![...seen].map(keyOf).includes(k))).toEqual([]);
  });
});
