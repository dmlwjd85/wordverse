// v1 contains only reviewed readings, characters, glosses and colour assignments.
// No sentence, query, account or learning record is sent to the dictionary.
export const palette = [
  '#FF716E', '#FFA452', '#FFE264', '#68F4A3', '#59BEFF',
  '#969EFF', '#D495FF', '#FF86C6', '#BFC8DA', '#D9A52B',
];
const url = 'https://malbit-approved-feed.lastingginger34.chatgpt.site/v1/current.json';
const cache = 'malbit.approved.v1';
type Entry = { hun: string; grade: number; color: string };
type Snapshot = { schema: 1; version: number; entries: Record<string, Entry> };
let current: Snapshot = { schema: 1, version: -1, entries: {} };
const listeners = new Set<() => void>();
export function subscribeFeed(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export const feedVersion = () => current.version;
const variants: Record<string, string> = { 牀: '床', 為: '爲', 敎: '教', 强: '強', 眞: '真' };
export function approved(sound: string, root: string): Entry | undefined {
  if (!root) return;
  const hanja = root.normalize('NFC');
  return current.entries[sound + hanja] ?? current.entries[sound + variants[hanja]];
}
function valid(data: Snapshot) {
  return data?.schema === 1 && Number.isSafeInteger(data.version) && data.version >= 0 &&
    data.entries && typeof data.entries === 'object' && !Array.isArray(data.entries) &&
    Object.entries(data.entries).every(([key, v]) =>
      /^[가-힣][㐀-䶿一-鿿]$/.test(key) && typeof v?.hun === 'string' &&
      /^[가-힣 ·]{1,36}$/.test(v.hun) && /[가-힣]/.test(v.hun) && Number.isInteger(v.grade) &&
      v.grade >= 1 && v.grade <= 10 && palette[v.grade - 1] === v.color);
}
let pending = false;
export async function refreshFeed() {
  if (pending) return;
  pending = true;
  try {
    // A single GET checks the saved version and carries data only on a change.
    const endpoint = current.version < 0 ? url : url + '?since=' + current.version;
    const response = await fetch(endpoint, {
      credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok || response.status === 204) return;
    const next: Snapshot = await response.json();
    if (!valid(next) || next.version <= current.version) return;
    // Replace the complete snapshot so withdrawn approvals also disappear.
    current = next;
    try { localStorage.setItem(cache, JSON.stringify(next)); } catch { /* private browsing */ }
    listeners.forEach(notify => notify());
  } catch { /* Offline or incomplete response. Keep the last valid snapshot. */ }
  finally { pending = false; }
}
// Once per page load. Focus, visibility and online events never interrupt a lesson.
let startup: Promise<void> | undefined;
export function startFeed() {
  if (startup) return startup;
  try {
    const saved = JSON.parse(localStorage.getItem(cache) ?? 'null');
    if (valid(saved) && saved.version > current.version) current = saved;
  } catch { /* Use the original lesson until the first successful download. */ }
  startup = refreshFeed();
  return startup;
}
