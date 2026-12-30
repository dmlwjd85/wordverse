import { firstWindow, koreaDay } from './studyVisits';

// No answer text, identities or raw browsing history. The profile owns the data.
// 10 ms time buckets + 365 * 6 positions and action codes fit in a safe integer.
const radix=32768, maxEvents=2400, positions=365*6;
export const pauseMs=30*60000;
const actions=['open','hint','miss','solve','review','retry','reviewMiss','reviewSolve','reviewHint'] as const;
export type Action=typeof actions[number];
export type Journey={ trailV1?:number[]; answerDaysV1?:number[] };
export type Point={at:number;lesson:number;slot:number;action:Action};
export const answered=(p:Point)=>p.action==='solve'||p.action==='miss'||p.action==='reviewMiss'||p.action==='reviewSolve';
export const completed=(p:Point)=>p.action==='solve' && p.slot===6;

function encode(at:number,lesson:number,slot:number,action:Action) {
  return Math.floor(at/10)*radix+((lesson-1)*6+slot-1)*actions.length+actions.indexOf(action);
}
function decode(code:number):Point {
  const data=code%radix, q=Math.floor(data/actions.length);
  return {at:Math.floor(code/radix)*10,lesson:Math.floor(q/6)+1,slot:q%6+1,action:actions[data%actions.length]};
}

export function mergeJourney(today:number,...records:Journey[]):Journey {
  const ids=new Set<number>();
  for(const r of records) {
    if(!Array.isArray(r.trailV1)) continue;
    for(const id of r.trailV1) {
      if(!Number.isSafeInteger(id)||id<0||id%radix>=positions*actions.length) continue;
      const day=koreaDay(Math.floor(id/radix)*10);
      if(day>today-366 && day<=today) ids.add(id);
    }
  }
  const trailV1=[...ids].sort((a,b)=>a-b).slice(-maxEvents);
  const answerDaysV1=firstWindow(today,...records.map(r=>r.answerDaysV1));
  return {...(trailV1.length?{trailV1}:{}),...(answerDaysV1.length?{answerDaysV1}:{})};
}

// The history stays beside the journal so an older client saving 'book' cannot erase it.
export function readJourney(raw:Record<string,unknown>,today=koreaDay()):Journey {
  const trailV1=typeof raw.trace==='string' && raw.trace.length<=maxEvents*12
    ? raw.trace.split('.').filter(s=>/^[0-9a-z]{1,11}$/.test(s)).map(s=>parseInt(s,36)) : [];
  return mergeJourney(today,{trailV1,answerDaysV1:Array.isArray(raw.days)?raw.days:[]});
}
export function writeJourney(log:Journey,source:string) {
  if(!log.trailV1?.length && !log.answerDaysV1?.length) return;
  return {source,trace:(log.trailV1??[]).map(n=>n.toString(36)).join('.'),days:log.answerDaysV1??[]};
}

export function recordPoint(log:Journey,lesson:number,slot:number,action:Action,at=Date.now()){
  if(!Number.isInteger(lesson)||lesson<1||lesson>365||!Number.isInteger(slot)||slot<1||slot>6||
    !Number.isSafeInteger(at)||at<=0||!actions.includes(action)) return false;
  let id=encode(at,lesson,slot,action);
  if(!Number.isSafeInteger(id) || log.trailV1?.includes(id)) return false;
  // A fast retry or an assistive input can produce two actions in one clock tick.
  const last=log.trailV1?.at(-1);
  if(last && last>id && Math.floor(last/radix)===Math.floor(id/radix)
    && koreaDay(at)===koreaDay(at+10)) id+=radix;
  const current=decode(id);
  const day=koreaDay(at);
  const days=answered(current)?[day]:[];
  Object.assign(log,mergeJourney(day,log,{trailV1:[id],answerDaysV1:days}));
  return true;
}

