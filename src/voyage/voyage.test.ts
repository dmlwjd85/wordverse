import { describe, expect, it } from 'vitest';
import {
  along, angles, at, bend, damp, facing, minus, nearAngle, newCraft, pitchLimit, size, step, still, tripTime, type Vec,
} from './steer';
import { homes, themeFor, worldFor } from './theme';
import { friendInfo, nextFriend } from './friends';
import { wakingDay, days, earnedFrom } from '../expedition';
import { journal } from '../journal';
import { starMap } from '../skyMap';
import data from './atlas.json';

const frames = data.frames as Record<string, number[]>;
const fly = (input: Partial<ReturnType<typeof still>>, seconds: number, craft = newCraft([0, 0, 0]), limit = 300) => {
  let edge = 0;
  for (let t = 0; t < seconds; t += 1 / 60) edge = Math.max(edge, step(craft, { ...still(), ...input }, 1 / 60, limit));
  return { craft, edge };
};

describe('우주 날기', () => {
  it('손가락을 댄 쪽으로 날고, 떼면 스르르 멈춘다', () => {
    const { craft } = fly({ hold: true, x: 0.6, y: 0.5 }, 1.2);
    expect(craft.yaw).toBeGreaterThan(0.2);
    expect(craft.pitch).toBeGreaterThan(0.1);
    expect(craft.pos[0]).toBeGreaterThan(1);
    expect(craft.pos[1]).toBeGreaterThan(1);
    fly({}, 5, craft);
    expect(size(craft.vel)).toBeLessThan(0.1);
  });
  it('앞, 뒤, 위, 아래 단추가 저마다 그 방향으로 간다', () => {
    expect(fly({ ahead: 1 }, 1).craft.pos[2]).toBeLessThan(-10);
    expect(fly({ ahead: -1 }, 1).craft.pos[2]).toBeGreaterThan(7);
    expect(fly({ rise: 1 }, 1).craft.pos[1]).toBeGreaterThan(7);
    expect(fly({ rise: -1 }, 1).craft.pos[1]).toBeLessThan(-7);
    expect(fly({ side: 1 }, 1).craft.yaw).toBeGreaterThan(0.5);
  });
  it('고개는 거꾸로 넘어가지 않고 우주 끝을 벗어나지 않는다', () => {
    const { craft, edge } = fly({ hold: true, y: 1 }, 30, newCraft([0, 0, 0]), 100);
    expect(Math.abs(craft.pitch)).toBeLessThanOrEqual(pitchLimit);
    expect(size(craft.pos)).toBeLessThanOrEqual(100.001);
    expect(edge).toBeGreaterThan(0.3);
    // 별바람이 뱃머리를 안쪽으로 돌려 준다.
    const away = fly({ hold: true }, 14, newCraft([0, 0, -60]), 100).craft;
    expect(Math.abs(away.yaw)).toBeGreaterThan(1.2);
  });
  it('느린 기기에서 한 장면이 길어져도 튀지 않는다', () => {
    const craft = newCraft([0, 0, 0]);
    step(craft, { ...still(), hold: true, x: 1, y: 1 }, 3, 300);
    expect(size(craft.pos)).toBeLessThan(1);
    expect(damp(0, 1, 3, 0)).toBe(0);
  });
  it('길은 출발지에서 앞을 보고 떠나 도착할 방향으로 들어선다', () => {
    const from: Vec = [0, 0, 0], to: Vec = [40, 10, 30];
    const r = bend(from, to, [0, 0, -1], [1, 0, 0], 3);
    expect(at(r, 0)).toEqual(from);
    expect(size(minus(at(r, 1), to))).toBeLessThan(1e-9);
    expect(along(r, 0)[2]).toBeLessThan(0);
    expect(along(r, 1)[0]).toBeGreaterThan(0.6);
    expect(r.span).toBeGreaterThan(size(minus(to, from)));
    expect(tripTime(5000)).toBe(5);
    expect(tripTime(50, true)).toBeGreaterThan(tripTime(50));
  });
  it('방향과 각도를 서로 바꿔도 같다', () => {
    const { yaw, pitch } = angles(facing(2.3, -0.4));
    expect(nearAngle(2.3, yaw)).toBeCloseTo(2.3);
    expect(pitch).toBeCloseTo(-0.4);
    expect(nearAngle(6.2, 0.1)).toBeCloseTo(0.1 + Math.PI * 2);
  });
});

describe('별과 친구', () => {
  it('뜻에 맞는 조각과 모습을 고르고 필요한 그림이 모두 있다', () => {
    expect(themeFor('물')).toBe('water');
    expect(themeFor('나무')).toBe('leaf');
    expect(themeFor('말')).toBe('song');
    for (const { bits } of Object.values(homes)) for (const b of bits) expect(frames[b], b).toBeTruthy();
    for (const kind of Object.keys(friendInfo)) expect(frames[kind], kind).toBeTruthy();
    for (const n of ['boat', 'boatL', 'boatF', 'gift', 'bottle', 'z_moon', 'z_star', 'land', 'c_pink', 'c_teal', 'candy', 'zz', 'oops', 'dot'])
      expect(frames[n], n).toBeTruthy();
    for (let i = 0; i < 400; i++) {
      const w = worldFor(['물', '사람', '알 수 없는 뜻', '하늘', '먹다'][i % 5], '별' + i);
      expect(frames[w.planet], w.planet).toBeTruthy();
      expect(frames[w.prop], w.prop).toBeTruthy();
    }
  });
  it('별지도의 모든 글자는 깨어나는 날이 있고, 그날을 마치면 실제로 깨어난다', () => {
    for (const ch of starMap.letters) expect(wakingDay.get(ch), ch).toBeGreaterThan(0);
    for (const ch of ['수', '상', '온', '별'].filter((c) => wakingDay.has(c))) {
      const day = wakingDay.get(ch)!;
      const log = journal().week;
      log.steps = days.map((d, i) => (i < day - 1 ? d.count : 0));
      expect(earnedFrom(log).letters.has(ch), ch).toBe(false);
      log.steps[day - 1] = days[day - 1].count;
      expect(earnedFrom(log).letters.has(ch), ch).toBe(true);
    }
  });
  it('별을 깨울수록 다음 친구가 정해진다', () => {
    expect(nextFriend(0)).toBe(1);
    expect(nextFriend(12)).toBe(15);
    expect(nextFriend(400)).toBeUndefined();
  });
});
