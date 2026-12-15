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

it('100일 차 토끼의 귀는 고유어로 두고 동물 문제와 편지 내보내기를 일치시킨다', async () => {
  const day = full[99];
  expect(day.line).toBe('토끼의 두 귀가 아래로 축 처졌어.');
  expect(day.missions[0].scene).toBe(day.line);
  expect(day.missions[2].target).toBe('동물/움직임');
  expect(day.missions.map((m) => m.word)).not.toContain('귀가');
  const page = (await exportLetters()).chapters[3].pages[9];
  expect(page.marks).toEqual([]);
  expect(page.targets).not.toContain('귀가-歸家');
  expect(page.targets).toContain('동물-動物');
  expect(full[127].missions[4].target).toBe('귀가/돌아가다');
});

it('365일 편지와 문제에서 직접 지정한 뜻과 자유 입력에서 확정한 뜻이 충돌하지 않는다', () => {
  const checked = new Set<string>();
  for (const day of full) {
    const fields = [
      day.line,
      day.speak,
      ...day.missions.flatMap((m) => [m.scene, m.ask, m.clue, m.discovery, ...m.choices]),
    ];
    for (const source of fields) {
      if (source !== day.line && checked.has(source)) continue;
      checked.add(source);
      const { text, hits } = lessonText(source);
      const found = analyze(text);
      // A lesson may mark part of a longer compound (수[증기]). 수도꼭지
      // deliberately has just the reviewed 수도 in print, no free-input hit.
      for (const h of hits) {
        if (h.word.length === 1 || (h.word === '수도' && text.startsWith('수도꼭지', h.at))) continue;
        const covered = found.some((m) => m.at <= h.at && m.at + m.word.length >= h.at + h.word.length);
        expect(covered, day.id + '일 ' + source).toBe(true);
      }
      for (const match of found) {
        if (!match.tones.length) continue;
        const annotation = hits.find((h) => h.at === match.at && h.word === match.word);
        if (source === day.line || annotation)
          expect(annotation?.tones, day.id + '일 ' + text).toEqual(match.tones);
      }
    }
  }
});
