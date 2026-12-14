// Public days have permanent one-based IDs. The saved array uses id - 1,
// so a new region can be appended without renumbering an existing child's progress.
type Summary = { id: number; name: string; missions: { target: string }[] };
export type RegionFile = { title: string; days: Summary[] };
export function buildSchedule(packs: RegionFile[]) {
  const days: { name: string; count: number; region: number; offset: number }[] = [];
  const firstLesson: Record<string, number> = {};
  const regions = packs.map(({ title, days: items }, region) => {
    if (!title || !items.length || items.length > 8) throw Error('탐험 지역은 1~8일로 구성해 주세요.');
    const start = days.length;
    for (const [offset, d] of items.entries()) {
      if (d.id !== days.length + 1 || !d.name || d.missions.length !== 6)
        throw Error('일차와 여섯 장면을 확인해 주세요. ' + d.id);
      days.push({ name: d.name, count: d.missions.length, region, offset });
      for (const m of d.missions) firstLesson[m.target] ??= d.id - 1;
    }
    return { title, start, end: days.length };
  });
  if (!days.length) throw Error('탐험 지역이 비어 있어요.');
  return { days, regions, firstLesson };
}
export const regionsPerPage = 5;
export function regionPage(region: number, length: number) {
  const start = Math.floor(region / regionsPerPage) * regionsPerPage;
  return { start, end: Math.min(start + regionsPerPage, length) };
}
