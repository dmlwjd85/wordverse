import { teenRecord } from './teenSchedule';
import { readParentLetter, type ParentLetter } from './parentLetter';
import { nameRecord, planetRecord } from './planetStory';
import { albumRecord, editionRecord, favoriteRecord, replyRecord } from './planetReply';
import { replyDays } from './replyStats';
import { insights } from './insights';
import { friendDays } from './friendVisits';
import { mergeJourney, readJourney, writeJourney } from './journey';
import { transferHistory } from './transfer';
import { koreaDay } from './studyVisits';
import { adultRecord, cultureRecord } from './adultProgress';
import { generalRecord } from './generalTerms';
import { coinField, coinsLeft } from './coins';
import { extras, words } from './words';
import { readLog, type Log } from './expedition';
import { findSense, first, senses } from './lexicon';

export type Discovery = { found: string[]; rare: boolean; current: string; loop: boolean };
export type Journal = {
  afterReset?: true;
  treasures: string[];
  week: Log;
  stars: Discovery;
  updatedAt: number;
};
export type Child = { balance?: number; id: string; name: string; planet: number; createdAt: number; book: Journal; parentLetter?: ParentLetter };
export type Family = { parent: string; children: Child[]; sharedCoins: number };
export type Profile = Pick<Child, 'name' | 'planet'>;

const validTreasures = new Set(words.filter((w) => extras.has(w[0])).map((w) => w[0] + '/' + w[1]));
const validStars = new Set(senses.map((s) => s.id));
const keys = {
  treasures: 'malbit:treasures:1',
  stars: 'malbit:discovery:v1',
  week: 'malbit:week:1',
  linked: 'malbit:guest-linked:1',
  updated: 'malbit:guest-updated:1',
};
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const time = (value: unknown) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= 8640000000000000
    ? value
    : 0;
function parse(text: string | null) {
  try {
    return JSON.parse(text ?? 'null') as unknown;
  } catch {
    return null;
  }
}

export function journal(data?: unknown): Journal {
  const src = object(data),
    stars = object(src.stars);
  const found = Array.isArray(stars.found) ? stars.found.filter((id) => validStars.has(id)) : [];
  if (stars.rare === true) found.push('수나무');
  const ids = new Set<string>([first.id, ...found]);
  const current = typeof stars.current === 'string' ? findSense(stars.current).id : first.id;
  return {
    ...(src.afterReset === true ? { afterReset: true as const } : {}),
    treasures: Array.isArray(src.treasures)
      ? [...new Set<string>(src.treasures.filter((key) => validTreasures.has(key)))]
      : [],
    week: readLog(JSON.stringify(src.week ?? null)),
    stars: {
      found: Array.from(ids),
      rare: ids.has('수나무'),
      current: ids.has(current) ? current : first.id,
      loop: stars.loop === true,
    },
    updatedAt: time(src.updatedAt),
  };
}

// Never replace a completed day with an older device's partial progress.
export function combine(left: Journal, right: Journal): Journal {
  // A pre-reset offline queue must never reintroduce previously earned stars.
  if (!!left.afterReset !== !!right.afterReset) return journal(left.afterReset ? left : right);
  const latest = left.updatedAt > right.updatedAt ? left : right;
  const day100Word = [left.week.day100Word, right.week.day100Word].includes('귀가')
    ? '귀가'
    : (left.week.day100Word ?? right.week.day100Word);
  const firstDay =
    left.week.steps[0] === right.week.steps[0]
      ? latest
      : left.week.steps[0] > right.week.steps[0]
        ? left
        : right;
  const steps = left.week.steps.map((n, i) => {
    if (i === 0 && n === 1 && right.week.steps[0] === 1 && left.week.below !== right.week.below)
      return 2;
    return Math.max(n, right.week.steps[i]);
  });
  return {
    ...(latest.afterReset ? { afterReset: true as const } : {}),
    treasures: Array.from(new Set([...left.treasures, ...right.treasures])),
    week: {
      steps,
      last: latest.week.last,
      ...(latest.week.retry?.length ? { retry: [...latest.week.retry] } : {}),
      below: firstDay.week.below,
      ...(day100Word ? { day100Word } : {}),
      ...planetRecord(steps, left.week.planetV1, right.week.planetV1),
      ...replyRecord(steps, koreaDay(), left.week.repliesV1, right.week.repliesV1),
      ...albumRecord(steps, koreaDay(), left.week.albumV1, right.week.albumV1, left.week.repliesV1, right.week.repliesV1),
      ...editionRecord(steps, left.week.editionV1, right.week.editionV1),
      ...favoriteRecord(steps,koreaDay(),left.week.favoriteV1,right.week.favoriteV1),
      ...nameRecord(steps, left.week.planetName, right.week.planetName),
      ...teenRecord(left.week.teenV1, right.week.teenV1),
      ...adultRecord(left.week.adultV1, right.week.adultV1),
      ...cultureRecord(left.week.cultureV1, right.week.cultureV1),
      ...insights(left.week, right.week),
      ...generalRecord([...(left.week.general ?? []), ...(right.week.general ?? [])]),
    },
    stars: {
      found: Array.from(new Set([...left.stars.found, ...right.stars.found])),
      rare: left.stars.rare || right.stars.rare,
      current: latest.stars.current,
      loop: left.stars.loop || right.stars.loop,
    },
    updatedAt: latest.updatedAt,
  };
}

