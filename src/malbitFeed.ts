import { wordHun } from './school/wordHun';
import { shortHun } from './shortHun';
import { malbitKey } from './malbitKeys.ts';
// v1 contains only reviewed readings, characters, glosses and colour assignments.
// No sentence, query, account or learning record is sent to the dictionary.
import { palette, valid, type Snapshot, type Entry } from './malbitSchema.ts';
import initial from './malbitInitial.json';
export { palette };
const url = 'https://malbit-approved-feed.lastingginger34.chatgpt.site/v1/current.json';
const cache = 'malbit.approved.v1';
// Ship a complete public edition for first visits, slow connections and offline starts.
// It is a starting point, never merged back into a newer edition after a withdrawal.
const entries: Record<string, Entry> = {};
for (const [key, tuple] of Object.entries(initial.entries)) {
  const [hun, grade] = tuple as [string, number];
  entries[key] = { hun, grade, color: palette[grade - 1] };
}
let current: Snapshot = { schema: 1, version: initial.version, entries };
export const dictionaryEntries = () => Object.entries(current.entries);
const listeners = new Set<() => void>();
export function subscribeFeed(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export const feedVersion = () => current.version;
export function approved(sound: string, root: string): Entry | undefined {
  if (!root) return;
  const hanja = root.normalize('NFC');
  return current.entries[sound + hanja] ?? current.entries[malbitKey(sound, hanja)];
}
// Correct spelling and reading errors in the first publication at display time only.
// Any later edited wording takes precedence immediately.
export function publishedHun(sound: string, root: string, origin?: string) {
  const hun = approved(sound, root)?.hun;
  if (sound + root === '연然' && hun === '불사를') return '그럴';
  if (sound + root === '비備' && hun === '깆출') return '갖출';
  if (sound + root === '순瞬' && hun === '눈 깜작일') return '눈 깜짝일';
  if (sound + root === '흡洽' && hun === '윤태하게 할') return '윤택하게 할';
  if (sound + root === '야耶' && hun === '의문의 어조야') return '의문의 어조사';
  if (sound + root === '돌堗' && hun === '굴똑') return '굴뚝';
  if (sound + root === '인寅' && hun === '세째지지') return '셋째 지지';
  if (sound + root === '자炙' && hun === '고기구을') return '고기 구울';
  return hun && wordHun(sound + root, shortHun(sound + root, hun, origin), origin);
}
let pending = false;
export async function refreshFeed() {
  if (pending) return;
  pending = true;
  try {
    // A single GET checks the saved version and carries data only on a change.
    const endpoint = url + '?since=' + current.version;
    const response = await fetch(endpoint, {
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok || response.status === 204) return;
    const next: Snapshot = await response.json();
    if (!valid(next) || next.version <= current.version) return;
    // Replace the complete snapshot so withdrawn approvals also disappear.
    current = next;
    try {
      localStorage.setItem(cache, JSON.stringify(next));
    } catch {
      /* private browsing */
    }
    listeners.forEach((notify) => notify());
  } catch {
    /* Offline or incomplete response. Keep the last valid snapshot. */
  } finally {
    pending = false;
  }
}
// Once per page load. Focus, visibility and online events never interrupt a lesson.
let startup: Promise<void> | undefined;
export function startFeed(refresh = true) {
  if (startup) return startup;
  try {
    const saved = JSON.parse(localStorage.getItem(cache) ?? 'null');
    if (valid(saved) && saved.version > current.version) current = saved;
  } catch {
    /* Use the original lesson until the first successful download. */
  }
  startup = refresh ? refreshFeed() : Promise.resolve();
  return startup;
}
