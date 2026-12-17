import chapters from './teenYear.json';

export const teenDays = chapters.flatMap(({ title, lessons }, chapter) =>
  lessons.map(([word, roots, meaning]) => ({
    title,
    chapter,
    word,
    roots,
    meaning,
    key: word + '/' + roots,
  })),
);
export const teenChapters = chapters.map(({ title }, i) => ({
  title,
  start: teenDays.findIndex((day) => day.chapter === i),
  length: chapters[i].lessons.length,
}));
export type Concept = (typeof teenDays)[number];
export type TeenRecord = { teenV1?: Record<string, number> };
export const teenSteps = 4;

// Only a contiguous prefix of correctly completed questions counts. A key
// follows the concept through colour changes and offline journal merges.
export function teenRecord(...snapshots: unknown[]): TeenRecord {
  const teenV1: Record<string, number> = {};
  for (const raw of snapshots) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    for (const { key } of teenDays) {
      const n = (raw as Record<string, unknown>)[key];
      if (typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= teenSteps)
        teenV1[key] = Math.max(n, teenV1[key] ?? 0);
    }
  }
  return Object.keys(teenV1).length ? { teenV1 } : {};
}
export function teenStatus(log: TeenRecord) {
  const steps = teenDays.map((t) => log.teenV1?.[t.key] ?? 0);
  const first = steps.findIndex((n) => n !== teenSteps);
  return { steps, completed: first < 0 ? steps.length : first, next: first, finished: first < 0 };
}

// The first two slots introduce the new concept. The others recall it
// after a day, a week and (on alternating days) a month.
export function teenDrill(day: number, slot: number) {
  const age =
    slot < 2 ? 0 : slot === 2 ? Math.min(1, day) : day >= 30 && day % 2 === 0 ? 30 : day >= 7 ? 7 : 0;
  const index = day - age;
  const target = teenDays[index];
  const { start, length } = teenChapters[target.chapter];
  const other = [4, 11, 17].map((delta) => teenDays[start + ((index - start + delta) % length)]);
  const mode = slot === 0 ? 'word' : slot === 1 ? 'sound' : slot === 2 ? 'meaning' : 'spell';
  return { target, other, age, mode };
}
