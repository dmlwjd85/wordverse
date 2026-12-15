import { it, expect } from 'vitest';
import { adultCalendar, adultMonths, adultTerms, conceptKey, contrasts } from './generalTerms';
import { practiceFor, monthOf, units } from './adultSchedule';
import { fullDay, adultStatus, adultRecord, countAnswers } from './adultProgress';
import { journal, combine } from './journal';
import { readLog, days } from './expedition';
import { approved } from './malbitFeed';
import { lookup } from './dictionary';

it('성인편의 365개 핵심 어휘와 예문은 고유하며 모든 음이 사전에 등록되어 있다', () => {
  expect(adultMonths.map((m) => m.length)).toEqual([
    31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31,
  ]);
  expect(adultTerms.size).toBe(365);
  expect(new Set(adultCalendar.map((t) => t.sentence)).size).toBe(365);
  for (const [day, t] of adultCalendar.entries()) {
    expect(adultMonths[monthOf(day)].includes(t)).toBe(true);
    expect(t.sentence.split('[' + t.word + ']')).toHaveLength(2);
    expect(t.roots.length).toBe(t.word.length);
    [...t.word].forEach((ch, i) => expect(approved(ch, t.roots[i]), t.word).toBeDefined());
    expect(lookup(t.word, true).cards.some((c) => c.roots === t.roots)).toBe(true);
  }
});
it('2,190개 학습 칸마다 한 가지 정답만 있고 미래 차시를 복습하지 않는다', () => {
  const kinds = new Set<string>();
  for (const [day, t] of adultCalendar.entries()) {
    const list = practiceFor(day);
    expect(list.map((q) => q.slot)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(list[0].target).toBe(t);
    expect(list[1].target).toBe(t);
    expect(new Set(list.map((q) => q.target)).size).toBe(5);
    if (day >= 90) expect(list.slice(2).map((q) => day - q.source)).toEqual([1, 7, 30, 90]);
    for (const q of list) {
      kinds.add(q.kind);
      if (q.slot > 1) expect(q.source).toBeLessThan(day);
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(new Set(q.options.map((x) => x.label)).size).toBe(q.options.length);
      expect(q.options.filter((c) => c === q.answer)).toHaveLength(1);
      expect(q.answer.label.length).toBeGreaterThan(0);
      if (q.kind === 'link') {
        const ch = q.ask[1],
          root = q.target.roots[q.target.word.indexOf(ch)];
        expect(q.options.filter((c) => c.term!.roots[c.term!.word.indexOf(ch)] === root)).toEqual([
          q.answer,
        ]);
      }
    }
  }
  expect(kinds.size).toBe(8);
  expect(() => practiceFor(365)).toThrow();
}, 20000);
it('기존 성인편 정답은 해당 차시의 같은 문항 한 개로만 인정한다', () => {
  const original = units.flat();
  const prev = original.map((q) => conceptKey(q.target));
  const week = readLog(JSON.stringify({ steps: days.map((d) => d.count), general: prev }));
  const state = adultStatus(week);
  expect(state.masks.filter((m) => m === 1)).toHaveLength(144);
  expect(state.completed).toBe(0);
  for (const q of original) {
    const day = adultCalendar.indexOf(q.target);
    const task = practiceFor(day)[0];
    expect(task.kind).toBe(q.mode);
    expect(task.target).toBe(q.target);
    expect(
      task.options.some((x) => x.label === (q.mode === 'meaning' ? q.other.meaning : q.other.word)),
    ).toBe(true);
  }
  expect(contrasts.flat().length).toBe(144);
});
it('두 기기의 정답을 합치며 기본편 진도를 유지하고 마지막 한 문제까지 풀어야 완주한다', () => {
  const keys = adultCalendar.map(conceptKey),
    steps = days.map((d) => d.count);
  const answers = Object.fromEntries(keys.map((k) => [k, fullDay]));
  const key = keys[364];
  answers[key] = 31;
  const left = journal({ week: { steps, adultV1: answers, general: keys } });
  const right = journal({ week: { steps: [], adultV1: { [key]: 32 } } });
  expect(adultStatus(left.week).completed).toBe(364);
  expect(adultStatus(left.week).next).toBe(364);
  expect(countAnswers(left.week.adultV1![key])).toBe(5);
  const both = combine(left, right);
  expect(adultStatus(both.week).finished).toBe(true);
  expect(both.week.steps).toEqual(steps);
  expect(journal(JSON.parse(JSON.stringify(both)))).toEqual(both);
  expect(adultRecord({ unknown: 63, [key]: 64, [keys[0]]: -1, [keys[1]]: 0.1 })).toEqual({});
});
