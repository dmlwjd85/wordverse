import { describe, expect, it } from 'vitest';
import { readBook, mergeBook } from './book';
import { Crossing, maxTrips, readRoads, roadLevel } from './roads';
import { Skyways } from './skyway';

describe('내가 키운 낱말길', () => {
  it('같은 길을 양방향으로 달리되 한 번 건널 때마다 한 번만 센다', () => {
    const sky = new Skyways([{ points: new Float32Array([0,0,0,0,0,-8,0,0,-16]), sweet: true }]);
    const log = new Crossing();
    let count = 0;
    for (const step of [0,1,2,3,4,5,6,7,8,8,8,8,7,6,5,4,3,2,1,0]) {
      sky.strength([0,0,-step*2],[0,0,count ? 1 : -1]);
      if (log.advance(sky.near,sky.progress,1/30)) count++;
    }
    expect(count).toBe(2);
  });

  it('잠긴 길이나 가로지르는 비행에는 올라타지 않는다', () => {
    const points = new Float32Array([0,0,0,0,0,-8]);
    for (const sweet of [true,false]) {
      const sky = new Skyways([{points,sweet}]);
      sky.strength([0,0,-4],[1,0,0]);
      expect(sky.near).toBe(-1);
      sky.strength([0,0,-4],[0,0,-1]);
      expect(sky.near).toBe(sweet ? 0 : -1);
    }
  });

  it('지름길, 중도 이탈, 급반전, 교차로 변경, 도착 부근의 떨림을 세지 않는다', () => {
    for (const path of [[0,1],[.35,.6,.88,1],[0,.18,.4,.16,.43,.69,.92],[.91,.85,.9,1,.94]]) {
      const crossing = new Crossing();
      expect(path.some(f => crossing.advance(0,f,.05))).toBe(false);
    }
    for (const other of [-1,1]) {
      const crossing = new Crossing();
      for (const f of [0,.2,.4,.6]) crossing.advance(0,f,.05);
      crossing.advance(other,.5,.51);
      expect(crossing.advance(0,.89,.05)).toBe(false);
    }
  });

  it('저장 시 두 기기에서 각각 늘어난 횟수만 더하고 역순 낱말을 분리한다', () => {
    const b = (roads: unknown) => readBook({roads});
    const before = b({수상:3});
    const one = b({수상:4, 상수:1});
    const two = b({수상:5, 수중:3});
    const result = mergeBook(one,before,two);
    expect(result.roads).toEqual({수상:6, 상수:1, 수중:3});
    expect(mergeBook(one,one,result).roads).toEqual(result.roads);
    expect(roadLevel(result.roads.수상)).toBe(5);
    expect(mergeBook(one,before,b(undefined)).roads).toEqual(one.roads);
  });

  it('옛 저장이나 잘못된 데이터는 안전하게 읽는다', () => {
    expect(readBook('{}').roads).toEqual({});
    expect(readRoads({수상:Infinity,상수:-7,수:4,수중:2.9,화산:999999,hello:1,나무:'2'})).toEqual({수중:2,화산:maxTrips});
  });
});
