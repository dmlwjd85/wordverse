import { it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { lines, shuffleLines } from './wishLines';

it('열 가지 동작을 한 번씩 만나고 다음 묶음의 첫 동작도 다르다', () => {
  const next = shuffleLines(() => 0.52);
  const a = Array.from({ length: 10 }, next);
  const b = Array.from({ length: 10 }, next);
  for (const list of [a, b]) expect(new Set(list.map(row => row[0])).size).toBe(10);
  expect(a.at(-1)).not.toBe(b[0]);
});
it('모든 대사의 녹음을 담았다', () => {
  for (const id of ['login', ...lines.map(row => row[0])])
    expect(existsSync('public/audio/wish/' + id + '.mp3'), id).toBe(true);
});
