import {describe,it,expect} from 'vitest';
import {journal,combine} from './journal';
import {bank,curriculum,exam,grade,hunterState,certified,question,type Attempt} from './hunter';
import {eligible,requirements,years} from './hunterRules';
import {visitLesson,streak,koreaDay} from './studyVisits';

function pass(tier:number):Attempt {
  const test=exam(tier,false);
  test.responses=test.ids.map(()=>0);
  test.ink=test.ids.slice(0,requirements(tier).ink).map((_,i)=>question(test,i)!.color);
  return test;
}
function bookAt(total:number){
  const book=journal();
  book.week.steps=curriculum.basic.map((n,i)=>i<total?n:0);
  book.week.teenV1=Object.fromEntries(curriculum.teen.slice(0,Math.max(0,total-365)).map(k=>[k,4]));
  book.week.adultV1=Object.fromEntries(curriculum.adult.slice(0,Math.max(0,total-730)).map(k=>[k,63]));
  return journal(book);
}
describe('헌터 육성 학교',()=>{
  const goals=[3,10,30,60,100,180,365,730,1095];
  const proof=(n:number)=>({v:1,reset:false,passes:Array.from({length:n-2},(_,i)=>pass(i+2))});
  for(const [i,goal] of goals.entries())it('opens only after '+goal+' lessons, including the final question',()=>{
    const tier=i+2,prev=proof(tier),test=pass(tier);
    const before=bookAt(goal-1), at=bookAt(goal);
    before.week.studyDaysV1=Array.from({length:12},(_,i)=>koreaDay()-i);
    expect(eligible(goal-1,tier)).toBe(false);
    expect(()=>hunterState(before,prev,true,test)).toThrow();
    const result=hunterState(at,prev,true,test);
    expect(result.summary).toMatchObject({tier,run:0,total:goal});
    expect(()=>hunterState(at,result.proof,true,test)).toThrow();
    expect(hunterState(before,result.proof,false).summary.tier).toBe(tier);
    expect(hunterState(bookAt(goal+1),prev,true,test).summary.tier).toBe(tier);
    expect(prev.passes.length).toBe(i);
    if(tier>=8)expect(()=>hunterState(at,prev,false,test)).toThrow();
    else expect(hunterState(at,prev,false,test).summary.tier).toBe(tier);
  });
  it('rejects skips, resets, partial and duplicate exams',()=>{
    const b=bookAt(1095);
    expect(()=>hunterState(b,undefined,true,pass(3))).toThrow();
    b.afterReset=true;
    expect(hunterState(b,proof(10),true).summary.tier).toBe(1);
    expect(()=>hunterState(b,undefined,true,pass(2))).toThrow();
    const t=pass(2);t.ids[1]=t.ids[0];expect(grade(t,2).pass).toBe(false);
    const fail=pass(9);fail.ink=[];expect(grade(fail,9).pass).toBe(false);
    const missing=proof(7);missing.passes[1].responses=[];
    expect(certified(missing,false).passes.length).toBe(1);
  });
  it('ignores skipped days, unrelated keys, and unfinished skills',()=>{
    const b=bookAt(1095);
    b.week.steps[2]=5;
    expect(years(b.week,curriculum).total).toBe(2);
    b.week.steps[2]=6;
    b.week.teenV1![curriculum.teen[364]]=3;
    expect(years(b.week,curriculum).total).toBe(729);
    b.week.teenV1![curriculum.teen[364]]=4;
    b.week.adultV1![curriculum.adult[0]]=62;
    b.week.adultV1!['기타']=63;
    expect(years(b.week,curriculum).total).toBe(1094);
    b.week.general=[curriculum.adult[0]];
    expect(years(b.week,curriculum).total).toBe(1095);
  });
  it('handles KST midnight, replays, breaks and offline merges',()=>{
    const today=koreaDay();
    const d=Date.parse('2026-01-01T15:00:00Z');
    expect(koreaDay(d)-koreaDay(d-1)).toBe(1);
    const a=journal(),b=journal();
    expect(visitLesson(a.week,today-2)).toBe(true);
    expect(visitLesson(a.week,today-2)).toBe(false);
    expect(streak(a.week,today)).toBe(0);
    visitLesson(b.week,today-1);
    expect(streak(combine(a,b).week,today)).toBe(2);
    visitLesson(a.week,today);
    expect(streak(combine(a,b).week,today)).toBe(3);
    expect(streak(b.week,today)).toBe(1);
    expect(streak(combine(a,journal({afterReset:true})).week)).toBe(0);
  });
  it('keeps each question ID and checks paired colour answers',()=>{
    for(const items of Object.values(bank))for(const q of items){
      expect(q.color).toBeGreaterThan(0);expect(q.color).toBeLessThanOrEqual(10);
      expect(new Set(q.answers).size).toBe(q.answers.length);
    }
    const t=pass(10);t.responses[1]=1;
    expect(grade(t,10).pass).toBe(true);
    t.ink[2]=t.ink[2]%10+1;
    expect(grade(t,10).pass).toBe(false);
  });
});
