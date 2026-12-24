import { completed, guestToMerge, journal, markGuestLinked, type Journal } from './journal';

// A sample is separate from regular guest play. Only an explicit request to
// continue carries it through signup in this tab. No account or name is stored.
const key = 'malbit:carry-trial:1';
export type PendingStudy = { source: 'sample' | 'device'; book: Journal };
export function carrySample(book: Journal) {
  if (book.week.steps[0] !== 2 || completed(book) !== 2) return false;
  try {
    sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), book: journal(book) }));
    return !!sample();
  } catch {
    return false;
  }
}
function sample(): Journal | undefined {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return;
    const data = JSON.parse(raw);
    const age = Date.now() - data.at;
    const book = journal(data.book);
    if (age >= 0 && age < 3600000 && book.week.steps[0] === 2 && completed(book) === 2) return book;
    sessionStorage.removeItem(key);
  } catch {
    // A blocked tab store must not hide the device journal.
  }
}
export function pendingStudy(): PendingStudy | undefined {
  const trial = sample();
  if (trial) return { source: 'sample', book: trial };
  const device = guestToMerge();
  if (device) return { source: 'device', book: device };
}
export function sameStudy(snapshot: PendingStudy) {
  return JSON.stringify(snapshot) === JSON.stringify(pendingStudy());
}
export function linkedStudy(snapshot: PendingStudy) {
  if (!sameStudy(snapshot)) return;
  if (snapshot.source === 'device') return markGuestLinked(snapshot.book);
  clearSample();
}
export function clearSample() {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // The handoff also expires on its own.
  }
}
