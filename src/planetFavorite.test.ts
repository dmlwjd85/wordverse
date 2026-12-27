import { expect, it } from 'vitest';
import { cloudJournal, combine, journal, parseFamily } from './journal';
import { albumMoments, hundredPages, momentPage } from './planetPages';
import { chooseFavorite, favoriteRecord, replyTo, sealBook, type Moment } from './planetReply';
import { tale } from './planetMorning';
import { picked } from './planetStory';
import { koreaDay } from './studyVisits';

const today=koreaDay();
const midnight=today*86400000-9*3600000;
const seed=tale(36,0);
const id='b'.repeat(32);
function child(lessons=99) {
  return journal({week:{steps:Array(lessons).fill(6),planetV1:{0:{pick:1,at:1},36:{pick:0,at:2}}}});
}
function roundTrip(record:ReturnType<typeof child>) {
  const saved=cloudJournal(record);
  return parseFamily({wordverseV1:{[id]:{name:'여름',planet:0,...saved}}}).children[0].book;
}

it('requires 99 completed days before choosing, and 100 before opening the finished book',()=>{
  const week=child(98).week;
  const place:Moment={kind:'place',index:0,scene:'1'};
  expect(albumMoments(week)).toEqual([]);
  expect(chooseFavorite(week,place)).toBe(false);
  week.steps[98]=6;
  expect(chooseFavorite(week,place)).toBe(true);
  week.steps[99]=5;
  expect(hundredPages(week,'여름')).toEqual([]);
  week.steps[99]=6;
  const pages=hundredPages(week,'여름');
  expect(pages.at(-2)?.heart).toBe(true);
  expect(pages.at(-1)?.favorite).toBe(true);
  expect(pages.at(-1)?.lines.join(' ')).toContain('문어');
});

it('keeps a chosen answer frozen even if the world or the reply is changed later',()=>{
  const record=child(), book=record.week;
  replyTo(book,seed,0,midnight+1);
  const choice=albumMoments(book)[0];
  expect(choice.kind).toBe('reply');
  expect(chooseFavorite(book,choice,midnight+2)).toBe(true);
  replyTo(book,seed,1,midnight+3);
  book.planetV1![0].pick=2;
  const remote=roundTrip(record).week;
  expect(albumMoments(remote)[0]).toEqual(choice);
  remote.steps[99]=6;
  sealBook(remote,midnight+4);
  const end=hundredPages(remote,'여름',midnight+5).at(-1)!;
  expect(end.lines.join(' ')).toContain('물을 줄게');
  expect(end.lines.join(' ')).not.toContain('햇빛을 비춰 줄게');
  expect(picked(end.book,0)).toBe(1);
  expect(end.note).not.toContain('내일');
});

it('does not allow a future outcome and can put the selected next day illustration last',()=>{
  const record=child(), book=record.week;
  replyTo(book,seed,1,midnight-1);
  const news:Moment={kind:'news',stamp:book.albumV1![today-1]};
  expect(chooseFavorite(book,news,midnight-1)).toBe(false);
  expect(chooseFavorite(book,news,midnight)).toBe(true);
  book.steps[99]=6;
  const pages=hundredPages(roundTrip(record).week,'여름');
  const last=pages.at(-1)!;
  expect(last.seal).toBe('wing');
  expect(last.lines.join(' ')).toContain('나비');
  expect(pages.filter(p=>p.lines.includes(last.lines[0]))).toHaveLength(1);
});

it('offers earned places with no letters or decoration and never chooses for a child',()=>{
  const book=journal({week:{steps:Array(100).fill(6)}}).week;
  const places=albumMoments(book);
  expect(places.length).toBeGreaterThan(1);
  expect(places.every(m=>m.kind==='place')).toBe(true);
  expect(hundredPages(book,'여름').at(-1)?.heart).toBe(true);
  expect(chooseFavorite(book,places[2])).toBe(true);
  expect(hundredPages(book,'여름').at(-1)?.label).toContain(momentPage(places[2]).label);
});

it('persists the latest deliberate change across devices and excludes old records after reset',()=>{
  const phone=child(), computer=child();
  const options=albumMoments(phone.week);
  chooseFavorite(phone.week,options[0],midnight+1);
  chooseFavorite(computer.week,options[1],midnight+2);
  const merged=combine(computer,phone);
  expect(roundTrip(merged).week.favoriteV1?.moment).toEqual(options[1]);
  expect(combine(phone,computer).week.favoriteV1).toEqual(merged.week.favoriteV1);
  expect(combine(merged,journal({afterReset:true,week:{steps:phone.week.steps}})).week.favoriteV1).toBeUndefined();
  const result=parseFamily({wordverseV1:{[id]:{name:'하늘',planet:0,...cloudJournal(merged),bookV2:child()}}});
  expect(result.children[0].book.week.favoriteV1).toBeUndefined();
});

it('rejects unknown kinds, impossible illustrations, future edits and spoofed branches',()=>{
  const book=child(100).week;
  for (const moment of [{kind:'place',index:1,scene:'<>'},{kind:'place',index:99,scene:'.'.repeat(100)},
    {kind:'raw',html:'<img>'},{kind:'news'},{kind:'reply',stamp:{at:1,sign:'__proto__'}}]) {
    expect(favoriteRecord(book.steps,today,{moment,at:midnight})).toEqual({});
  }
  expect(favoriteRecord(book.steps,today,{at:midnight+86400000,moment:albumMoments(book)[0]})).toEqual({});
});
