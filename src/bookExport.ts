import { feedVersion } from './malbitFeed';
import { compounds } from './compounds';
// Only public editorial content. No account, profile, typed text or child progress.
import { chapters, days, loadDay } from './expedition';
import { lessonText, reading } from './lesson';
import { colors } from './lexicon';
import glossary from './glossary.json';

const additional: Record<string, string[]> = {
  가로수: ['街路樹', '길을 따라 심은 나무'],
  과수원: ['果樹園', '과일나무를 가꾸는 곳'],
  수목원: ['樹木園', '여러 나무를 가꾸고 살펴보는 곳'],
  상록수: ['常綠樹', '사계절 잎이 푸른 나무'],
  '수/물': ['水', '물'],
  '수/나무': ['樹', '나무'],
  '상/위': ['上', '위'],
  '석/돌': ['石', '돌'],
  '광/빛': ['光', '빛'],
};
export async function exportLetters() {
  const all = await Promise.all(days.map((_, i) => loadDay(i)));
  const entries: Record<string, string[]> = { ...glossary, ...additional };
  for (const [key, [hanja, meaning]] of Object.entries(compounds)) entries[key] = [hanja, meaning];
  const seen = new Map<string, number[]>();
  const appearances = new Map<string, number[]>();
  const record = (list: Map<string, number[]>, key: string, day: number) => {
    if (!list.has(key)) list.set(key, []);
    const tracked = list.get(key)!;
    if (tracked.at(-1) !== day) tracked.push(day);
  };
  const describe = (key: string) => {
    const [hanja, meaning] = entries[key];
    const word = key.split('/')[0];
    return { entryId: word + '-' + hanja, word, hanja, meaning, colors: reading(key) };
  };
  const pages = all.map(({ id, line, missions, name }) => {
    const { text, hits } = lessonText(line);
    const targets = [...new Set(missions.map((m) => m.target))];
    const review = targets.filter((k) => seen.has(k));
    targets.forEach((k) => record(seen, k, id));
    const marks = Array.from(line.matchAll(/\[([^\]]+)\]/g), ([, key], i) => {
      const { at, word } = hits[i];
      record(appearances, key, id);
      const base = compounds[key]?.[2];
      const matched = seen.get(base || key) ?? [];
      if (base) record(appearances, base, id);
      return {
        ...describe(key),
        ...(base ? { derivedFrom: describe(base).entryId } : {}),
        from: at,
        end: at + word.length,
        lessonDay: matched.at(-1) ?? null,
        previousLesson: matched.findLast((d) => d < id) ?? null,
      };
    });
    return {
      day: id,
      name,
      text,
      marks,
      targets: targets.map((k) => describe(k).entryId),
      review: review.map((k) => describe(k).entryId),
    };
  });
  const dictionary = Object.keys(entries).map((k) => ({
    ...describe(k),
    key: k,
    lessons: seen.get(compounds[k]?.[2] || k) ?? [],
    inStory: appearances.get(k) ?? [],
  }));
  return {
    version: 'wordverse-picbook-1',
    title: '말빛 우주와 열두 개의 편지',
    dictionaryVersion: feedVersion(),
    palette: colors,
    colorIndexBase: 0,
    offsetUnit: 'UTF-16',
    endExclusive: true,
    notes:
      '말빛 표준 사전의 음과 한자별 1~10단계를 0~9로 기록합니다. 표시한 학습어에만 색을 적용하고 조사와 어미는 원문대로 둡니다. review는 수업 순서에 따른 복습입니다.',
    afterword:
      '책을 펼친 아이가 ‘수평선’에서 손을 멈췄어. 첫날 돛단배 옆에서 들렸던 물소리가 찰랑였어. “여기에도 네가 있네.”',
    dictionary,
    chapters: chapters.map((c, i) => ({
      chapter: i + 1,
      title: c.title,
      pages: pages.slice(c.start, c.end),
    })),
  };
}
