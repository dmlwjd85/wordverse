import { describe, expect, it } from 'vitest';
import { greeting } from './greeting';

describe('greeting', () => {
  it('이름을 넣어 안내 문구를 만든다', () => {
    expect(greeting('wordverse')).toBe('wordverse를 준비하고 있어요.');
  });
});
