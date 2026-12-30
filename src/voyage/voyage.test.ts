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
import { rideFor, rideArts, rideOr } from './attractions';
import { blankFor } from './games';
import { growth, lushAt } from './garden';
import { pose, feel } from './props';
import { groundLine, layRail, plotRail, railAt, railWay, rollOn } from './rail';
import { nextScene, sceneFor, zoneAt, zones } from './zones';
import { meaningsFor } from '../lexicon';
import { spokenGloss } from '../lesson';
import { audioFor } from '../answerReading';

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

describe('글자별 놀이동산', () => {
  const senses = starMap.letters.flatMap((c) => meaningsFor(c));
  it('별지도의 모든 뜻에 뜻대로 움직이는 놀이기구와 말이 있다', () => {
    for (const s of senses) {
      const ride = rideFor(s.displayGloss, s.char);
      expect(ride, s.displayGloss + ' ' + s.char).toBeTruthy();
      expect(ride!.line.length, ride!.line).toBeLessThan(40);
      expect(feel[ride!.act], ride!.act).toBeTruthy();
      expect(frames[ride!.art], ride!.art).toBeTruthy();
    }
    // 사전에만 있는 뜻도 비슷한 물건을 빌린다.
    expect(rideOr('시냇물', '계').art).toBe(rideFor('물', '수')!.art);
    expect(frames[rideOr('알 수 없는 뜻', '가').art]).toBeTruthy();
  });
  it('구역마다 볼거리와 풍경 그림이 모두 있고, 같은 그림이 두 구역에 나오지 않는다', () => {
    const all = zones.flatMap((z) => z.sights.map((x) => x.art));
    expect(new Set(all).size).toBe(all.length);
    expect(all.length + rideArts.length).toBeGreaterThanOrEqual(170);
    for (const z of zones) {
      for (const n of [...z.sights.map((x) => x.art), `v_${z.name}0`, `v_${z.name}1`, `gate_${z.name}`, `w_${z.name}`, `g_${z.name}`, ...z.bits]) expect(frames[n], n).toBeTruthy();
      expect([z.warm.length, z.cool.length]).toEqual([8, 8]);
    }
  });
  it('움직임은 제자리에서 시작해 제자리로 돌아온다', () => {
    for (const act of Object.keys(feel) as (keyof typeof feel)[])
      for (const u of [0, 1]) {
        const p = pose(act, u);
        expect(Math.hypot(p.x, p.y), act + u).toBeLessThan(0.02);
        expect(Math.abs(p.w), act + u).toBeCloseTo(1, 1);
        expect(p.h, act + u).toBeCloseTo(1, 1);
        expect(p.a, act + u).toBeCloseTo(1, 1);
      }
  });
  it('깨운 글자가 있는 곳만 풍성하고 먼 곳은 고요하다', () => {
    expect(growth(0, 0, false)).toBe(0);
    expect(growth(4, 3, true)).toBeGreaterThan(growth(0, 1, false));
    const towns = [{ pos: [0, 0, 0] as Vec, grow: growth(3, 2, true) }, { pos: [200, 0, 0] as Vec, grow: 0 }];
    expect(lushAt([10, 0, 0], towns)).toBeGreaterThan(0.7);
    expect(lushAt([95, 0, 0], towns)).toBe(0);
    expect(lushAt([200, 0, 0], towns)).toBe(0);
  });
  it('어느 자리든 구역이 정해지고 경계에서 빛깔이 이어진다', () => {
    expect(zoneAt([0, 0, 0]).a.name).toBe('star');
    const seen = new Set<string>();
    let last = zoneAt([150, 0, 0]);
    for (let i = 1; i <= 720; i++) {
      const q = (i / 720) * Math.PI * 2, now = zoneAt([Math.cos(q) * 150, 0, Math.sin(q) * 150]);
      seen.add(now.a.name);
      expect(now.k).toBeLessThanOrEqual(0.5);
      const part = (b: typeof now, name: string) => (b.a.name === name ? 1 - b.k : b.b.name === name ? b.k : 0);
      expect(Math.abs(part(now, now.a.name) - part(last, now.a.name))).toBeLessThan(0.1);
      last = now;
    }
    expect(seen.size).toBe(6);
  });
  it('열차 풍경은 깨운 별만큼 열리고 뜻에 맞는 곳을 먼저 고른다', () => {
    expect(nextScene('물', 5, [])).not.toBe('sea');
    expect(nextScene('물', 200, [])).toBe('sea');
    expect(sceneFor('나무')).toBe('jungle');
    const past: ReturnType<typeof nextScene>[] = [];
    for (let i = 0; i < 7; i++) past.push(nextScene('', 200, past));
    expect(new Set(past).size).toBe(7);
  });
  it('철길은 두 별을 잇고 다른 별을 비켜 가며, 열차는 역에 멈춘다', () => {
    const stars: Vec[] = [[60, 0, 10], [90, 6, -20], [30, -8, -40]], to: Vec = [150, 12, -60];
    const rail = layRail(plotRail([0, 0, 0], [0, 0, -1], to, [1, 0, 0], stars, 3));
    expect(railAt(rail, 0)).toEqual([0, 0, 0]);
    expect(size(minus(railAt(rail, rail.len), to))).toBeLessThan(0.01);
    for (const s of stars) expect(Math.min(...rail.p.map((p) => size(minus(p, s))))).toBeGreaterThan(5);
    for (let s = 0; s < rail.len; s += 2) expect(size(railWay(rail, s))).toBeCloseTo(1);
    const ground = groundLine(rail);
    rail.p.forEach((p, i) => expect(p[1] - ground[i]).toBeGreaterThan(2.9));
    let s = 0, v = 3, t = 0, top = 0;
    while (rail.len - s > 0.5 && t < 60) {
      v = rollOn(v, railWay(rail, s)[1], rail.len - s, 1 / 60);
      s += v / 60;
      t += 1 / 60;
      top = Math.max(top, v);
    }
    expect(t).toBeLessThan(30);
    expect(top).toBeGreaterThan(18);
    expect(v).toBeLessThan(4);
  });
  it('빈칸 문제는 다른 글자를 넣으면 낱말이 되지 않을 때만 낸다', () => {
    const q = { word: '수영', meaning: '물에서 헤엄치는 일', ranks: [1, 1] };
    const b = blankFor(q, new Set(['수영', '수상', '수중']), ['수', '상', '중', '온', '도', '영'], 0.9)!;
    expect(b.answer).toBe('영');
    expect(b.choices).toContain('영');
    expect(b.choices).not.toContain('상');
    expect(new Set(b.choices).size).toBe(3);
    expect(blankFor(q, new Set(['수상', '수중', '수온', '수도']), ['수', '상', '중', '온', '도', '영'], 0.9)).toBeUndefined();
  });
  it('별지도의 모든 뜻과 음에 들려줄 녹음이 있다', () => {
    const list = [...new Set(senses.map((s) => spokenGloss(s) + ' ' + s.char))];
    // 녹음할 목록이 필요하면 VITE_DUB=1 npx vitest run src/voyage --disable-console-intercept
    if (import.meta.env.VITE_DUB) console.log('DUB' + JSON.stringify(list));
    for (const text of list) expect(audioFor(text), text).toBeTruthy();
  });
});
