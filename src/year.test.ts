import { it, expect } from 'vitest';
import { loadDay, chapters, days, regions, readLog, nextDay } from './expedition';
import { lessonText, reading } from './lesson';
import { exportLetters } from './bookExport';
import { words } from './words';
import { feedVersion } from './malbitFeed';
import { analyze, wordRanks } from './lexicon';

const full = await Promise.all(days.map((_, i) => loadDay(i)));
it('열두 편지와 365일의 장면을 빠짐없이 연결한다', () => {
  expect(chapters.map((c) => c.end - c.start)).toEqual([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
  expect(
    chapters.flatMap((c) => regions.slice(c.region, c.limit).flatMap((r) => days.slice(r.start, r.end))),
  ).toEqual(days);
  expect(regions.every((r) => !r.title.includes('['))).toBe(true);
  expect(new Set(full.map((d) => d.line)).size).toBe(365);
  expect(new Set(full.map((d) => d.missions.map((m) => m.target).join(','))).size).toBe(365);
  expect(full.flatMap((d) => d.missions)).toHaveLength(2190);
  const log = readLog(JSON.stringify({ steps: Array(30).fill(6), last: 29, below: true }));
  expect(nextDay(log)).toBe(30);
  log.last = 364;
  log.steps[364] = 4;
  expect(nextDay(readLog(JSON.stringify(log)))).toBe(364);
  for (const [i, d] of full.entries()) {
    expect(d.id).toBe(i + 1);
    expect(d.name).not.toMatch(/[\[\]]/);
    expect(lessonText(d.line).text).not.toMatch(/[\[\]]/);
    if (i >= 30) expect(d.missions[0].scene).toBe(d.line);
    for (const m of d.missions) {
      const labels = m.choices.map((c) => lessonText(c).text);
      expect(new Set(labels).size, d.id + '일 ' + m.ask).toBe(labels.length);
    }
  }
});
it('동음이의어와 손바닥 위 한 글자도 정확한 뜻과 색으로 내보낸다', async () => {
  const result = await exportLetters();
  expect(result.dictionaryVersion).toBe(feedVersion());
  const pages = result.chapters.flatMap((c) => c.pages);
  expect(pages).toHaveLength(365);
  expect(pages.slice(30).every((p) => p.review.length > 0)).toBe(true);
  for (const row of result.dictionary) {
    expect(row.word.length).toBe(row.hanja.length);
    expect(row.colors, row.entryId).toEqual(wordRanks(row.word, row.hanja));
    if (row.word.length === 2) expect(row.lessons.length, row.key).toBeGreaterThanOrEqual(2);
  }
  expect(result.dictionary.filter((e) => e.word.length === 2)).toHaveLength(words.length);
  for (const p of pages)
    for (const m of p.marks) {
      expect(p.text.slice(m.from, m.end)).toBe(m.word);
      expect(m.colors).toHaveLength(m.word.length);
      if (p.day > 30 && m.word.length === 2) expect(m.lessonDay, p.day + ' ' + m.word).toBeTruthy();
    }
  expect(pages[97].marks[0].hanja).toBe('謝過');
  expect(pages[98].marks[0].hanja).toBe('沙果');
  expect(pages[182].marks[0].hanja).toBe('首都');
  expect(pages[183].marks[0].hanja).toBe('水道');
  expect(pages[319].marks[0].colors).toEqual([1]);
  expect(pages[326].marks[0].colors).toEqual([9]);
  expect(JSON.stringify(result)).not.toMatch(/malbit:|wordverseV1|@picbook/);
});
it('사과, 수도의 뜻을 말에 따라 고른다', () => {
  for (const [text, ref] of [
    ['빨간 사과를 먹어', '사과/모래'],
    ['사과 좀 해 줄래?', '사과/사과하다'],
    ['한국의 수도는 서울이야', '수도/머리'],
    ['부엌의 수도를 틀어', '수도/물'],
  ]) {
    expect(analyze(text).find((h) => h.word === ref.split('/')[0])?.tones).toEqual(reading(ref));
  }
});
