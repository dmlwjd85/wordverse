import { railWords } from './railWords';
import { starMap } from '../skyMap';
import { dictionaryEntries, publishedHun } from '../malbitFeed';
import { colors, meaningsFor } from '../lexicon';
import { plans } from './plans';
import { themeFor } from './theme';
import { rideOr } from './attractions';
import { landscape, location, type Place } from './course';
import { ticketIndex } from './rideTicket';

export function objectPlace(p: (typeof plans)[number]): Place {
  return {
    key: 'item:' + p.id,
    name: p.title,
    art: p.art,
    color: '#ffe58f',
    land: location(p.id, p.title),
    model: p.kit ? p.id : undefined,
  };
}
// A visitor rides a read-only scene, without unlocking any of its stars or kits.
// Build only when entering the plaza, never on the free-flight render path.
export function visitorCatalog() {
  const byKey = new Map<string, Place>();
  const put = (p: Place) => byKey.set(p.key, p);
  for (const p of plans) put(objectPlace(p));
  const add = (char: string, root: string, gloss: string, rank: number, id = '') => {
    const key = 'star:' + char + root + (id ? '/' + id : '');
    put({
      key,
      char,
      name: gloss + ' ' + char,
      color: colors[rank],
      art: rideOr(gloss, char).art,
      land: landscape(themeFor(gloss), gloss),
    });
  };
  for (const [key, e] of dictionaryEntries())
    add(key[0], key[1], publishedHun(key[0], key[1]) ?? e.hun, e.grade - 1);
  for (const char of starMap.letters) {
    const seen = new Set<string>();
    for (const s of meaningsFor(char)) {
      const root = s.root || s.id;
      add(char, root, s.displayGloss, s.rank, seen.has(root) ? s.id : '');
      seen.add(root);
    }
  }
  for (const p of railWords(byKey.values())) put(p);
  return { byKey, index: ticketIndex(byKey.values()) };
}
