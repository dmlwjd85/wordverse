import { it, expect } from 'vitest';
import { parts, meet, rideAt, rideTime, phaseFor, fairSteps, techWords, wheelReady, wheelPair } from './power';
import { canMake, readWorkshop, plans, labKeys } from './plans';
import { earnedFrom, readLog } from '../expedition';
import { wordRanks } from '../lexicon';
const car = plans.find((p) => p.id === 'ev')!;
const learned = earnedFrom({ ...readLog(null), steps: Array(14).fill(6) }).learned;
it('전기와 자동차는 각각 모으며 일상 실험 별은 같은 부품에 재사용한다', () => {
  expect(car.needs).toContain('전기/전기');
  expect(car.needs).toContain('자동차/스스로');
  expect(canMake(car, learned, labKeys, 14)).toBe(true);
  for (const k of car.needs) {
    expect(
      canMake(
        car,
        new Set([...learned].filter((x) => x !== k)),
        labKeys.filter((x) => x !== k),
        14,
      ),
    ).toBe(false);
  }
  for (const id of ['fan', 'park', 'ev']) expect(plans.find((p) => p.id === id)!.needs).toContain('전동기/전기');
  expect(readWorkshop(['전동기/전기', '전동기/전기', '가짜/부품'])).toEqual(['전동기/전기']);
});
it('모형을 열어 본 것만으로 실제 설비를 가동할 수 없다', () => {
  expect(wheelPair('dam', 'park')).toBe(true);
  expect(wheelPair('park', 'dam')).toBe(true);
  expect(wheelPair('park', 'park')).toBe(false);
  expect(wheelReady(['found:dam', 'card:park'])).toBe(false);
  expect(wheelReady(['card:dam', 'found:park'])).toBe(false);
  expect(wheelReady(readWorkshop(['card:dam', 'card:park']))).toBe(true);
});
it('행성에서 발음과 뜻을 함께 확인한다', () => {
  const got = new Set(['전기/전기', '수력/물', '진동/떨다']);
  expect(meet('전', '電', got)?.[1]).toBe('ev');
  expect(meet('전', '傳', got)).toBeUndefined();
  expect(meet('수', '數', got)).toBeUndefined();
  expect(meet('수', '水', got)?.[1]).toBe('dam');
  expect(meet('동', '動', got)?.[1]).toBe('harp');
  expect(meet('동', '東', got)).toBeUndefined();
});
it('수문부터 점등과 모터를 거쳐 탑승한다. 정상에서는 멈추고 승차장에 복귀한다', () => {
  expect(fairSteps.map((s) => s[1])).toEqual(['수문', '수차', '발전기', '송전', '점등', '전동기', '탑승']);
  fairSteps.forEach(([at], i) => expect(phaseFor(at)).toBe(i));
  expect(rideAt(0).altitude).toBe(0);
  for (const t of [12, 13, 15]) expect(rideAt(t).altitude).toBe(1);
  expect(rideAt(rideTime).altitude).toBe(0);
  expect(rideAt(rideTime).arrived).toBe(true);
});
it('실험마다 올바른 한자와 낱말을 사용하며 같은 전, 동은 같은 색이다', () => {
  for (const [key, [hanja]] of Object.entries(parts)) {
    expect(plans.some((p) => p.needs.includes(key))).toBe(true);
    expect(hanja.length).toBe(key.split('/')[0].length);
  }
  const rank = (s: string) => wordRanks(s, techWords[s]);
  expect(rank('전기')[0]).toBeGreaterThanOrEqual(0);
  expect(rank('전동기')[0]).toBe(rank('전기')[0]);
  expect(rank('진동')[1]).toBeGreaterThanOrEqual(0);
  expect(rank('전동기')[1]).toBe(rank('진동')[1]);
});
