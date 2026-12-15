import { expect, it } from 'vitest';
import { courseAccess } from './access';
import { entriesFor } from './allMeanings';
import { lookup } from './dictionary';
import { days, earnedFrom, loadDay, nextMilestone, readLog, totalStars } from './expedition';
import { questionsFor } from './general';
import { groups, conceptKey } from './generalTerms';
import { combine, journal } from './journal';
import { first, parts } from './lexicon';
import { dictionaryEntries, approved } from './malbitFeed';
import { routesFrom } from './universe';

const logAt = (steps: number[], below = false) => readLog(JSON.stringify({ steps, below }));

it('방문 기록이나 잘못된 정답 수로 별이 생기지 않는다', () => {
  const old = journal({ stars: { found: ['수물', '수나무', '상위'], rare: true } });
  expect(earnedFrom(old.week).stars.size).toBe(0);
  expect(earnedFrom(logAt([7, -2, 0.5])).letters.size).toBe(0);
});

it('첫 갈림길에서 배운 뜻과 연결만 보이고 복습에는 중복이 없다', () => {
  const a = earnedFrom(logAt([1]));
  const b = earnedFrom(logAt([1], true));
  expect([...a.stars].map((s) => s.id)).toEqual(['수물', '상위']);
  expect([...b.stars].map((s) => s.id)).toEqual(['수물', '중속']);
  expect(routesFrom(first, undefined, a.rows).map((r) => r.word[0])).toEqual(['수상']);
  expect(routesFrom(first, undefined, b.rows).map((r) => r.word[0])).toEqual(['수중']);
  expect(earnedFrom(logAt([4])).stars).toEqual(earnedFrom(logAt([3])).stars);
  const merged = combine(journal({ week: logAt([1]) }), journal({ week: logAt([1], true) }));
  expect(earnedFrom(merged.week).letters).toEqual(new Set(['수', '상', '중']));
});

it('365일 누적 별은 실제 정답에 등장한 뜻과 일치한다', async () => {
  const log = readLog(null);
  const expected = new Set<string>();
  for (const [i, d] of days.entries()) {
    const day = await loadDay(i);
    for (const m of day.missions) for (const s of m.stars) expected.add(s.id);
    log.steps[i] = d.count;
    const got = earnedFrom(log);
    expect(new Set([...got.stars].map((s) => s.id))).toEqual(expected);
    if (i === 19) expect(got.stars.size).toBe(108);
  }
  const full = earnedFrom(log);
  expect(full.stars.size).toBe(totalStars);
  expect([...full.rows].every((row) => parts(row).every((s) => full.stars.has(s)))).toBe(true);
  expect(nextMilestone(4)).toBe(5);
  expect(nextMilestone(5)).toBe(10);
  expect(nextMilestone(totalStars)).toBeUndefined();
});

it('모든 수업의 마지막 정답이 있어야 일반인 단계가 열린다', () => {
  const log = logAt(days.map((d) => d.count));
  for (const access of ['sequential', 'existing', 'master'] as const) {
    expect(courseAccess(access, log).generalUnlocked).toBe(true);
    for (const index of [0, 240, 364]) {
      log.steps[index]--;
      expect(courseAccess(access, log).generalUnlocked).toBe(false);
      log.steps[index]++;
    }
  }
});

it('완주 후 같은 금빛이라도 각각의 뜻이 한 번씩 목록에 나온다', () => {
  const all = dictionaryEntries().map(([k]) => k);
  const sounds = new Set(all.map((k) => k[0]));
  expect(entriesFor('초')).toHaveLength(24);
  expect(entriesFor('수').filter((e) => e.grade === 10)).toHaveLength(39);
  const listed = [...sounds].flatMap((ch) => entriesFor(ch).map((e) => e.key));
  expect(listed.sort()).toEqual(all.sort());
});

it('일반인 어휘의 문맥과 색을 검증하고 동음이의어의 정답을 따로 합친다', () => {
  const terms = groups.flatMap((_, i) => questionsFor(i).map((q) => q.target));
  expect(new Set(terms.map(conceptKey)).size).toBe(144);
  for (const term of terms) {
    expect(term.sentence.split('[' + term.word + ']')).toHaveLength(2);
    expect(term.word.length).toBe(term.roots.length);
    [...term.word].forEach((ch, i) => expect(approved(ch, term.roots[i]), term.word).toBeDefined());
    expect(lookup(term.word, true).cards.some((c) => c.roots === term.roots)).toBe(true);
  }
  const [a, b] = terms.filter((t) => t.word === '채권').map(conceptKey);
  const one = journal({ week: { steps: [], general: [a, a, 'unknown'] } });
  const two = journal({ week: { steps: [], general: [b, 0] } });
  expect(combine(one, two).week.general).toEqual([a, b]);
  expect(lookup('채권').cards).toHaveLength(0);
});

it('성인편은 과정별로 48개씩 문맥 구별, 빈칸, 사례 문제를 제공한다', () => {
  const expected = ['meaning', 'blank', 'case'];
  expect(groups).toHaveLength(9);
  groups.forEach((_, index) => {
    const questions = questionsFor(index);
    expect(questions).toHaveLength(16);
    for (const q of questions) {
      expect(q.mode).toEqual(expected[Math.floor(index / 3)]);
      expect(q.guide?.length).toBeGreaterThan(15);
      if (q.mode === 'case') {
        expect(q.target.caseText).toMatch(/\?$/);
        expect(q.alternative).toBeDefined();
        expect(new Set([q.target.word, q.other.word, q.alternative?.word]).size).toBe(3);
      } else if (q.mode === 'blank') {
        expect(q.target.word).not.toBe(q.other.word);
      } else expect(q.target.meaning).not.toBe(q.other.meaning);
    }
  });
});

it('기존 일반인 과정의 진도와 성인편의 새 정답은 같은 어휘장에서 합쳐진다', () => {
  const keys = groups.flatMap((_, i) => questionsFor(i).map((q) => conceptKey(q.target)));
  const old = journal({ week: { steps: days.map((d) => d.count), general: keys.slice(0, 48) } });
  expect(old.week.general).toHaveLength(48);
  expect(old.week.general).toContain('초안/草案');
  expect(old.week.general).toContain('자율/自律');
  expect(old.week.general).not.toContain('체결/締結');
  const newer = journal({ week: { steps: [], general: keys.slice(40) } });
  const joined = combine(old, newer);
  expect(joined.week.general).toEqual(keys);
  expect(readLog(JSON.stringify(joined.week))).toEqual(joined.week);
  expect(joined.week.steps).toEqual(old.week.steps);
});

it('100일 차 교정 전에 실제로 푼 귀가 문제의 별은 유지하고 새 기록은 동물로 구분한다', () => {
  const steps = Array(100).fill(6);
  const old = journal({ week: { steps } });
  const now = journal({ week: { steps, day100Word: '동물' } });
  expect(earnedFrom(old.week).stars.size).toBe(278);
  expect(earnedFrom(old.week).learned.has('귀가/돌아가다')).toBe(true);
  expect(earnedFrom(now.week).learned.has('귀가/돌아가다')).toBe(false);
  expect(earnedFrom(now.week).learned.has('동물/움직임')).toBe(true);
  expect(earnedFrom(combine(old, now).week).stars.size).toBe(278);
  expect(journal(combine(journal(), now)).week.day100Word).toBe('동물');
  steps[99] = 2;
  expect(journal({ week: { steps } }).week.day100Word).toBeUndefined();
});