export type Session={start:Point;last:Point;answer?:Point};
// Only a confirmed solution in the regular course establishes a learning date.
// The exact first-visit cohort ends at D100. Later dates still appear in the trail.
export function answerDates(log:Journey,today=koreaDay()) {
  const days=new Set(firstWindow(today,log.answerDaysV1));
  for(const code of log.trailV1??[]) {
    const point=decode(code);
    const day=koreaDay(point.at);
    if(day<=today && answered(point)) days.add(day);
  }
  return days;
}
export function solvedOn(log:Journey,day:number) {
  return (log.trailV1??[]).map(decode).filter(p=>p.action==='solve' && koreaDay(p.at)===day);
}
export function sessions(log:Journey,now=Date.now()){
  const groups:Session[]=[];
  for(const code of log.trailV1??[]) {
    const point=decode(code);
    if(point.at>now) continue;
    const prior=groups.at(-1);
    if(!prior || point.at-prior.last.at>=pauseMs) groups.push({start:point,last:point});
    const current=groups.at(-1)!;
    current.last=point;
    if(answered(point)) current.answer??=point;
  }
  return groups;
}
export const describe=(p:Point)=>{
  const label={open:'문제 열기',hint:'단서 보기',miss:'오답',solve:'정답',review:'복습 열기',retry:'다시 풀기',
    reviewMiss:'복습 오답',reviewSolve:'복습 정답',reviewHint:'복습 단서 보기'};
  return p.lesson+'회 '+(completed(p)?'완료':p.slot+'번 · '+label[p.action]);
};
export const localTime=(at:number)=>new Date(at+9*3600000).toISOString().slice(0,16).replace('T',' ');

type Outcomes={eligible:number;returned:number;pending:number;sameDay:number};
export function journeyStats(today=koreaDay(),now=Date.now()) {
  const stops=new Map<string,{counts:number[]}>();
  const bins=[0,0,0,0,0], opened=[0,0,0,0,0];
  const origins=new Map<string,{opens:number[];answers:number[]}>();
  const bin=(d:number)=>d===0?0:d===1?1:d<=3?2:d<=7?3:4;
  const bridge:Outcomes={eligible:0,returned:0,pending:0,sameDay:0};
  const flow={profiles:0,unanswered:0,returned:0,stops,bins,opened,origins,bridge};
  function add(record:Journey){
    const groups=sessions(record,now);
    if(!groups.length) return;
    flow.profiles++;
    const last=groups.at(-1)!.last;
    if(now-last.at>=pauseMs) {
      const key=describe(last);
      const row=stops.get(key)??{counts:[0,0,0,0]};
      row.counts[0]++;
      for(const [i,d] of [3,7,14].entries()) if(now-last.at>=d*86400000) row.counts[i+1]++;
      stops.set(key,row);
    }
    // One most recent return per learner. A screen-only visit is not a confirmed answer.
    if(groups.length>1){
      const current=groups.at(-1)!;
      const prior=groups.at(-2)!.last, key=describe(prior);
      const segment=origins.get(key)??{opens:[0,0,0,0,0],answers:[0,0,0,0,0]};
      origins.set(key,segment);
      const open=bin(koreaDay(current.start.at)-koreaDay(prior.at));
      opened[open]++;
      segment.opens[open]++;
      if(!current.answer) flow.unanswered++;
      else {
        const d=bin(koreaDay(current.answer.at)-koreaDay(prior.at));
        bins[d]++;
        segment.answers[d]++;
        flow.returned++;
      }
    }
    const events=(record.trailV1??[]).map(decode).filter(p=>p.at<=now);
    const done=events.find(p=>p.lesson===21&&completed(p));
    if(!done) return;
    const next=events.find(p=>p.lesson===22&&answered(p));
    if(next && next.at<done.at) return;
    const start=koreaDay(done.at),gap=next?koreaDay(next.at)-start:Infinity;
    if(gap===0) bridge.sameDay++;
    else if(start+7>=today) bridge.pending++;
    else {bridge.eligible++; if(gap<=7) bridge.returned++;}
  }
  return {flow,add};
}
export type Flow=ReturnType<typeof journeyStats>['flow'];
