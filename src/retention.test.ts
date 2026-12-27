import { expect, it } from 'vitest';
import { cloudJournal, combine, journal, parseFamily } from './journal';
import { cohort, percent, retention } from './retention';
import { firstWindow, koreaDay, visitApp, visitLesson } from './studyVisits';

const today = koreaDay();
it('counts exact return days once per child, excluding entire unfinished dates', () => {
  const stats = retention(today);
  stats.add({studyDaysV1:[today-111, today-104, today-104, today-81, today-11]});
  stats.add({studyDaysV1:[today-100, today-92, today-70, today]});
  stats.add({studyDaysV1:[today-7, today],appDaysV1:[today-31, today-24]});
  stats.add({});
  expect(stats.study.get('')?.rates.map(r=>[r.eligible, r.returned])).toEqual([[3,0],[2,1],[2,2],[1,1]]);
  expect(stats.app.get('')?.rates.map(r=>[r.eligible, r.returned])).toEqual([[1,0],[1,1],[1,0],[0,0]]);
  expect(stats.study.get('')?.rates[3].next).toBe(today+1);
  expect([...stats.study].filter(([key])=>key).reduce((n,[,g])=>n+g.count,0)).toBe(3);
  expect(percent(0,0)).toBe('—');
  expect(percent(0,1)).toBe('0%');
  expect(percent(2,3)).toBe('66.7%');
  expect(cohort().count).toBe(0);
});
it('deduplicates across devices and preserves the original 100-day window beyond streak expiry', () => {
  const a=journal(), b=journal();
  const first=today-390;
  for (const date of [first+7,first+30,first+101]) {
    visitApp(a.week,date);
    visitLesson(a.week,date);
  }
  for (const date of [first,first+7,first+100]) {
    visitLesson(b.week,date);
    visitApp(b.week,date);
  }
  const week=combine(a,b).week;
  expect(week.studyStartV1).toEqual([first,first+7,first+30,first+100]);
  expect(week.appDaysV1).toEqual(week.studyStartV1);
  expect(visitApp(week,today)).toBe(false);
  expect(visitLesson(week,today)).toBe(true);
  expect(week.studyStartV1?.[0]).toBe(first);
  expect(firstWindow(today, 'bad', [today+1,0,-1,'20',NaN,today])).toEqual([today]);
});
it('tracks app only once without changing lesson history or carrying data into a reset', () => {
  const initial=journal();
  expect(visitApp(initial.week)).toBe(true);
  expect(visitApp(initial.week)).toBe(false);
  expect(initial.week.studyDaysV1).toBeUndefined();
  const saved={name:'별',planet:1,...cloudJournal(initial)};
  const load=(extra:object)=>parseFamily({wordverseV1:{['a'.repeat(32)]:{...saved,...extra}}}).children[0].book.week;
  expect(load({}).appDaysV1).toEqual([today]);
  expect(load({bookV2:{week:{}}}).appDaysV1).toBeUndefined();
  expect(load({bookV2:{week:{steps:[6],studyDaysV1:[today-100,today-93]}}}).studyStartV1).toEqual([today-100,today-93]);
});
