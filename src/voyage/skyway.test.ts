import { describe, expect, it } from 'vitest';
import { railAt } from './rail';
import { ahead0, Leg } from './ride';
import { chase, Skyways, RailView } from './skyway';
import { cross, dot, facing, minus, newCraft, plus, size, step, still, unit, type Vec } from './steer';
import { zones } from './zones';

describe('자율주행모드', () => {
  it('같은 선로를 기체와 카메라가 함께 따라가고, 정차 지점도 선로 안에 있다', () => {
    const origin: Vec = [4, 9, 58];
    const heading: Vec = [0, 0, -1];
    const launch = plus(plus(origin, heading, ahead0), [0, 1, 0], -2.9);
    for (const [seed, zone] of zones.entries()) {
      const leg = new Leg({
        launch, from: [4, 6.1, 58], heading, to: [-25, 17, 49], landing: [1, 0, 0],
        zone, stars: [[-34, 22, -15]], seed, rich: 0.6,
      });
      expect(leg.rail.len).toBeGreaterThan(leg.len + ahead0 + 2);
      const view = new RailView(leg.rail, leg.len, ahead0, { yaw:0, pitch:0 }, { yaw:Math.PI/2, pitch:.2 });
      let s = 0, maxYaw = 0, maxPitch = 0;
      for (let frame = 0; s < leg.len && frame < 4000; frame++) {
        const h = view.at(s);
        s = view.advance(s, 42, 1/30);
        const next = view.at(s);
        maxYaw = Math.max(maxYaw, Math.abs(next.yaw-h.yaw)*30);
        maxPitch = Math.max(maxPitch, Math.abs(next.pitch-h.pitch)*30);
      }
      expect(maxYaw).toBeLessThan(.631);
      expect(maxPitch).toBeLessThan(.341);
      expect(s).toEqual(leg.len);
      expect(Math.sin(view.at(s).yaw)).toBeCloseTo(1, 6);
      expect(view.at(s).pitch).toBeCloseTo(.2, 6);
      const start = chase(leg.rail, 0, ahead0, 0, 0, 2.9);
      expect(size(minus(start.camera, origin))).toBeLessThan(1e-7);
      for (let i = 0; i <= 120; i++) {
        const s = leg.len * i / 120, yaw = Math.sin(i * .18) * 2.9, pitch = Math.cos(i * .08) * .42;
        const { contact, camera } = chase(leg.rail, s, ahead0, yaw, pitch, 2.9);
        const forward = facing(yaw, pitch), side = unit(cross(forward, [0, 1, 0]));
        expect(contact).toEqual(railAt(leg.rail, s + ahead0));
        expect(dot(minus(contact, camera), side)).toBeCloseTo(0, 8);
        expect(dot(minus(contact, camera), forward)).toBeCloseTo(ahead0, 8);
      }
    }
  });
});
describe('별길 가속', () => {
  const lane = { points: new Float32Array([15,0,1,15,0,-4,15,0,-9,15,0,-14]), sweet: true };
  const pos: Vec = [15,0,-6], dir: Vec = [0,0,-1];
  it('양쪽으로 달릴 수 있고 교차로에서 중복 가속하지 않는다', () => {
    const sky = new Skyways([lane, lane]);
    expect(sky.strength(pos, dir)).toBe(1);
    expect(sky.strength(pos, [0,0,1])).toBe(1);
    expect(sky.strength(pos, [1,0,0])).toBeLessThan(.5);
    expect(sky.strength([17,0,-6], dir)).toBe(1);
    expect(sky.strength([24,0,-6], dir)).toBe(0);
    expect(sky.strength([15,0,21], dir)).toBe(0);
  });
  it('벗어날 때 부드럽게 느려지고 빈 지도나 정지 상태에는 효과가 없다', () => {
    const sky = new Skyways([lane]);
    expect(new Skyways([]).speed(pos, dir, 1, true)).toBe(1);
    expect(sky.speed(pos,dir,.1,false)).toBe(1);
    for (let i=0;i<120;i++) sky.speed(pos,dir,1/60,true);
    expect(sky.speed(pos,dir,1/60,true)).toBeCloseTo(1.47,3);
    expect(sky.speed([83,0,0],dir,1/60,true)).toBeGreaterThan(1.4);
    for (let i=0;i<240;i++) sky.speed([83,0,0],dir,1/60,true);
    expect(sky.speed([83,0,0],dir,1/60,true)).toBeCloseTo(.78,3);
    sky.reset();
    expect(sky.speed(pos,dir,1/60,false)).toBe(1);
  });
  it('전진에만 적용하고 방향 전환과 후진 속도는 보존한다', () => {
    const run = (ahead:number, boost:number) => {
      const c = newCraft([0,0,0]);
      for(let i=0;i<40;i++) step(c,{...still(),ahead,side:.25},1/40,500,undefined,true,boost);
      return c;
    };
    expect(run(-1,1.47)).toEqual(run(-1,.78));
    expect(run(1,1.47).yaw).toBe(run(1,.78).yaw);
    expect(size(run(1,1.47).vel)/size(run(1,.78).vel)).toBeCloseTo(1.47/.78,5);
  });
});
