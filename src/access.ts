import { teenStatus } from './teenSchedule';
import { days, nextDay, type Log } from './expedition';

// Only 비춤 픽쳐북 account creation matters. Never move this boundary on a rebuild
// or compare with the device clock, name, child creation or first visit.
export const sequentialFrom = Date.parse('2026-12-14T15:09:43Z');
export const freeDays = 99;
export type Access = 'master' | 'existing' | 'sequential' | 'free';

// Older builds let guests open days out of order. A replay can move last back
// to day one, so look for any saved answer beyond the free lessons.
export function guestNeedsLogin(log: Log) {
  return log.steps.slice(freeDays).some((count) => count > 0);
}

export function accountAccess(isAdmin: boolean, creationTime: string | undefined): Access {
  if (isAdmin) return 'master';
  const joined = Date.parse(creationTime ?? '');
  return joined > 0 && joined < sequentialFrom ? 'existing' : 'sequential';
}

export function fullAccess(access: Access) {
  return access === 'master' || access === 'existing';
}

export function courseAccess(access: Access, log: Log) {
  // Only a *continuous* run of completed lessons unlocks the next one.
  // Replaying an earlier day can change log.last without moving this boundary.
  const full = fullAccess(access);
  const first = days.findIndex((d, i) => log.steps[i] !== d.count);
  const finished = first < 0;
  const frontier = finished ? days.length : first;
  const boundary = access === 'free' && frontier >= freeDays;
  const next = boundary ? freeDays : full ? nextDay(log) : finished ? undefined : first;
  const canOpen = (i: number) =>
    Number.isInteger(i) &&
    !!days[i] &&
    (access !== 'free' || i < freeDays) &&
    (full || i <= frontier);
  return {
    full,
    next,
    canOpen,
    boundary,
    finished: finished && !boundary,
    completed: full ? days.filter((d, i) => log.steps[i] === d.count).length : frontier,
    canEnd: full || (finished && !boundary),
    // Existing accounts can revisit any day. Only an actual full run counts here.
    skyOpen: access === 'master' || (finished && !boundary),
    generalUnlocked: finished && !boundary, // Full sound dictionary after the basic course.
    teenUnlocked: finished && !boundary,
    get adultUnlocked() {
      return finished && !boundary && teenStatus(log).finished;
    },
  };
}