export function completed(book: Journal) {
  return book.week.steps.reduce((sum, n) => sum + n, 0);
}
export function hasProgress(book: Journal) {
  return (
    completed(book) > 0 ||
    book.stars.found.length > 1 ||
    book.stars.loop ||
    book.treasures.length > 0 ||
    !!book.week.openedV1?.length ||
    !!book.week.contextV1 ||
    !!book.week.echoV1 ||
    !!book.week.piecesV1 ||
    !!book.week.cultureV1 ||
    !!book.week.retry?.length ||
    !!book.week.teenV1 ||
    !!book.week.adultV1 ||
    !!book.week.general?.length
  );
}
// Only the explicit consent path imports guest work into a reset profile.
// Normal background sync still rejects an older, pre-reset outbox.
export function mergeGuest(account: Journal, device: Journal) {
  const local = journal(device);
  delete local.week.replyDaysV1;
  delete local.week.trailV1;
  delete local.week.answerDaysV1;
  delete local.week.probesV1;
  if (account.afterReset) local.afterReset = true;
  const merged = combine(account, local);
  const retry = new Set([...(account.week.retry ?? []), ...(device.week.retry ?? [])]);
  if (retry.size) merged.week.retry = [...retry];
  return merged;
}

export function guestBook() {
  try {
    return journal({
      updatedAt: time(Number(localStorage.getItem(keys.updated))),
      treasures: parse(localStorage.getItem(keys.treasures)),
      week: parse(localStorage.getItem(keys.week)),
      stars: parse(localStorage.getItem(keys.stars)),
    });
  } catch {
    return journal();
  }
}
// Never put a child's name or an account identifier in shared browser storage.
// Keep the original progress, including the 100+ lock, after a successful import.
export function guestToMerge() {
  try {
    if (localStorage.getItem(keys.linked)) return;
  } catch {
    return;
  }
  const book = guestBook();
  return hasProgress(book) ? book : undefined;
}
export function markGuestLinked(snapshot: Journal) {
  try {
    if (JSON.stringify(guestBook()) === JSON.stringify(snapshot))
      localStorage.setItem(keys.linked, '1');
  } catch {
    /* No change to the server-side result. */
  }
}
export function saveGuest(book: Journal) {
  try {
    if (localStorage.getItem(keys.linked)) {
      const previous = guestBook();
      // Merely browsing an already linked universe must not offer it to a sibling.
      const progress = (b: Journal) =>
        JSON.stringify({
          ...b,
          updatedAt: 0,
          stars: { ...b.stars, current: '' },
          week: { ...b.week, last: 0 },
        });
      if (progress(previous) === progress(journal(book))) return;
    }
    localStorage.setItem(keys.treasures, JSON.stringify(book.treasures));
    localStorage.setItem(keys.week, JSON.stringify(book.week));
    localStorage.setItem(keys.stars, JSON.stringify(book.stars));
    localStorage.setItem(keys.updated, String(time(book.updatedAt)));
    localStorage.removeItem(keys.linked);
  } catch {
    /* A private window may only have in-memory progress. */
  }
}

export const cleanName = (value: string) => value.normalize('NFC').trim().replace(/\s+/gu, ' ');
export const validName = (name: string) =>
  name.length >= 1 && [...name].length <= 10 && !/[\p{Cc}\p{Cf}]/u.test(name);
export const validPlanet = (planet: unknown): planet is number =>
  typeof planet === 'number' && Number.isInteger(planet) && planet >= 0 && planet < 7;
export const validId = (id: string) => /^[a-f0-9]{32}$/.test(id);

