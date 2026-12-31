import { expect, it } from 'vitest';
import { expand } from './pixels';

it('2배 도트의 각 칸은 원래 팔레트의 색 하나만 사용한다', () => {
  const a = 0xff1e3fff,
    b = 0xffb3d20e;
  const src = new Uint32Array([0, a, 0, a, b, b, 0, b, 0]);
  const out = expand(src, 3, 3);
  expect(out).toHaveLength(36);
  expect(new Set(out)).toEqual(new Set(src));
  expect(out[14]).toBe(a);
  expect(out[21]).toBe(b);
  expect([...expand(new Uint32Array([a]), 1, 1)]).toEqual([a, a, a, a]);
});
