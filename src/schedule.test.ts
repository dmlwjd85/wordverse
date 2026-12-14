import { describe, expect, it } from 'vitest';
import { buildSchedule, regionPage, type RegionFile } from './schedule';
import { nextDay, readLog } from './expedition';
function course(length: number) {
  const packs: RegionFile[] = [];
  for (let i = 0; i < length; i++) {
    if (i % 6 === 0) packs.push({ title: '탐험 ' + (packs.length + 1), days: [] });
    packs
      .at(-1)!
      .days.push({
        id: i + 1,
        name: '여행 ' + (i + 1),
        missions: Array.from({ length: 6 }, () => ({ target: '수상/물' })),
      });
  }
  return packs;
}
describe('탐험 일수 확장', () => {
  it('30일을 모두 마친 아이는 31일부터 이어서 365일의 마지막 다섯 날까지 간다', () => {
    const { days, regions, firstLesson } = buildSchedule(course(365));
    expect(regions.length).toBe(61);
    expect(firstLesson['수상/물']).toBe(0);
    const log = readLog(JSON.stringify({ steps: Array(30).fill(6), last: 29, below: true }), days);
    expect(log.below).toBe(true);
    expect(log.steps.length).toBe(365);
    expect(nextDay(log, days)).toBe(30);
    expect(days.reduce((sum, d) => sum + d.count, 0)).toBe(2190);
    for (let day = 30; day < 365; day++) {
      const index = nextDay(log, days)!;
      expect(index).toBe(day);
      const { region, offset } = days[index];
      const page = regionPage(region, regions.length);
      expect(page.end - page.start).toBeLessThanOrEqual(5);
      expect(regions[region].start + offset).toBe(index);
      log.last = index;
      log.steps[index] = 6;
    }
    expect(regions.at(-1)).toMatchObject({ start: 360, end: 365 });
    expect(nextDay(log, days)).toBeUndefined();
    expect(JSON.stringify(log).length).toBeLessThan(1024);
  });
  it('날짜 누락이나 중복으로 기존 아이의 완료 기록이 옮겨가지 않도록 빌드에서 막는다', () => {
    const packs = course(31);
    packs[5].days[0].id = 30;
    expect(() => buildSchedule(packs)).toThrow();
    packs[5].days[0].id = 32;
    expect(() => buildSchedule(packs)).toThrow();
  });
});
