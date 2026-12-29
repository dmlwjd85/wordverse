import { expect, it } from 'vitest';
import { journal, combine, cloudJournal, parseFamily, mergeGuest } from './journal';
import { describe, journeyStats, mergeJourney, pauseMs, readJourney, recordPoint, sessions, type Journey } from './journey';
import { retention } from './retention';
import { koreaDay } from './studyVisits';

const day=86400000, today=koreaDay(), midnight=today*day-9*3600000;
it('separates a KST date from a break, requires confirmation, and keeps open dates pending',()=>{
  const r:Journey={};
  recordPoint(r,22,1,'open',midnight-3*day-30000);
  recordPoint(r,22,1,'hint',midnight-3*day+30000);
  expect(r.answerDaysV1).toBeUndefined();
  recordPoint(r,22,1,'miss',midnight-3*day+40000);
  recordPoint(r,22,1,'solve',midnight-2*day+40000);
  recordPoint(r,22,2,'open',midnight-1);
  const groups=sessions(r,midnight);
  expect(groups).toHaveLength(3);
  expect(groups[0].answer?.action).toBe('miss');
  const s=journeyStats(today,midnight+pauseMs);
  s.add(r);
  expect(s.flow.unanswered).toBe(1);
  expect(s.flow.stops.get('22회 2번 · 문제 열기')?.counts).toEqual([1,0,0,0]);
  const summary=retention(today);
  summary.add(r); summary.add(r,false); summary.add({studyDaysV1:[today-5]});
  expect(summary.answers.get('')?.rates.slice(0,2)).toMatchObject([{returned:1,eligible:1},{eligible:0}]);
  expect(summary.flow.profiles).toBe(1);
});
it('combines two devices idempotently, keeps guest and reset histories separate',()=>{
  const a=journal(),b=journal();
  const t=midnight-day;
  recordPoint(a.week,21,6,'solve',t);
  expect(recordPoint(a.week,21,6,'solve',t)).toBe(false);
  recordPoint(b.week,22,1,'open',t+pauseMs);
  const merged=combine(a,b);
  const saved=cloudJournal(combine(merged,b));
  expect(saved.book.week).not.toHaveProperty('trailV1');
  const read=(extra:object)=>parseFamily({wordverseV1:{['a'.repeat(32)]:{name:'달',planet:1,...saved,...extra}}}).children[0].book.week;
  expect(sessions(read({})).map(g=>describe(g.last))).toEqual(['21회 완료','22회 1번 · 문제 열기']);
  expect(read({bookV2:{week:{}}}).trailV1).toBeUndefined();
  expect(mergeGuest(a,b).week.trailV1).toEqual(a.week.trailV1);
  expect(mergeGuest(journal(),a).week.answerDaysV1).toBeUndefined();
});
it('keeps one latest return per profile and complete 21→22 observation windows',()=>{
  const s=journeyStats(today,midnight);
  for(const [daysAgo,delay] of [[10,0],[9,1],[10,8],[7,1],[9,7],[9,-1]]){
    const log:Journey={};
    recordPoint(log,21,6,'solve',midnight-daysAgo*day);
    if(delay>=0) recordPoint(log,22,1,'miss',midnight-(daysAgo-delay)*day+pauseMs);
    s.add(log);
  }
  expect(s.flow.bridge).toEqual({sameDay:1,eligible:4,returned:2,pending:1});
  expect(s.flow.bins).toEqual([1,2,0,1,1]);
  expect(s.flow.returned).toBe(5);
});
it('ties a late-night reopening and a next-day first answer to the same prior location',()=>{
  const log:Journey={};
  recordPoint(log,22,1,'miss',midnight-2*day-3600000);
  recordPoint(log,22,1,'retry',midnight-2*day-60000);
  recordPoint(log,22,1,'solve',midnight-2*day+60000);
  const s=journeyStats(today,midnight);
  s.add(log);
  expect(s.flow.origins.get('22회 1번 · 오답')).toEqual({opens:[1,0,0,0,0],answers:[0,1,0,0,0]});
  expect(s.flow.opened).toEqual([1,0,0,0,0]);
  const fast:Journey={};
  recordPoint(fast,22,1,'retry',midnight-day);
  recordPoint(fast,22,1,'solve',midnight-day);
  expect(sessions(fast)[0].last.action).toBe('solve');
});
it('keeps review, missed and successfully completed questions distinct at the limit',()=>{
  const r:Journey={};
  expect(recordPoint(r,366,1,'open')).toBe(false);
  expect(recordPoint(r,0,7,'solve')).toBe(false);
  expect(readJourney({trace:'bad.|.0.-3',days:[null,'3',today+1]})).toEqual({});
  recordPoint(r,365,6,'reviewSolve',midnight-day);
  expect(describe(sessions(r)[0].last)).toBe('365회 6번 · 복습 정답');
  const many=Array.from({length:2500},(_,i)=>r.trailV1![0]-32768*i);
  const both=mergeJourney(today,{trailV1:many},r);
  expect(both.trailV1).toHaveLength(2400);
  expect(both.trailV1?.at(-1)).toEqual(r.trailV1?.[0]);
});
