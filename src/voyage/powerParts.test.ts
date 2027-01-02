import { it, expect } from 'vitest';
import { terms } from './drawings';
import { manifest, nextLoad } from './cargo';
import { readBook, mergeBook } from './book';
import { labKeys, canMake } from './plans';
import { wheelReady, streetLightAt, cabinLightAt, wheelStart, wheelAngle, litAt } from './power';
import { assemblyCargo, piecesFor, projects, labPieces } from './powerParts';
import { rankFor } from '../lexicon';

const [, dam, park] = projects;
for (const [plan, total, flights] of [
  [dam, 11, 8],
  [park, 18, 11],
] as const) {
  const list = piecesFor(plan);
  const route = (raw: unknown, bag: string[] = []) => {
    const ports = new Map<string, { root: string }[]>();
    for (const p of list) ports.set(p.pair[0], [...(ports.get(p.pair[0]) ?? []), { root: p.pair[1] }]);
    return manifest(plan, ports, assemblyCargo(plan, raw, bag, 0), new Set(plan.needs));
  };
  it(plan.title + '에는 같은 음이라도 뜻이 다르면 별도의 부품을 쓴다', () => {
    expect(list).toHaveLength(total);
    expect(list.map((p) => p.pair).sort()).toEqual(
      route([])
        .map((p) => p.pair)
        .sort(),
    );
    expect(new Set(list.map((p) => p.name)).size).toBe(total);
    for (const { pair, word, pin } of list) {
      expect(plan.needs).toContain(word);
      expect(terms[word][0][word.indexOf(pair[0])]).toBe(pair[1]);
      expect(rankFor(pair[0], pair[1])).toBeGreaterThanOrEqual(0);
      expect(pin[0]).toBeGreaterThan(18);
      expect(pin[0]).toBeLessThan(332);
      expect(pin[1]).toBeGreaterThan(30);
      expect(pin[1]).toBeLessThan(185);
    }
  });
  it(plan.title + ' 실험과 비행을 합쳐도 배송 한 번에 한 자리만 추가되고 기존 기록은 보존된다', () => {
    const ids = ['train.전電', plan.id + '.전傳'];
    const bag = plan.needs.filter((k) => labKeys.includes(k));
    for (let n = 0; n < flights; n++) {
      const slots = route(ids, bag);
      expect(slots.filter((s) => s.loaded)).toHaveLength(total - flights + n);
      const next = nextLoad(slots)!;
      ids.push(next.id, next.id);
    }
    const half = Math.floor(ids.length / 2);
    const merged = mergeBook(readBook({ cargo: ids.slice(0, half) }), readBook(null), readBook({ cargo: ids.slice(half) }));
    expect(nextLoad(route(merged.cargo, bag))).toBeUndefined();
    expect(route(merged.cargo, bag).filter((s) => s.loaded)).toHaveLength(total);
    expect(route(null, ['card:' + plan.id]).filter((s) => s.loaded)).toHaveLength(total);
    expect(assemblyCargo(plan, [], ['found:' + plan.id], 4)).toEqual([]);
    expect(wheelReady(bag)).toBe(false);
    expect(canMake(plan, new Set(plan.needs), bag, plan.kit!.day - 1)).toBe(false);
    expect(canMake(plan, new Set(plan.needs), bag, plan.kit!.day)).toBe(true);
  });
}
it('회전 실험은 전기 전을 지급하지 않으며 전력과 관람차, 풍차에 쓰는 글자를 구별한다', () => {
  expect(labPieces(park, '회전/돌다')).toEqual(['회回', '전轉']);
  expect(labPieces(park, '관람차/보다')).toEqual(['관觀', '람覽']);
  expect(assemblyCargo(park, ['dam.전電', 'park.전電'], ['회전/돌다'], 0)).toEqual([
    'dam.전電',
    'park.전電',
    'park.회回',
    'park.전轉',
  ]);
  expect(labPieces(dam, '발전기/내다')).toEqual(['기機']);
});
it('송전이 끝나고 길과 객실을 차례로 밝힌 다음 관람차를 돌려 객실 한 칸을 승강장에 맞춘다', () => {
  const lamps = [
    ...Array.from({ length: 7 }, (_, i) => streetLightAt(i)),
    ...Array.from({ length: 12 }, (_, i) => cabinLightAt(i)),
  ];
  expect(lamps[0]).toBeGreaterThan(4.49);
  for (let i = 1; i < lamps.length; i++) expect(lamps[i]).toBeGreaterThan(lamps[i - 1]);
  expect(lamps.at(-1)!).toBeLessThan(wheelStart);
  expect(wheelAngle(wheelStart)).toBe(0);
  expect(wheelAngle(9)).toBeGreaterThan(0);
  expect(wheelAngle(litAt) / ((2 * Math.PI) / 12)).toBeCloseTo(3);
  expect(wheelAngle(litAt + 8)).toBe(wheelAngle(litAt));
});
