import { describe, expect, it } from 'vitest';
import { momentPage, savedPlaces, hundredPages } from './planetPages';
import { planetRecord, type PlanetBook } from './planetStory';
import { readLog } from './expedition';

describe('비춤 우주로 옮긴 뒤의 추억 앨범', () => {
  it('새 학습자가 수업을 끝내도 꾸민 기록을 만들지 않는다', () => {
    const fresh = readLog(JSON.stringify({ steps: Array(100).fill(6) }));
    expect(savedPlaces(fresh)).toHaveLength(0);
    expect(hundredPages(fresh, '나').length).toBeGreaterThan(1);
    expect(fresh.planetV1).toBeUndefined();
  });
  it('답장을 쓰지 않은 아이도 예전에 고른 장면을 그날까지만 볼 수 있다', () => {
    const steps = [6, 6, 6, 2];
    const picks = { 0: { pick: 2, at: 800 }, 2: { pick: 0, at: 801 }, 3: { pick: 1, at: 802 } };
    const book: PlanetBook = {steps, ...planetRecord(steps, picks)};
    const before = JSON.stringify(book);
    const scenes = savedPlaces(book);
    expect(scenes).toEqual([{kind:'place', index:0, scene:'2'}, {kind:'place',index:2,scene:'2.0'}]);
    expect(momentPage(scenes[0]).title).toContain('날개 물고기');
    expect(JSON.stringify(book)).toBe(before);
  });
  it('100일 이후에 간직한 장면도 마지막 날까지 유실하지 않는다', () => {
    const steps = Array(365).fill(6);
    const picks = Object.fromEntries(steps.map((_, i) => [i, { pick: 0, at: i + 1 }]));
    const places = savedPlaces({steps, ...planetRecord(steps, picks)});
    expect(places.map(p => momentPage(p).focus)).toEqual(steps.map((_, i) => i));
  });
});
