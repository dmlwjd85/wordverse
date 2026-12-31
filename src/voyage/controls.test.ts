import { expect, it } from 'vitest';
import { redeem, remaining } from './gold';
import { steady } from './comfort';
import { newCraft } from './steer';

it('deducts tuning and acknowledged exchanges before quoting another gold star', () => {
  expect(remaining(1660, 160, 1)).toBe(1000);
  expect(redeem(660, 160, 0, 0)).toBe(true);
  expect(() => redeem(659, 160, 0, 0)).toThrow('short');
  expect(redeem(1660,160,1,0)).toBe(false);
  expect(() => redeem(1660,160,1,2)).toThrow('sync');
  expect(remaining(660,160,1)).toBe(0);
});
it('never flips while crossing north, even with consecutive hairpin bends', () => {
  const craft = newCraft([0,0,0], Math.PI - 0.05);
  steady(craft, -Math.PI + 0.05, 0, 1/60);
  expect(craft.yaw).toBeGreaterThan(Math.PI - 0.05);
  for (const dt of [1/60, 1/30, 1/20]) {
    for (let i=0;i<180;i++) {
      const { yaw, pitch } = craft;
      steady(craft, Math.floor(i/45)%2 ? 2.9 : -.2, i%5 ? -.8 : .65, dt);
      expect(Math.abs(craft.yaw - yaw)).toBeLessThan(.9*dt);
      expect(Math.abs(craft.pitch - pitch)).toBeLessThan(.49*dt);
      expect(Math.abs(craft.bank)).toBeLessThan(.026);
    }
  }
});
