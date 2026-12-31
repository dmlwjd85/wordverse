import { expect, it } from 'vitest';
import { bubbleLayout } from './bubbleLayout';

it.each([
  [320, 220],
  [390, 550],
  [844, 190],
  [1180, 430],
  [600, 760],
])('keeps every answer reachable without overlapping its neighbors on %i x %i', (width, height) => {
  for (let count = 1; count <= 7; count++) {
    const boxes = bubbleLayout(count, width, height);
    expect(boxes).toHaveLength(count);
    boxes.forEach(({ x, y, size }, i) => {
      expect(size).toBeGreaterThanOrEqual(44);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + size).toBeLessThanOrEqual(width);
      expect(y + size).toBeLessThanOrEqual(height);
      for (const other of boxes.slice(i + 1)) {
        expect(Math.max(Math.abs(x - other.x), Math.abs(y - other.y))).toBeGreaterThanOrEqual(size);
      }
    });
  }
});

it('waits for a measured play area on orientation changes', () => {
  expect(bubbleLayout(7, 0, 845)).toEqual([]);
  expect(bubbleLayout(7, 720, -5)).toEqual([]);
});