// Older tabs replace the entire lesson book. Keep decorations alongside it,
// scoped to the same child and the same pre/post-reset generation.
export function cloudJournal(book: Journal) {
  const { probesV1, trailV1, answerDaysV1, planetV1, planetName, appDaysV1, studyStartV1, friendDaysV1, repliesV1, replyDaysV1, albumV1, editionV1, favoriteV1, ...week } = book.week;
  const transferV1=probesV1?.length?{source:book.afterReset?'bookV2':'book',probesV1}:undefined;
  const journeyV1 = writeJourney({trailV1,answerDaysV1},book.afterReset?'bookV2':'book');
  const keepsakesV1 = albumV1 || editionV1 || favoriteV1 ? {
    source: book.afterReset ? 'bookV2' : 'book',
    ...(albumV1 ? {albumV1} : {}),
    ...(editionV1 ? {editionV1} : {}),
    ...(favoriteV1 ? {favoriteV1} : {}),
  } : undefined;
  const mailV1 = repliesV1 || replyDaysV1 ? {
    source: book.afterReset ? 'bookV2' : 'book',
    ...(repliesV1 ? {repliesV1} : {}),
    ...(replyDaysV1 ? {replyDaysV1} : {}),
  } : undefined;
  const returnsV1 = appDaysV1 || studyStartV1 || friendDaysV1 ? {
    source: book.afterReset ? 'bookV2' : 'book',
    ...(friendDaysV1 ? {friendDaysV1} : {}),
    ...(appDaysV1 ? {appDaysV1} : {}),
    ...(studyStartV1 ? {studyStartV1} : {}),
  } : undefined;
  const worldV1 = planetV1 || planetName ? {
    source: book.afterReset ? 'bookV2' : 'book',
    ...(planetV1 ? {planetV1} : {}),
    ...(planetName ? {planetName} : {}),
  } : undefined;
  return { book: { ...book, week }, ...(transferV1 ? {transferV1} : {}), ...(journeyV1 ? {journeyV1} : {}), ...(keepsakesV1 ? {keepsakesV1} : {}), ...(worldV1 ? {worldV1} : {}), ...(returnsV1 ? {returnsV1} : {}), ...(mailV1 ? {mailV1} : {}) };
}

function readChild(child: Record<string, unknown>) {
  const source = Object.hasOwn(child,'bookV2') ? 'bookV2' : 'book';
  const result = journal(child[source]);
  if (source === 'bookV2') result.afterReset = true;
  const extra=object(child.transferV1);
  if(extra.source===source) Object.assign(result.week,transferHistory(koreaDay(),result.week,extra));
  const journey = object(child.journeyV1);
  if (journey.source === source)
    Object.assign(result.week,mergeJourney(koreaDay(),result.week,readJourney(journey)));
  const mail = object(child.mailV1);
  const keepsakes = object(child.keepsakesV1);
  const archive = keepsakes.source === source ? keepsakes : {};
  Object.assign(result.week,
    albumRecord(result.week.steps,koreaDay(),result.week.albumV1,archive.albumV1,mail.source===source ? mail.repliesV1 : undefined),
    editionRecord(result.week.steps,result.week.editionV1,archive.editionV1),
    favoriteRecord(result.week.steps,koreaDay(),result.week.favoriteV1,archive.favoriteV1));
  if (mail.source === source) {
    const week = result.week;
    Object.assign(week, replyRecord(week.steps,koreaDay(),week.repliesV1,mail.repliesV1),
      replyDays(koreaDay(),week.replyDaysV1,mail.replyDaysV1));
  }
  const visits = object(child.returnsV1);
  if (visits.source === source) {
    const {appDaysV1, studyStartV1} = visits;
    Object.assign(result.week, insights(result.week, {
      ...friendDays(koreaDay(), visits.friendDaysV1),
      appDaysV1: Array.isArray(appDaysV1) ? appDaysV1 : [],
      studyStartV1: Array.isArray(studyStartV1) ? studyStartV1 : [],
    }));
  }
  const world = object(child.worldV1);
  if (world.source === source) {
    const week = result.week;
    Object.assign(week,
      planetRecord(week.steps, week.planetV1, world.planetV1),
      nameRecord(week.steps, week.planetName, world.planetName));
  }
  return result;
}

export function parseFamily(data: unknown): Family {
  const user = object(data),
    profiles = object(user.wordverseV1);
  const children: Child[] = [];
  for (const [id, value] of Object.entries(profiles)) {
    const child = object(value);
    if (
      !validId(id) ||
      typeof child.name !== 'string' ||
      !validName(child.name) ||
      !validPlanet(child.planet)
    )
      continue;
    const book=readChild(child);
    const parentLetter=readParentLetter(child.parentLetterV1,book.afterReset?'bookV2':'book',book.week.steps);
    children.push({
      id,
      name: child.name,
      planet: child.planet,
      createdAt: time(child.createdAt),
      balance: coinsLeft(child[coinField]),
      book,...(parentLetter?{parentLetter}:{}),
    });
  }
  children.sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
  return {
    parent: typeof user.nickname === 'string' ? user.nickname.slice(0, 24) : '픽쳐북',
    children,
    sharedCoins: coinsLeft(user[coinField]),
  };
}

export function loginEmail(raw: string) {
  const id = raw.trim().toLowerCase();
  return /^[a-z0-9]{4,16}$/.test(id) ? id + '@picbook.example.com' : null;
}
