import { expect, it } from 'vitest';
import { learningDay, earnedFrom, readLog } from '../expedition';
import { frames } from './atlas';
import { mergeBook, newBook, readBook, writeBook } from './book';
import { depthKey, sealKey, railKey, labKeys, train, trainAccess, plans, ready, readWorkshop } from './plans';
import glossary from '../glossary.json';
const days = (n: number) => earnedFrom({ ...readLog(null), steps: Array(n).fill(6) }).learned;

it('첫 달의 20가지 설계도에 다른 재료와 온전한 뜻이 있다', () => {
  expect(new Set(plans.map((p) => p.id)).size).toBe(20);
  expect(new Set(plans.map((p) => p.title)).size).toBe(20);
  for (const plan of plans) {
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
