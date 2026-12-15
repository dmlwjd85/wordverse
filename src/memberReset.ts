// One cohort, not a recurring rule. Both timestamps come from Firebase Auth.
const start = Date.parse('2026-12-15T14:00:00+09:00');
export const resetAt = Date.parse('2026-12-15T15:00:00+09:00');
export const resetMarker = 'wordverseReset20261215';
export function inCohort(created?: string) {
  const joined = Date.parse(created ?? '');
  return joined >= start && joined < resetAt;
}
export function resetDelay(created: string | undefined, issued: string, alreadyReset: boolean) {
  const now = Date.parse(issued);
  if (alreadyReset || !inCohort(created) || !Number.isFinite(now)) return undefined;
  return Math.max(0, resetAt - now);
}
