import { buildSchedule, type RegionFile } from './schedule.ts';
export type Page = {
  id: number;
  line: string;
  name?: string;
  speak?: string;
  targets?: string[];
};
export type Letter = {
  title: string;
  start: number;
  parts: { name: string; start: number }[];
  days: Page[];
};

// The first 30 lessons have their own authored questions and permanent answer order.
// One chapter per calendar month. The map groups pages by story, not by data file.
export function yearIndex(original: RegionFile[], letters: Letter[]) {
  const saved = original.flatMap((pack) => pack.days);
  const groups: RegionFile[] = [];
  const lengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (saved.length !== 30 || letters.length !== 12)
    throw Error('기존 30일과 열두 편지를 확인해 주세요.');
  let cursor = 0;
  const chapters = letters.map(({ title, start, parts, days }, month) => {
    if (days.length !== lengths[month] || start !== cursor + 1 || parts[0]?.start !== start)
      throw Error('편지의 첫날과 마지막 날을 확인해 주세요. ' + title);
    const region = groups.length;
    for (const [i, part] of parts.entries()) {
      const end = parts[i + 1]?.start ?? start + days.length;
      groups.push({
        title: part.name,
        days: days.slice(part.start - start, end - start).map((page) => {
          if (page.id !== ++cursor || !page.line)
            throw Error('원고의 일차를 확인해 주세요. ' + page.id);
          if (page.id <= saved.length) return saved[page.id - 1];
          if (!page.name || !page.speak || !page.targets) throw Error('수업 누락 ' + page.id);
          return {
            id: page.id,
            name: page.name,
            missions: page.targets.map((target) => ({ target })),
          };
        }),
      });
    }
    return { title, start: start - 1, end: cursor, region, limit: groups.length };
  });
  const schedule = buildSchedule(groups);
  if (schedule.days.length !== 365) throw Error('탐험 일차를 확인해 주세요.');
  // Store only the answer keys so older journals can recover their learned
  // meanings from per-day steps without loading every question or illustration.
  const targets = groups.flatMap((group) =>
    group.days.map((day) => day.missions.map((m) => m.target)),
  );
  return { ...schedule, chapters, targets };
}
