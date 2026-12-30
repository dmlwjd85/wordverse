import { koreaDay } from './studyVisits';
import { transferByWord, transferCards } from './transferCards';

type Choice='right'|'wrong'|'known'|'skip';
export type Probe={
  word:string; shown:number; lesson:number; slot:number; hint?:number;
  at?:number; result?:Choice;
};
export type Transfers={ probesV1?:Probe[] };
const priority:Choice[]=['known','skip','wrong','right'];
const time=(v:unknown):v is number=>typeof v==='number' && Number.isSafeInteger(v) && v>0;

// Append-only facts. A stale tablet cannot undo a clue or replace a first answer.
// Retain every shown word even when two offline devices start different cards.
export function transferHistory(today:number,...logs:Transfers[]):Transfers {
  const map=new Map<string,Probe>();
  for(const log of logs) {
    if(!Array.isArray(log?.probesV1)) continue;
    for(const raw of log.probesV1) {
      if(!raw||!transferByWord.has(raw.word)||!time(raw.shown)||koreaDay(raw.shown)>today||
        !Number.isInteger(raw.lesson)||raw.lesson<1||raw.lesson>365||
        !Number.isInteger(raw.slot)||raw.slot<1||raw.slot>6) continue;
      const {word,shown,lesson,slot,hint,at,result}=raw;
      const day=koreaDay(shown);
      const prior=map.get(word);
      if(prior && koreaDay(prior.shown)<day) continue;
      const p=prior && koreaDay(prior.shown)===day ? prior : {word,shown,lesson,slot};
      if(shown<p.shown || (shown===p.shown && (lesson*6+slot)<(p.lesson*6+p.slot)))
        Object.assign(p,{shown,lesson,slot});
      if(time(hint)&&hint>=shown&&koreaDay(hint)===day) p.hint=Math.min(p.hint??hint,hint);
      if(time(at)&&result&&priority.includes(result)&&at>=shown&&koreaDay(at)===day&&
        (!p.at||at<p.at||(at===p.at&&priority.indexOf(result)<priority.indexOf(p.result!))))
        Object.assign(p,{at,result});
      if(p.hint&&p.at&&p.hint>p.at) delete p.hint;
      map.set(word,p);
    }
  }
  const probesV1=[...map.values()].sort((a,b)=>a.shown-b.shown||a.word.localeCompare(b.word,'ko'));
  return probesV1.length?{probesV1}:{};
}
export function offers(log:Transfers,today=koreaDay()) {
  const days=new Map<number,Probe>();
  for(const p of transferHistory(today,log).probesV1??[]) {
    const day=koreaDay(p.shown);
    if(!days.has(day)) days.set(day,p);
  }
  return days;
}
export type Anchor={lesson:number;slot:number;senses:string[];word:string};
export function chooseTransfer(log:Transfers,anchors:Anchor[],now=Date.now()) {
  const day=koreaDay(now);
  const prior=offers(log,day).get(day);
  if(prior?.result) return;
  const seen=new Set(log.probesV1?.map(p=>p.word));
  const matches=anchors.flatMap(a=>a.senses.map(s=>({sense:s,source:a})));
  // In the opening month prefer the hand-paired item for the actual source
  // lesson. Later spiral lessons can use any unused item with the same sense.
  const ordered=prior?[transferByWord.get(prior.word)!]:[
    ...anchors.filter(a=>a.lesson<=34).map(a=>transferCards[a.lesson-1]),...transferCards,
  ];
  for(const card of ordered) {
    if(!prior && seen.has(card.word)) continue;
    const match=matches.find(m=>m.sense===card.sense&&(!prior||
      (m.source.lesson===prior.lesson&&m.source.slot===prior.slot)));
    if(!match) continue;
    const {lesson,slot}=match.source;
    const probe=prior??{word:card.word,lesson,slot,shown:now};
    return {card,probe,source:match.source};
  }
}
export function setTransfer(log:Transfers,p:Probe,action:'show'|'hint'|Choice,now=Date.now()) {
  const today=koreaDay(now);
  if(koreaDay(p.shown)!==today||now<p.shown) return false;
  const current=offers(log,today).get(today);
  if(current?.result || (current && current.word!==p.word)) return false;
  const next={...(current??p)};
  if(action==='hint') next.hint??=now;
  else if(action!=='show') Object.assign(next,{at:now,result:action});
  Object.assign(log,transferHistory(today,log,{probesV1:[next]}));
  return true;
}

export const counts=()=>({attempts:0,solo:0,helped:0,helpRight:0,known:0,skipped:0,unanswered:0});
type Counts=ReturnType<typeof counts>;
export function tally(c:Counts,p:Probe){
  if(!p.result) {c.unanswered++;return;}
  if(p.result==='known') {c.known++;return;}
  if(p.result==='skip') {c.skipped++;return;}
  c.attempts++;
  if(p.hint) {
    c.helped++;
    if(p.result==='right') c.helpRight++;
  } else if(p.result==='right') c.solo++;
}
export function transferStats(today=koreaDay()) {
  // Monday in Korea. Keep today's activity visible, but compare two fully closed
  // seven-day windows, with equal weight for each learner present in both.
  const monday=today-(today+3)%7;
  const weeks=Array.from({length:8},(_,i)=>({from:monday-i*7,children:0,...counts()}));
  const pair={children:0,previous:0,recent:0,up:0,flat:0,down:0};
  const total=counts();
  function add(log:Transfers) {
    const before=counts(),after=counts(),active=new Set<number>();
    for(const [day,p] of offers(log,today)) {
      tally(total,p);
      const i=Math.ceil((monday-day)/7);
      if(weeks[i]){
        tally(weeks[i],p);
        if(p.result==='right'||p.result==='wrong') active.add(i);
      }
      if(day>=today-14&&day<today) tally(day<today-7?before:after,p);
    }
    for(const i of active) weeks[i].children++;
    if(!before.attempts||!after.attempts) return;
    pair.children++;
    pair.previous+=before.solo/before.attempts;
    pair.recent+=after.solo/after.attempts;
    const delta=after.solo*before.attempts-before.solo*after.attempts;
    if(delta>0) pair.up++; else if(delta<0) pair.down++; else pair.flat++;
  }
  return {monday,today,weeks,pair,total,add};
}
export type TransferStats=ReturnType<typeof transferStats>;
