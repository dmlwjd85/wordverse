import { describe, it, expect } from 'vitest';
import { words, extras, type Word } from './words';
import { colors, parts, senses } from './lexicon';
import { lessonText } from './lesson';
import { branchPages, bridge, connections, keyOf, rowFor, specialKeys } from './connections';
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

it('모든 낱말에서 마지막 묶음까지 중복과 누락 없이 이동하고 이전 낱말은 한 번만 노출한다', () => {
  let edges = 0;
  for (const row of words) {
    const all = connections(row);
    const pages = branchPages(row);
    expect(pages.flat()).toEqual(all);
    expect(pages.every((page) => page.length > 0 && page.length <= 3)).toBe(true);
    expect(new Set(all).size).toBe(all.length);
    for (const prev of all) {
      edges++;
      expect(lessonText(bridge(prev, row)).text).toBeTruthy();
      expect(branchPages(row, prev).flat()).toEqual(all.filter((w) => w !== prev));
    }
  }
  expect(edges).toBeGreaterThan(5000);
});
it('365일의 각 문항에서 배운 낱말만 보이고 연결이 없어도 이전 낱말로 돌아갈 수 있다', () => {
  const learned = new Set<Word>();
  for (const day of week)
    for (const m of day.missions) {
      const row = rowFor(m.word, m.stars[0].gloss);
      if (!row) continue;
      learned.add(row);
      const visible = connections(row).filter((w) => learned.has(w));
      expect(branchPages(row, undefined, learned).flat()).toEqual(visible);
      if (visible.length === 1) expect(branchPages(row, visible[0], learned)).toEqual([]);
    }
});
