import { expect, it } from 'vitest';
import { morning, signs, tale } from './planetMorning';
import { paths, replyRecord, replyTo } from './planetReply';
import { appOpen, exercise, markReplyDay, offered, replyDays, sent } from './replyStats';
import { retention, dateLabel } from './retention';
import { koreaDay } from './studyVisits';
import { cloudJournal, combine, journal, mergeGuest, parseFamily } from './journal';
import { planets, type PlanetBook } from './planetStory';

const today = koreaDay();
const start = today*86400000-9*3600000;
const steps = planets.map(()=>6);
const seed = tale(36,0);
const previous = start-500;
it('continues all eight discoveries with two different outcomes, labels and drawings at KST midnight',()=>{
  for (const sign of signs) {
    const [a,b] = paths[sign];
    expect(a[0]).not.toBe(b[0]);
    expect(a[1]).not.toBe(b[1]);
    expect(a[3]).not.toBe(b[3]);
    for (const choice of [0,1] as const) {
      const book:PlanetBook = {steps};
      expect(replyTo(book,{...seed,sign},choice,previous)).toBe(true);
      expect(morning(book,previous)).toBeUndefined();
      const next = morning(book,start)!;
      expect(next.sign).toBe(paths[sign][choice][1]);
      expect(next.caption).toContain(paths[sign][choice][0]);
      expect(next.ref).toBe(seed.ref);
      expect(morning(book,start+86400000)).toBeUndefined();
    }
  }
});
it('keeps the next decoration alongside a reply, and supports a further reply without replacing yesterday',()=>{
  const book:PlanetBook={steps,planetV1:{4:{pick:1,at:previous}}};
  replyTo(book,seed,0,previous);
  const next=morning(book,start)!;
  expect(next.answer).toContain('물방울');
  expect(next.extra?.ref).toBe('[수상/받다]');
  expect(next.index).toBe(36);
  replyTo(book,next,1,start+1000);
  expect(morning(book,start+2000)?.sign).toBe('drop');
  expect(morning(book,start+86400000)?.sign).toBe('moon');
  expect(morning({steps,planetV1:book.planetV1},start)?.ref).toBe('[수상/받다]');
});
it('preserves the last reply across devices and ignores a malformed, locked, stale or reset record',()=>{
  const mobile=journal({week:{steps}}),desktop=journal({week:{steps}});
  replyTo(mobile.week,seed,0,previous-200);
  replyTo(desktop.week,seed,1,previous);
  expect(replyTo(desktop.week,seed,1,previous+1)).toBe(false);
  const book=combine(mobile,desktop);
  expect(book.week.repliesV1).toEqual(combine(desktop,mobile).week.repliesV1);
  const child={name:'별',planet:0,...cloudJournal(book)};
  const load=(data:object)=>parseFamily({wordverseV1:{['a'.repeat(32)]:data}}).children[0].book.week;
  expect(morning(load(child),start)?.answer).toContain('나비');
  expect(load({...child,bookV2:{week:{steps}}}).repliesV1).toBeUndefined();
  const prior=book.week.repliesV1![today-1];
  for (const broken of [{pick:999},{choice:5},{sign:'__proto__'},{at:start},{index:365}])
    expect(replyRecord(steps,today,{[today-1]:{...prior,...broken}})).toEqual({});
  expect(replyRecord([],today,book.week.repliesV1)).toEqual({});
  expect(replyRecord(steps,today+1,book.week.repliesV1)).toEqual({});
});
it('compares distinct exposed children only, excluding unfinished days, non-viewers and guest history',()=>{
  const stats=retention(today);
  stats.add({replyDaysV1:{[today-30]:7,[today-29]:9,[today-16]:3}});
  stats.add({replyDaysV1:{[today-3]:3,[today-2]:1,[today-1]:7}});
  stats.add({replyDaysV1:{[today-3]:3,[today-1]:1}});
  stats.add({replyDaysV1:{[today-1]:7,[today]:9}});
  stats.add({replyDaysV1:{[today]:3}});
  stats.add({replyDaysV1:{[today-4]:1,[today-3]:9}});
  expect(stats.replies.get('')).toEqual({
    yes:{eligible:1,app:1,study:1,pending:1},
    no:{eligible:2,app:1,study:0,pending:1},
  });
  expect(stats.replies.get(dateLabel(today-30).slice(0,7))?.yes.eligible).toBe(1);
  const device=journal();
  markReplyDay(device.week,sent);
  expect(mergeGuest(journal(),device).week.replyDaysV1).toBeUndefined();
});
it('recognises off-device next-day activity after D100 and retains first comparison beyond one year',()=>{
  const a=journal(),b=journal(),d=today-4;
  markReplyDay(a.week,offered,d);
  markReplyDay(b.week,sent,d);
  expect(markReplyDay(b.week,sent,d)).toBe(false);
  markReplyDay(a.week,appOpen,d+1);
  markReplyDay(b.week,exercise,d+1);
  const joined=combine(a,b);
  const stats=retention(today+500);
  stats.add(joined.week);
  expect(stats.replies.get('')?.yes).toEqual({eligible:1,app:1,study:1,pending:0});
  expect(replyDays(today,{bad:3,[today+1]:7,[today]:-1})).toEqual({});
});
