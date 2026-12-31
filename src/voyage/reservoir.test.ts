import { expect, it } from 'vitest';
import { learningDay } from '../expedition';
import { plans, canMake, labKeys, lessonDrawing, readWorkshop, fuse } from './plans';
import { routeWater, waterTime, waterFrame, emptyLake, capacity } from './reservoir';
import { meet, techWords } from './power';

it('28일 차에 수로와 교각을 구분하고 수위와 방류를 시험한 뒤에만 저수지를 만든다', () => {
  const p = plans.find((p) => p.id === 'reservoir')!;
  expect(learningDay('수로/물')).toBe(28);
  expect(lessonDrawing('수로/물', 28)).toBe(p);
  expect(lessonDrawing('교각/다리', 28)?.id).toBe('bridge');
  const learned = new Set(['수면/물', '수로/물']);
  const labs = readWorkshop(p.needs);
  expect(labs).toHaveLength(4);
  expect(canMake(p, learned, labs, 28)).toBe(true);
  expect(canMake(p, learned, labs, 27)).toBe(false);
  for (const lab of labs)
    expect(
      canMake(
        p,
        learned,
        labKeys.filter((k) => k !== lab),
        28,
      ),
    ).toBe(false);
  expect(canMake(p, new Set(['수면/자다', '수로/물']), labs, 28)).toBe(false);
  expect(meet('수', '水', learned)?.[1]).toBe('reservoir');
  expect(meet('수', '數', learned)).toBeUndefined();
  expect(techWords.저수지).toBe('貯水池');
  expect(fuse('boat', 'reservoir', ['card:reservoir', 'card:boat'])?.id).toBe('lock');
});
it('물의 양이 맞고 넘친 물은 따로 빠지며 세 논에 중복으로 물을 쓰지 않는다', () => {
  for (let level = 0; level <= capacity; level++)
    for (let plots = 0; plots <= 3; plots++)
      for (const action of ['rain', 'field', 'plant'] as const) {
        const state = { level, plots };
        const m = routeWater(state, action);
        expect(m.from).toEqual({ level, plots });
        expect(level + (action === 'rain' ? 2 : 0)).toBe(m.to.level + m.spill + m.used);
        expect(m.to.level).toBeGreaterThanOrEqual(0);
        expect(m.to.level).toBeLessThanOrEqual(capacity);
        expect(m.to.plots).toBeLessThanOrEqual(3);
        if (action === 'plant') expect(m.moving).toBe(level >= 2);
        if (action === 'field') expect(m.to.plots - plots).toBe(level > 0 && plots < 3 ? 1 : 0);
        expect(waterFrame(m.to, m, 0).level).toBe(level);
        expect(waterFrame(m.to, m, waterTime)).toEqual({ ...m.to, rain: 0, plant: 0, spill: 0, flow: 0 });
      }
});
it('비가 와서 모인 물을 나눠 쓰면 다시 채워야 발전시킬 수 있다', () => {
  const a = routeWater(emptyLake(), 'rain');
  const b = routeWater(a.to, 'field');
  expect(b.to).toEqual({ level: 1, plots: 1 });
  expect(routeWater(b.to, 'plant').moving).toBe(false);
  const c = routeWater(b.to, 'rain');
  expect(c.to.level).toBe(3);
  expect(c.note).toContain('세 칸');
  expect(routeWater(c.to, 'rain').spill).toBe(1);
  const d = routeWater(c.to, 'plant');
  expect(d.used).toBe(2);
  expect(d.to).toEqual(b.to);
});
