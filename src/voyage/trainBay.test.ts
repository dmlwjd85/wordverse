import { expect, it } from 'vitest';
import { manifest, nextLoad } from './cargo';
import { terms } from './drawings';
import { depthKey, sealKey, train, trainAccess } from './plans';
import { assemblyStage, parts, trainCargo } from './trainParts';

const ports = new Map(parts.map((p) => [p.pair[0], [{ root: p.pair[1] }]]));
const route = (raw: unknown, lab: string[] = [], stage = 0) => manifest(train, ports, trainCargo(raw, lab, stage), new Set());
const assembled = (...args: Parameters<typeof route>) =>
  route(...args)
    .filter((x) => x.loaded)
    .map((x) => x.pair)
    .sort();

it('여섯 낱말에서 물 수는 세 번 나와도 한 부품이다. 열 곳 모두 뜻과 음이 맞는다', () => {
  expect(parts).toHaveLength(10);
  expect(
    route([])
      .map((x) => x.pair)
      .sort(),
  ).toEqual(parts.map((p) => p.pair).sort());
  for (const p of parts) {
    expect(train.needs).toContain(p.word);
    const i = p.word.split('/')[0].indexOf(p.pair[0]);
    expect(terms[p.word][0][i]).toBe(p.pair[1]);
  }
});
it('다른 설계도와 셈 수는 제외하고, 역순·중복 배송도 한 번에 한 곳씩 조립한다', () => {
  const ids = ['slide.수水', 'train.수數'];
  const got: string[] = [];
  expect(assembled(ids)).toEqual([]);
  for (const part of [...parts].reverse()) {
    ids.push('train.' + part.pair, 'train.' + part.pair);
    got.push(part.pair);
    expect(assembled(ids)).toEqual(got.sort());
    expect(nextLoad(route(ids))?.loaded).toBe(got.length === parts.length ? undefined : false);
  }
});
it('실험으로 해당 부품만 얻고, 모형에 글자를 다 담아도 수업과 실험이 생략되지는 않는다', () => {
  const raw = ['train.압壓'];
  expect(assembled(raw, [depthKey, sealKey])).toEqual(['압壓', '방防'].sort());
  expect(assembled(null, [depthKey])).toEqual(['압壓']);
  expect(raw).toEqual(['train.압壓']);
  expect(trainAccess(new Set(train.needs), [], 0).canStart).toBe(false);
  expect(trainAccess(new Set(), [depthKey, sealKey], 0).canStart).toBe(false);
});
it('기존 항구에서 실은 수·중과 탑승 가능한 열차를 그대로 복원한다', () => {
  expect(assembled([], [], 1)).toEqual(['수水']);
  expect(assembled([], [], 2)).toEqual(['수水', '중中']);
  expect(assembled(['train.수水'], [], 3)).toEqual(['수水', '중中']);
  expect(assembled([], [], 4)).toHaveLength(parts.length);
  expect(trainAccess(new Set(), [], 4).canStart).toBe(true);
});

it('이미 모은 열 부품은 항구에서 다시 모으지 않고 최종 조립으로 이어진다', () => {
  const ids = parts.slice(0, 8).map((p) => 'train.' + p.pair);
  const lab = [depthKey, sealKey];
  expect(assemblyStage(0, ids, lab)).toBe(3);
  expect(assemblyStage(0, ids, [sealKey])).toBe(0);
  expect(assemblyStage(1, ids.slice(2), lab)).toBe(1);
  expect(assemblyStage(4, ids, lab)).toBe(4);
});
