import { malbitKey } from '../malbitKeys';
import { terms } from './drawings';
import type { Plan } from './plans';

export type Destination = { id: string; char: string; pair: string; key: string; index: number; loaded: boolean };
type Port = { root: string };

// Each plan has its own crate. Repeated materials share a slot only for the exact same root.
// The crate is a record of a flight, never a substitute for completing a lesson or experiment.
export function manifest(
  plan: Plan,
  available: ReadonlyMap<string, readonly Port[]>,
  saved: unknown,
  learned: ReadonlySet<string>,
) {
  const cargo = new Set(Array.isArray(saved) ? saved : []);
  const slots = new Map<string, Destination>();
  const keys = [...plan.needs].sort((a, b) => Number(learned.has(b)) - Number(learned.has(a)));
  for (const key of keys) {
    const chars = key.split('/')[0],
      roots = Array.from(terms[key]?.[0] ?? '');
    if (chars.length !== roots.length) continue;
    roots.forEach((root, i) => {
      const char = chars[i],
        pair = malbitKey(char, root),
        id = plan.id + '.' + pair;
      if (slots.has(id) || !/\p{Script=Han}/u.test(root)) return;
      const index = available.get(char)?.findIndex((m) => malbitKey(char, m.root) === pair) ?? -1;
      slots.set(id, { id, key, char, pair, index, loaded: cargo.has(id) });
    });
  }
  return [...slots.values()];
}
export function nextLoad(list: Destination[], here?: string) {
  const pending = list.filter((t) => !t.loaded && t.index >= 0);
  return pending.find((t) => t.char !== here) ?? pending[0];
}
