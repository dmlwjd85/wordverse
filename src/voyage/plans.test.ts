import { expect, it } from 'vitest';
import { learningDay, earnedFrom, readLog } from '../expedition';
import { frames } from './atlas';
import { mergeBook, newBook, readBook, writeBook } from './book';
import { depthKey, sealKey, railKey, labKeys, train, trainAccess, nextPartner, plans, ready, readWorkshop } from './plans';
import {
  originals,
  paths,
  pairInfo,
  canPair,
  clues,
  discovered,
  driftingDrawing,
  lessonDrawing,
  canMake,
  fuse,
  secrets,
  level,
  fieldOf,
} from './plans';
import { kits } from './kits';
import glossary from '../glossary.json';
const days = (n: number) => earnedFrom({ ...readLog(null), steps: Array(n).fill(6) }).learned;

it('첫 달의 20가지 설계도에 다른 재료와 온전한 뜻이 있다', () => {
  expect(new Set(originals.map((p) => p.id)).size).toBe(20);
  expect(new Set(originals.map((p) => p.title)).size).toBe(20);
  for (const plan of originals) {
    expect(frames[plan.art], plan.art).toBeTruthy();
    expect(new Set(plan.needs).size).toBe(plan.needs.length);
    for (const key of plan.needs) {
      if (labKeys.includes(key)) continue;
      expect(glossary).toHaveProperty(key);
      expect(learningDay(key), key).toBeGreaterThan(0);
      expect(learningDay(key), key).toBeLessThanOrEqual(30);
    }
    expect(ready(plan, days(30), labKeys), plan.title).toBe(true);
    expect([plan.question, plan.build, plan.play].every((s) => s.length > 10)).toBe(true);
  }
  expect(learningDay(railKey)).toBe(28);
  expect(learningDay('목재/나무')).toBe(18);
  expect(learningDay('열차/줄')).toBe(27);
});
it('같은 음과 다른 뜻은 대체 불가. 실험 별은 학습 진도만으로 얻을 수 없다', () => {
  const full = days(365);
  expect(ready(train, full, [])).toBe(false);
  for (const key of train.needs) {
    const learned = new Set(full);
    learned.delete(key);
    learned.add(key.split('/')[0] + '/다른뜻');
    expect(
      ready(
        train,
        learned,
        labKeys.filter((k) => k !== key),
      ),
      key,
    ).toBe(false);
  }
  expect(ready(train, days(26), labKeys)).toBe(false);
  expect(ready(train, days(27), labKeys)).toBe(true);
  expect(trainAccess(days(28), labKeys, 3).canUpgrade).toBe(false);
  expect(trainAccess(days(27), labKeys, 4).canUpgrade).toBe(false);
  expect(trainAccess(days(28), labKeys, 4).canUpgrade).toBe(true);
  expect(trainAccess(days(28), [...labKeys, 'steel'], 4)).toEqual({ canStart: true, canUpgrade: false, steel: true });
  expect(trainAccess(days(1), [], 4).canStart).toBe(true);
});
it('실험·업그레이드·도감의 저장은 기기별 합집합이며, 이전 조립 및 별사탕을 보존한다', () => {
  const old = readBook({ subsea: 4, candies: 270 });
  expect(old.workshop).toEqual([]);
  const a = readBook({ ...old, workshop: [depthKey, 'card:slide', depthKey] });
  const b = readBook({ ...old, workshop: [sealKey, 'steel'] });
  const result = mergeBook(a, old, b);
  expect(result.workshop).toEqual([depthKey, sealKey, 'card:slide', 'steel'].sort());
  expect(result).toMatchObject({ subsea: 4, candies: 270 });
  expect(readBook(writeBook(result, 'a')).workshop).toEqual(result.workshop);
  expect(readWorkshop(['card:no', {}, 'water', 'train', 'steel', false, 'steel'])).toEqual(['steel']);
  expect(mergeBook(b, old, a)).toEqual(result);
  expect(newBook().workshop).toEqual([]);
});

