export const goldCost = 500;
export function goldCount(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}
export function remaining(candies: number, spent: number, count: number) {
  return Math.max(0, candies - spent - count * goldCost);
}
export function redeem(candies: number, spent: number, count: number, expected: number) {
  if (goldCount(expected) !== expected || expected > count) throw Error('sync');
  if (expected < count) return false;
  if (remaining(candies, spent, count) < goldCost) throw Error('short');
  return true;
}
