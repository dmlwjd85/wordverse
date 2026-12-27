import { it, expect } from 'vitest';
import { morning, tale } from './planetMorning';
import { planets, type PlanetBook } from './planetStory';
import { lessonText } from './lesson';
import { koreaDay } from './studyVisits';
import { cloudJournal, combine, journal, parseFamily } from './journal';
import { friendDays, recordFriendEvent } from './friendVisits';
import { dateLabel, retention } from './retention';

const midnight = Date.parse('2026-12-25T00:00:00+09:00');
const steps = planets.map(()=>6);
it('uses the last actual edit from yesterday, not the furthest lesson, and only the next calendar day', () => {
  const book: PlanetBook = {steps, planetV1:{
    0:{pick:0,at:midnight-500}, 98:{pick:1,at:midnight-30}, 4:{pick:0,at:midnight-1},
  }};
  expect(morning(book,midnight-1)).toBeUndefined();
  expect(morning(book,midnight)).toMatchObject({index:4,ref:'[수상/물]',sign:'boat'});
  expect(morning(book,midnight+86400000)).toBeUndefined();
  book.planetV1![4].pick = 1;
  expect(morning(book,midnight)?.hook).toContain('[수상/받다]');
  expect(morning({steps:[],planetV1:book.planetV1},midnight)).toBeUndefined();
  expect(morning({steps,planetV1:{0:{pick:40,at:midnight-1}}},midnight)).toBeUndefined();
  expect(morning({steps},midnight)).toBeUndefined();
});
it('offers a distinct discovery for every sister choice and preserves the exact lesson gloss', () => {
  for (const [index, planet] of planets.entries()) {
    const signs=new Set<string>();
    for (const [pick,[ref]] of planet.choices.entries()) {
      const event=tale(index,pick);
      expect(event.hook).toContain(ref);
      expect(lessonText(event.hook).text).not.toContain('[');
      expect(event.answer.length).toBeGreaterThan(10);
      signs.add(event.sign);
    }
    expect(signs.size, planet.title).toBe(planet.choices.length);
  }
  expect(tale(36,0).answer).toContain('목도리');
  expect(tale(36,1).answer).toContain('단추');
});
const today=koreaDay();
const at = (today-3)*86400000;
it('measures exact D1 and waits until the end of the return day',()=>{
  const s=retention(today);
  s.add({appDaysV1:[today-2,today-1,today-1], studyDaysV1:[today-2,today]});
  s.add({appDaysV1:[today-1,today],studyDaysV1:[today-1,today]});
  expect(s.app.get('')?.rates[0]).toMatchObject({offset:1,eligible:1,returned:1,next:today+1});
  expect(s.study.get('')?.rates[0]).toMatchObject({offset:1,eligible:1,returned:0,next:today+1});
});
it('combines taps and later lessons once across devices and keeps before-only, next-day and pending counts separate',()=>{
  const a=journal(),b=journal();
  recordFriendEvent(a.week,'tap',at);
  expect(recordFriendEvent(a.week,'tap',at+1)).toBe(false);
  recordFriendEvent(b.week,'lesson',at+2);
  recordFriendEvent(a.week,'tap',at+86400000);
  recordFriendEvent(b.week,'lesson',at+86400000-1);
  recordFriendEvent(b.week,'lesson',at+2*86400000);
  recordFriendEvent(b.week,'tap',at+2*86400000+20);
  recordFriendEvent(b.week,'tap',Date.now());
  const merged=combine(a,b);
  expect(merged.week.friendDaysV1).toEqual(combine(b,a).week.friendDaysV1);
  const child={name:'하늘',planet:1,...cloudJournal(merged)};
  const read=(data:object)=>parseFamily({wordverseV1:{['a'.repeat(32)]:data}}).children[0].book.week;
  const s=retention(today);
  s.add(read(child));
  expect(s.friends.get('')).toEqual({tapped:3,learned:1});
  expect(s.friends.get(dateLabel(today-3).slice(0,7))?.learned).toBe(1);
  expect(s.ongoing).toEqual({tapped:1,learned:0});
  expect(read({...child,bookV2:{week:{steps:[]}}}).friendDaysV1).toBeUndefined();
});
it('drops corrupt, out of window and mismatched timestamp entries',()=>{
  expect(friendDays(today,{[today]:[at,at+10],[today-366]:[(today-366)*86400000,0],bad:[at,1]})).toEqual({});
});
