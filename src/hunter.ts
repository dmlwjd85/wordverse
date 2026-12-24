import { days } from './expedition';
import { teenDays } from './teenSchedule';
import { adultCalendar, conceptKey } from './generalTerms';
import { eligible, requirements, years } from './hunterRules';
import { streak } from './studyVisits';
import type { Journal } from './journal';
import questions from './hunterExam.json';

export const curriculum = {
  basic: days.map(d => d.count),
  teen: teenDays.map(d => d.key),
  adult: adultCalendar.map(conceptKey),
};
export type Question = { id:string; root:string; scene:string; answers:string[]; color:number };
export const bank:Record<number,Question[]> = questions;
export type Pass = { tier:number; ids:string[]; responses:number[]; ink:number[] };
export type Attempt = Pass & { reset:boolean };
export type Proof = { v:1; reset:boolean; passes:Pass[] };
export function shuffled<T>(values:T[]) {
  const a=values.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
export function exam(tier:number,reset:boolean):Attempt{
  const ids=shuffled(bank[tier]).slice(0,requirements(tier).total).map(q=>q.id);
  return {tier,reset,ids,responses:[],ink:[]};
}
export function question(test:Pass,index:number) {
  return bank[test.tier]?.find(q=>q.id===test.ids[index]);
}
export function grade(test:Pass,tier:number) {
  const invalid={right:0,paired:0,pass:false};
  if(!test||test.tier!==tier||!Number.isInteger(tier)||tier<2||tier>10) return invalid;
  const {total,ink,need,inkNeed}=requirements(tier);
  if(!Array.isArray(test.ids)||!Array.isArray(test.responses)||!Array.isArray(test.ink)||
    test.ids.length!==total||test.responses.length!==total||test.ink.length!==ink||
    new Set(test.ids).size!==total) return invalid;
  let right=0,paired=0;
  for(let i=0;i<total;i++) {
    const q=question(test,i), value=test.responses[i], color=test.ink[i];
    if(!q||!Number.isInteger(value)||value<0||value>=q.answers.length) return invalid;
    if(i<ink&&(!Number.isInteger(color)||color<1||color>10))return invalid;
    if(value===0) {
      right++;
      if(i<ink&&color===q.color)paired++;
    }
  }
  return {right,paired,pass:right>=need&&paired>=inkNeed};
}
export function certified(data:unknown,reset:boolean):Proof {
  const old=data as Partial<Proof>|undefined;
  const proof:Proof={v:1,reset,passes:[]};
  if(old?.v===1&&old.reset===reset&&Array.isArray(old.passes))
    for(let i=2;i<=10&&grade(old.passes[i-2],i).pass;i++) proof.passes.push(old.passes[i-2]);
  return proof;
}
export function hunterState(book:Journal,data:unknown,paid:boolean,attempt?:Attempt){
  const proof=certified(data,!!book.afterReset);
  const progress=years(book.week,curriculum);
  if(attempt){
    const next=proof.passes.length+2;
    if(attempt.reset!==proof.reset||!eligible(progress.total,next)||(next>7&&!paid)||!grade(attempt,next).pass)
      throw Error('progress');
    const {tier,ids,responses,ink}=attempt;
    proof.passes.push({tier,ids,responses,ink});
  }
  const tier=proof.passes.length+1;
  return {proof,summary:{...progress,reset:proof.reset,tier,paid,run:streak(book.week)}};
}
export type HunterSummary = ReturnType<typeof hunterState>['summary'] & {
  bag?: Awaited<ReturnType<typeof import('./hunterBag').hunterBag>>;
};