it('첫 달에 20개 도면이 하루에 하나씩만 해당 낱말에서 나온다', () => {
  const seen = new Set<number>();
  for (const p of originals) {
    const key = clues[p.id];
    expect(p.needs).toContain(key);
    expect(lessonDrawing(key)).toBe(p);
    expect(lessonDrawing(key.split('/')[0] + '/다른뜻')).toBeUndefined();
    const day = learningDay(key);
    expect(day).toBeGreaterThan(0);
    expect(day).toBeLessThanOrEqual(30);
    seen.add(day);
  }
  expect(seen.size).toBe(originals.length);
});
it('우주에서는 근처 행성과 이미 아는 낱말을 따르고 남은 도면만 순서대로 찾는다', () => {
  const known = new Set(['수중/물']);
  expect(driftingDrawing(known, [], 0)).toBe(train);
  expect(driftingDrawing(known, [], 0, '풍')?.id).toBe('wind');
  expect(discovered(train, [], 1)).toBe(true);
  expect(discovered(plans[1], ['card:slide'], 0)).toBe(true);
  const all: string[] = [];
  for (const _p of originals) {
    const p = driftingDrawing(known, all, 0)!;
    expect(discovered(p, all, 0)).toBe(false);
    all.push('found:' + p.id);
    expect(discovered(p, all, 0)).toBe(true);
  }
  expect(driftingDrawing(known, all, 0)).toBeUndefined();
  expect(trainAccess(known, all, 0).canStart).toBe(false);
  expect(ready(train, days(30), all)).toBe(false);
});
it('동시에 주운 도면은 중복 없이 합치고 수집, 실험, 잔액은 그대로 유지한다', () => {
  const before = readBook({ candies: 500, workshop: ['steel', depthKey, sealKey] });
  const cards = plans.map((p) => 'card:' + p.id),
    prints = plans.map((p) => 'found:' + p.id);
  const a = readBook({
    ...before,
    workshop: [...before.workshop, ...cards, ...prints.slice(0, 8), 'found:no-such-plan'],
  });
  const b = readBook({ ...before, workshop: [...before.workshop, ...prints, 42, 'found:'] });
  const result = readBook(writeBook(mergeBook(a, before, b), 'check'));
  expect(result.workshop).toEqual([...before.workshop, ...cards, ...prints].sort());
  expect(result.candies).toBe(500);
});

it('40가지 새 조립품은 학습표의 실제 뜻과 일치하며 단계별 열 가지다', () => {
  const made = kits.filter((p) => !!p.kit?.day);
  expect(plans.length).toBe(75);
  expect(new Set(plans.map((p) => p.id)).size).toBe(plans.length);
  expect(new Set(plans.map((p) => p.title)).size).toBe(plans.length);
  expect(new Set(made.map((p) => p.kit!.day)).size).toBe(40);
  const seen = new Set(originals.map((p) => learningDay(clues[p.id])));
  for (const p of made) {
    const day = p.kit!.day;
    expect(seen.has(day)).toBe(false);
    seen.add(day);
    expect(lessonDrawing(p.needs[0], day)).toBe(p);
    expect(lessonDrawing(p.needs[0] + '/다른뜻', day)).toBeUndefined();
    expect(canMake(p, days(day), labKeys, day)).toBe(true);
    expect(canMake(p, days(365), labKeys, day - 1)).toBe(false);
    expect(canMake(p, new Set(), ['found:' + p.id], day)).toBe(false);
  }
  for (const n of [1, 2, 3, 4]) expect(made.filter((p) => level(p) === n)).toHaveLength(10);
  expect(lessonDrawing('수중/물', 1)).toBe(train);
  expect(lessonDrawing('수중/물', 365)?.id).toBe('library');
  expect(lessonDrawing('수면/자다', 5)).toBeUndefined();
});
it('각 조립에는 고유한 낱말 재료, 작동 방식, 서로 다른 두 보기와 이유가 있다', () => {
  for (const p of plans) {
    expect(fieldOf(p)).toBeTruthy();
    expect(new Set(p.needs).size).toBe(p.needs.length);
    for (const k of p.needs) if (!labKeys.includes(k)) expect(glossary).toHaveProperty(k);
    if (!p.kit) continue;
    expect(p.kit.steps.length).toBeGreaterThan(0);
    expect(p.kit.action).toBeTruthy();
    for (const [q, a, b, why] of p.kit.steps) {
      expect(q).toContain('?');
      expect(a).not.toBe(b);
      expect(why.length).toBeGreaterThan(15);
    }
  }
});
it('비밀 도면은 두 완성품에서 순서에 관계없이 얻고, 비밀끼리도 이어진다', () => {
  const common = plans.filter((p) => !p.kit?.parents.length);
  const full = days(365),
    bag = common.flatMap((p) => ['found:' + p.id, 'card:' + p.id]);
  expect(secrets.length).toBe(8);
  expect(driftingDrawing(full, bag, 4, undefined, 365)).toBeUndefined();
  for (const p of secrets) {
    const [a, b] = p.kit!.parents;
    expect(a).not.toBe(b);
    expect(fuse(a, a, bag)).toBeUndefined();
    expect(
      fuse(
        a,
        b,
        bag.filter((k) => k !== 'card:' + b),
      ),
    ).toBeUndefined();
    expect(fuse(a, b, bag)).toBe(p);
    expect(fuse(b, a, bag)).toBe(p);
    expect(canMake(p, full, bag, 365)).toBe(false);
    bag.push('found:' + p.id);
    for (const k of p.needs.filter((k) => labKeys.includes(k))) {
      expect(canMake(p, full, bag, 365)).toBe(false);
      bag.push(k);
    }
    expect(canMake(p, full, bag, 365)).toBe(true);
    bag.push('card:' + p.id);
  }
  expect(readWorkshop([...bag, ...labKeys, 'steel'])).toHaveLength(plans.length * 2 + labKeys.length + 1);
  expect(readWorkshop(bag).includes('card:biosphere')).toBe(true);
});

