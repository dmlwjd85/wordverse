import { describe, expect, it } from 'vitest';
import { nextDay, orderMissions, readLog, days, loadDay } from './expedition';
import { analyze, colors, findSense } from './lexicon';

const week = await Promise.all(days.map((_, i) => loadDay(i)));

describe('365일 탐험', () => {
  it('매일 여섯 장면과 마무리 이야기가 있고 각 문항의 선택지와 별이 유효하다', () => {
    expect(week.length).toBeGreaterThanOrEqual(30);
    for (const day of week) {
      expect(day.speak).toBeTruthy();
      expect(day.missions).toHaveLength(6);
      for (const item of day.missions) {
        expect(item.choices[item.answer]).toBeTruthy();
        expect(item.choices.length).toBeGreaterThan(1);
        expect(new Set(item.choices).size).toBe(item.choices.length);
        expect(item.clue).toBeTruthy();
        expect(item.discovery).toBeTruthy();
        expect(item.prompt.length).toBe(item.word.length);
        [...item.prompt].forEach((ch, i) => expect(['?', item.word[i]]).toContain(ch));
        for (const star of item.stars) {
          expect(findSense(star.id)).toBe(star);
          expect(colors[star.rank]).toBeDefined();
        }
      }
    }
  });
  it('선택한 물 위와 물속 장면만 순서를 맞바꾸고 나머지 모험은 동일하다', () => {
    const a = orderMissions(week[0], false),
      b = orderMissions(week[0], true);
    expect(a[0].word).toBe('수상');
    expect(b[0].word).toBe('수중');
    expect(b).toEqual([a[1], a[0], ...a.slice(2)]);
    expect(orderMissions(week[1], true)).toEqual(orderMissions(week[1], false));
  });
  it('수상과 수면의 두 뜻을 구분하고 상록수의 늘 상과 나무 수를 구별한다', () => {
    for (const word of ['수상', '수면']) {
      const ranks = week[4].missions
        .filter((m) => m.word === word)
        .map((m) => m.stars.map((s) => s.rank).join());
      expect(new Set(ranks).size).toBe(2);
    }
    expect(analyze('상록수')[0].tones).toEqual([findSense('상늘').rank, 0, 9]);
    expect(findSense('상늘').rank).not.toBe(findSense('상위').rank);
  });
  it('7일 차 앞 네 낱말은 앞선 날의 글자 뜻을 새로 조합한다', () => {
    const earlier = week.slice(0, 6).flatMap((d) => d.missions);
    for (const m of week[6].missions.slice(0, 4)) {
      expect(earlier.map((old) => old.word)).not.toContain(m.word);
      for (const star of m.stars) expect(earlier.flatMap((old) => old.stars)).toContain(star);
    }
  });
  it('마지막으로 푼 날부터 이어서 찾고 완주하면 지도로 돌아간다', () => {
    const log = readLog('{"steps":[6,0,1,6,6,6,6],"last":2,"below":true}');
    expect(nextDay(log)).toBe(2);
    log.steps[2] = 6;
    expect(nextDay(log)).toBe(7);
    log.steps.fill(6, 7);
    expect(nextDay(log)).toBe(1);
    log.steps[1] = 6;
    log.steps.fill(6);
    expect(nextDay(log)).toBeUndefined();
  });
  it('손상된 기록이나 범위 밖 번호는 안전한 초깃값으로 바꾼다', () => {
    expect(nextDay(readLog('['))).toBe(0);
    expect(readLog('{"steps":[99,-1,"b",2.5,6],"last":390}')).toEqual({
      steps: [0, 0, 0, 0, 6, ...Array(days.length - 5).fill(0)],
      last: 0,
      below: false,
    });
  });
});
