import { it, expect } from 'vitest';
import { todayStops, pagesOf } from './journal';
import { newBook, mergeBook, readBook, writeBook } from './book';
import { manifest, nextLoad } from './cargo';
import { train, plans } from './plans';
import { Batch, FIELDS } from './screen';

it('한국 자정에 새 엽서를 시작하고 한 행성의 첫 만남과 뜻을 지킨다', () => {
  const midnight = Date.parse('2026-12-31T15:00:00Z');
  const list = [
    ['중中', midnight + 1],
    ['수水', midnight],
    ['지地', midnight - 1],
    ['수數', midnight + 2],
    ['가짜', midnight],
    [2],
    {},
    null,
  ];
  expect(todayStops(list, midnight + 100)).toEqual([
    ['수水', midnight],
    ['중中', midnight + 1],
  ]);
  expect(todayStops(list, midnight - 1)).toEqual([['지地', midnight - 1]]);
  expect(todayStops(list, midnight + 86400000)).toEqual([]);
});

it('행성 460개를 이어도 앞뒤 엽서의 길이 끊어지지 않는다', () => {
  for (const n of [0, 1, 2, 8, 9, 10, 17, 18, 460]) {
    const list = Array.from({ length: n }, (_, i) => i);
    const pages = pagesOf(list);
    expect(pages.flatMap((page, i) => page.slice(i ? 1 : 0))).toEqual(list);
    pages.forEach((page, i) => {
      if (i) expect(page[0]).toBe(pages[i - 1].at(-1));
      expect(page.length).toBeLessThanOrEqual(9);
    });
  }
});

it('두 기기의 엽서와 화물을 겹치지 않게 합치고 학습·실험 상태는 바꾸지 않는다', () => {
  const t = Math.floor((Date.now() + 9 * 3600000) / 86400000) * 86400000;
  const a = readBook({
    journal: [
      ['중中', t + 30],
      ['수水', t],
    ],
    cargo: ['train.수水'],
  });
  const b = readBook({
    journal: [
      ['수數', t + 10],
      ['상上', t + 15],
    ],
    cargo: ['train.중中', 'train.수水'],
  });
  const merged = mergeBook(a, newBook(), b);
  expect(merged.journal.map((v) => v[0])).toEqual(['수水', '상上', '중中']);
  expect(merged.cargo).toEqual(['train.수水', 'train.중中']);
  expect(merged.workshop).toEqual([]);
  expect(readBook(writeBook(merged, 'a')).journal).toEqual(merged.journal);
  expect(readBook({ tour: { seen: '가나다', round: 0 } }).journal).toEqual([]);
});

it('다른 뜻이나 다른 설계도의 짐으로 대체하지 않고, 현재 행성에 머물러도 담기를 마칠 수 있다', () => {
  const learned = new Set(['수중/물']);
  const ports = new Map([
    ['수', [{ root: '數' }]],
    ['중', [{ root: '中' }]],
  ]);
  const list = manifest(train, ports, ['slide.수水'], learned);
  expect(nextLoad(list)?.pair).toBe('중中');
  expect(list.filter((t) => t.pair === '수水')).toHaveLength(1);
  expect(list[0]).toMatchObject({ index: -1, loaded: false });
  ports.get('수')!.push({ root: '水' });
  const loaded = manifest(train, ports, ['train.중中'], learned);
  expect(nextLoad(loaded, '수')).toMatchObject({ pair: '수水', index: 1 });
  expect(nextLoad(manifest(train, ports, ['train.중中', 'train.수水'], learned))).toBeUndefined();
  const ids = plans.flatMap((p) => manifest(p, ports, [], learned).map((t) => t.id));
  expect(new Set(ids).size).toBe(ids.length);
  expect(readBook({ cargo: ids }).cargo).toHaveLength(ids.length);
});
it('정차 행성은 남기고 글자 앞에 겹친 물체와 시야를 채운 배경만 비운다', () => {
  const batch = new Batch(10);
  batch.reset({ pos: [0, 0, 0], forward: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0], fov: Math.PI / 2 });
  for (const [i, x, w] of [
    [0, 2, 3],
    [1, 2, 1],
    [2, 6, 1],
    [3, 7, 19],
    [4, -6, 2],
  ])
    batch.add(x, 0, 10, 0, w, w, i, 0);
  batch.clearAround(1, 0.2, 0, 0.2);
  expect(batch.count).toBe(3);
  expect([0, 1, 2].map((i) => batch.data[i * FIELDS + 6])).toEqual([0, 2, 4]);
});