it('조합의 순서와 무관하게 도면이 하나로 정해지고, 조립 전에는 진도와 재료를 확인한다', () => {
  const pairs = new Set<string>();
  const all = days(365);
  for (const [a, b, id] of [...paths, ...secrets.map((p) => [...p.kit!.parents, p.id])]) {
    const key = [a, b].sort().join('+');
    expect(pairs.has(key)).toBe(false);
    pairs.add(key);
    const output = plans.find((p) => p.id === id)!;
    for (const x of [a, b]) {
      expect(plans.find((p) => p.id === x)?.kit).toBeTruthy();
      expect(canPair(x)).toBe(true);
      expect(x).not.toBe(id);
    }
    const bag = ['card:' + a, 'card:' + b];
    expect(pairInfo(a, b)?.why.length).toBeGreaterThan(15);
    expect(fuse(a, b, bag)).toBe(output);
    expect(fuse(b, a, bag)).toBe(output);
    expect(fuse(a, b, ['found:' + a, 'card:' + b])).toBeUndefined();
    expect(bag).toHaveLength(2);
    if (output.kit!.day) expect(canMake(output, all, [...labKeys, 'found:' + id], output.kit!.day - 1)).toBe(false);
  }
  expect(pairs.size).toBe(34);
});

it('suggests a possible partner without bypassing the day, ingredient or discovery gates', () => {
  const boat = plans.find(p => p.id === 'boat')!;
  const leaf = plans.find(p => p.id === 'leaf')!;
  const bag = ['card:boat'];
  expect(nextPartner(boat, new Set(leaf.needs), bag, 19)).toBeUndefined();
  expect(nextPartner(boat, new Set(leaf.needs.slice(1)), bag, 28)).toBeUndefined();
  expect(nextPartner(boat, days(28), bag, 28)).toBe(leaf);
  expect(nextPartner(boat, days(28), [...bag, 'card:leaf'], 28)).toBeUndefined();
  expect(nextPartner(boat, new Set(leaf.needs), [...bag, 'found:lily'], 28)).toBeUndefined();
  expect(bag).toEqual(['card:boat']);
});
it('초반 열세 가지는 실제 수업에서 얻는 재료와 실험으로 조립할 수 있다', () => {
 for(const id of 'vest lift channel buoy spring umbrella volcano ice sub light night orbit drop'.split(' ')){
  const plan=plans.find(p=>p.id===id)!;
  const d=plan.kit!.day;
  expect(d).toBeLessThanOrEqual(17);
  expect(canMake(plan,days(d),labKeys,d),id+' '+plan.needs.filter(n=>!days(d).has(n)).join(' ')).toBe(true);
  expect(canMake(plan,days(365),labKeys,d-1)).toBe(false);
 }
});
