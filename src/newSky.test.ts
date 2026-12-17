import { it, expect } from 'vitest';
import { constellationWords, skyWord } from './constellation';
import { days, earnedFrom, contextTarget, loadDay } from './expedition';
import { journal, combine, mergeGuest } from './journal';
import { rememberRoot, noteAttempt, solved, hintUsed, missed } from './insights';
import { reportFor } from './report';
import { approved } from './malbitFeed';
import { malbitKey } from './malbitKeys';
import { practiceFor } from './adultSchedule';
import { adultCalendar, adultMonths, conceptKey } from './generalTerms';
import { adultStatus, fullDay } from './adultProgress';
import { cultureMonths, cultureCalendar } from './culture';
import { lookup } from './dictionary';
import skyWords from './skyWords.json';

it('수상 두 뜻의 별자리가 섞이지 않고 낱말 선택과 학습 이력을 우선한다', () => {
  const water = skyWord('수상/물'),
    award = skyWord('수상/받다');
  const w = constellationWords('水', water, new Set(['수영/물']));
  const a = constellationWords('受', award);
  expect(w[0]).toBe(water);
  expect(w[1].word).toBe('수영');
  expect(a[0]).toBe(award);
  expect(a.some((x) => x.word === '수중')).toBe(false);
  expect(w.some((x) => x.word === '수신')).toBe(false);
  expect(constellationWords('教')).toEqual(constellationWords('敎'));
});
it('기본편 모든 낱말의 각 글자에는 한자가 같은 다른 낱말이 있다', () => {
  const log = journal().week;
  log.steps = days.map((d) => d.count);
  for (const key of earnedFrom(log).learned) {
    const item = skyWord(key);
    expect(item.roots.length, key).toBe(item.word.length);
    for (const root of item.roots) {
      const items = constellationWords(root, item);
      expect(items.length, key + root).toBeGreaterThan(1);
      expect(new Set(items.map((t) => t.word)).size).toBe(items.length);
      expect(
        items.every((t) => [...t.roots].map((r) => malbitKey('', r)).includes(malbitKey('', root))),
        key,
      ).toBe(true);
    }
  }
  for (const [word, roots, meaning] of skyWords) {
    expect(roots.length).toBe(word.length);
    expect(meaning).toBeTruthy();
    [...word].forEach((ch, i) => expect(approved(ch, roots[i]), word).toBeDefined());
  }
});
it('문장 차시가 실제 출제 순서와 맞고 예전 기록에 정답을 소급하지 않는다', async () => {
  const log = journal().week;
  log.steps = days.map((d) => d.count);
  expect(reportFor(log).records.length).toBe(0);
  for (let i = 0; i < days.length; i++) {
    const { missions } = await loadDay(i);
    expect(missions.filter((m) => m.sentence).map((m) => m.target)).toEqual([contextTarget(i)]);
    expect(missions[i < 30 ? 3 : 2].sentence).toBe(true);
    noteAttempt(log, i, solved);
  }
  expect(reportFor(log).independent).toBe(365);
});
it('한자는 중복을 없애고 단서, 오답, 정답은 기기와 가족 기록을 합쳐도 보존한다', () => {
  const device = journal(),
    saved = journal();
  device.week.steps[0] = 6;
  saved.week.steps[1] = 5;
  saved.week.steps[2] = 4;
  expect(rememberRoot(device.week, '水')).toBe(true);
  expect(rememberRoot(device.week, '水')).toBe(false);
  rememberRoot(saved.week, '水');
  rememberRoot(saved.week, '受');
  noteAttempt(device.week, 0, solved);
  noteAttempt(saved.week, 0, hintUsed);
  noteAttempt(device.week, 1, missed);
  noteAttempt(saved.week, 1, solved);
  noteAttempt(saved.week, 2, solved);
  const joined = journal(mergeGuest(saved, device));
  const report = reportFor(joined.week);
  expect(report.opened).toBe(2);
  expect(report.independent).toBe(1);
  expect(report.records.map((r) => [r.helped, r.retried])).toEqual([
    [false, false],
    [false, true],
    [true, false],
  ]);
  expect(reportFor(journal().week).opened).toBe(0);
  const bad = journal({
    week: { steps: [], openedV1: ['水', '수', '물 수', '水'], contextV1: { 365: 4, 2: -1, 1: 20 } },
  });
  expect(bad.week.openedV1).toEqual(['水']);
  expect(bad.week.contextV1).toBeUndefined();
});

it('교양 365일은 성인편과 다른 표제어이고 모든 예문과 음, 사전을 확인한다', () => {
  expect(cultureMonths.map((c) => c.length)).toEqual(adultMonths.map((c) => c.length));
  const existing = new Set(adultCalendar.map((t) => t.word));
  expect(new Set(cultureCalendar.map((t) => t.word)).size).toBe(365);
  expect(new Set(cultureCalendar.map((t) => t.sentence)).size).toBe(365);
  for (const t of cultureCalendar) {
    expect(existing.has(t.word), t.word).toBe(false);
    expect(t.sentence.split('[' + t.word + ']')).toHaveLength(2);
    expect(t.sentence.replace('[' + t.word + ']', '')).not.toContain(t.word);
    expect(t.word.length).toBe(t.roots.length);
    expect(lookup(t.word, true, true).cards.some((c) => c.roots === t.roots)).toBe(true);
    [...t.word].forEach((ch, i) => expect(approved(ch, t.roots[i]), t.word).toBeDefined());
  }
});
it('교양 2190개 문제의 정답은 하나이고 재출제는 앞선 차시에서 온다', () => {
  for (const [day, t] of cultureCalendar.entries()) {
    const list = practiceFor(day, cultureMonths);
    expect(list.map((q) => q.slot)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(list[0].target).toBe(t);
    expect(list[1].target).toBe(t);
    expect(new Set(list.map((q) => q.target)).size).toBe(5);
    if (day >= 90) expect(list.slice(2).map((q) => day - q.source)).toEqual([1, 7, 30, 90]);
    for (const q of list) {
      if (q.slot > 1) expect(q.source).toBeLessThan(day);
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(new Set(q.options.map((x) => x.label)).size).toBe(q.options.length);
      expect(q.options.filter((c) => c === q.answer)).toHaveLength(1);
      expect(q.answer.label).toBeTruthy();
      if (q.kind === 'link') {
        const ch = q.ask[1];
        const same = (word: string, roots: string) => malbitKey(ch, roots[word.indexOf(ch)]);
        expect(
          q.options.filter(
            (o) => same(o.term!.word, o.term!.roots) === same(q.target.word, q.target.roots),
          ),
        ).toEqual([q.answer]);
      }
    }
  }
});
it('기존 성인편과 교양편은 서로 독립적이고 부분 정답을 기기별로 합친다', () => {
  const a = journal(),
    b = journal(),
    key = conceptKey(cultureCalendar[0]);
  a.week.cultureV1 = { [key]: 3 };
  b.week.cultureV1 = { [key]: 60 };
  a.week.retry = ['culture-1-2'];
  const log = journal(combine(a, b)).week;
  expect(adultStatus(log, true).masks[0]).toBe(fullDay);
  expect(adultStatus(log, true).next).toBe(1);
  expect(adultStatus(log).completed).toBe(0);
  log.cultureV1 = Object.fromEntries(cultureCalendar.map((t) => [conceptKey(t), fullDay]));
  expect(adultStatus(log, true).finished).toBe(true);
  expect(journal(a).week.retry).toEqual(['culture-1-2']);
});
