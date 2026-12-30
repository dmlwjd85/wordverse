import { expect, it } from 'vitest';
import { familyInsights } from './familyInsights';
import { recordPoint, type Journey } from './journey';
import { changes, findings, learningReview, reviewEnd, reviewStart as start } from './learningReview';
import { retention } from './retention';
import { koreaDay } from './studyVisits';
import { transferCards } from './transferCards';
import type { Probe } from './transfer';

function probe(day:number, index:number, result?:Probe['result'], hint=false):Probe {
  const shown = day*86400000;
  return { word:transferCards[index].word, lesson:1, slot:1, shown, result,
    at:result ? shown + 1000 : undefined, hint:hint ? shown + 500 : undefined };
}
it('compares complete Korean days, with the current day outside the denominator', () => {
  expect(koreaDay(Date.parse('2027-01-27T14:59:59Z'))).toBe(reviewEnd-1);
  const day = reviewEnd;
  const stats = familyInsights({
    answerDaysV1:[day-14,day-7,day-7,day],
    probesV1:[probe(day-14,0,'right'),probe(day-7,1,'right',true),probe(day-6,2,'wrong'),
      probe(day-5,3,'known'),probe(day-4,4,'skip'),probe(day-3,5),probe(day,6,'right')],
  },day);
  expect(stats.previous).toMatchObject({ active:1, solo:1, attempts:1 });
  expect(stats.recent).toMatchObject({ active:1, solo:0, attempts:2, helped:1, helpRight:1, known:1, skipped:1, unanswered:1 });
  expect(stats.talk?.word).toBe(transferCards[6].word);
  expect(stats.status).toContain('단서 없이');
});
it('never reveals the answer to a pending, skipped or known card', () => {
  const stats = familyInsights({probesV1:[probe(start,0),probe(start+1,1,'known'),probe(start+2,2,'skip')]},start+3);
  expect(stats.talk).toBeUndefined();
  expect(stats.recent.attempts).toBe(0);
  expect(familyInsights({}).talk).toBeUndefined();
});
it('includes later answers after D100, ignoring opens and duplicate visits', () => {
  const log:Journey = {answerDaysV1:[start-200]};
  recordPoint(log,120,1,'open',(start-2)*86400000);
  recordPoint(log,120,1,'reviewMiss',(start-1)*86400000);
  recordPoint(log,120,1,'reviewSolve',(start-1)*86400000+1500);
  expect(familyInsights(log,start).recent.active).toBe(1);
});
it('keeps the window fixed and rejects incomplete comparisons and zero denominators', () => {
  expect(learningReview(start-1).cutoff).toBe(start);
  const r = learningReview(start+7);
  r.add({answerDaysV1:[start,start+1,start+6,start+7],probesV1:[probe(start+7,0,'right')]});
  expect(r.halves[0]).toMatchObject({eligible:2,returned:1,attempts:0,d7:{waiting:1}});
  expect(findings(r).title).toContain('관찰');
  expect(changes(r.halves[0],r.halves[1])).toBeUndefined();
  expect(findings(learningReview(reviewEnd)).title).toContain('판단하기 어려워요');
});
it('uses within-period follow-up, counts each child once and compares weeks 2 and 4', () => {
  const s=retention(reviewEnd+5);
  const sample = {
    answerDaysV1:[0,7,10,13,14,15,21,22,27,28].map(i=>start+i),
    probesV1:[probe(start+7,0,'wrong'),probe(start+7,0,'wrong'),probe(start+11,1,'right',true),
      probe(start+21,2,'right'),probe(start+25,3,'skip'),probe(start+28,4,'wrong')],
  };
  s.add(sample);
  s.add(sample,false);
  s.add({answerDaysV1:[start+27, start+28]});
  const r=s.review;
  expect(r.cutoff).toBe(reviewEnd);
  expect(r.halves[0]).toMatchObject({eligible:3,returned:0,attempts:2,helped:1,d7:{returned:1}});
  expect(r.halves[1]).toMatchObject({eligible:4,returned:2,attempts:1,solo:1,d1:{waiting:1}});
  expect(r.pair).toEqual({n:1,both:1,next:0.5,independent:1});
  expect(r.warm.both).toBe(1);
  expect(findings(r).title).toContain('함께 올랐어요');
});
it('flags how a change in who responded can hide a decline among matched children', () => {
  const r=learningReview(reviewEnd);
  r.add({answerDaysV1:[0,1,14,17].map(i=>start+i),probesV1:[probe(start,0,'right'),probe(start+14,2,'wrong')]});
  for(let i=0;i<5;i++) {
    r.add({answerDaysV1:[start],probesV1:[probe(start,0,'wrong')]});
    r.add({answerDaysV1:[start+14,start+15],probesV1:[probe(start+14,2,'right')]});
  }
  expect(r.pair).toMatchObject({n:1,both:0});
  expect(findings(r).title).toContain('함께 올랐어요');
  expect(findings(r).why).toContain('함께 오르지 않았어요');
});
