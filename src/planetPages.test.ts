import { expect, it } from 'vitest';
import { combine, cloudJournal, journal, parseFamily } from './journal';
import { morning, tale, signs } from './planetMorning';
import { albumRecord, paths, replyTo, restore, sealBook } from './planetReply';
import { exchange, hundredPages, memories } from './planetPages';
import { picked, planets, type PlanetBook } from './planetStory';
import { koreaDay } from './studyVisits';

const today=koreaDay();
const start=today*86400000-9*3600000;
const day=86400000;
const steps=planets.map(()=>6);
const seed=tale(36,0);
const childId='a'.repeat(32);
const load=(obj:object)=>parseFamily({wordverseV1:{[childId]:{name:'가을',planet:1,...obj}}}).children[0].book.week;

it('keeps the actual scene, reply and next morning when an older scene is redesigned',()=>{
  const book:PlanetBook={steps,planetV1:{0:{pick:1,at:1},36:{pick:0,at:2}}};
  replyTo(book,seed,0,start-1000);
  const stamp=memories(book)[0];
  expect(exchange(stamp,today-1)).toHaveLength(1);
  expect(exchange(stamp,today)[1].lines).toEqual([paths[seed.sign][0][3]]);
  book.planetV1![0].pick=2;
  book.planetV1![36].pick=1;
  const next=morning(book,start)!;
  replyTo(book,next,1,start+30);
  const [first,second]=memories(book).map(s=>exchange(s)[0]);
  expect(picked(first.book,0)).toBe(1);
  expect(picked(second.book,0)).toBe(2);
  expect(picked(second.book,36)).toBe(0);
  expect(second.lines[0]).toContain(next.answer);
  expect(second.note).toContain('내일');
  expect(exchange(memories(book)[1],today+1)).toHaveLength(2);
});

it('merges the last same-day choice offline and retains older records outside the inbox',()=>{
  const a=journal({week:{steps}}), b=journal({week:{steps}});
  replyTo(a.week,seed,0,start-7*day);
  replyTo(a.week,seed,0,start+1);
  replyTo(b.week,seed,1,start+3);
  const both=combine(a,b);
  expect(both.week.albumV1).toEqual(combine(b,a).week.albumV1);
  const remote=cloudJournal(both);
  const result=load(remote);
  expect(memories(result).map(s=>s.choice)).toEqual([0,1]);
  expect(memories(result)[1].scene).toBeTruthy();
  expect(Object.keys(result.repliesV1!)).toHaveLength(1);
  expect(load({...remote,bookV2:{week:{steps}}}).albumV1).toBeUndefined();
  expect(combine(both,journal({afterReset:true,week:{steps}})).week.albumV1).toBeUndefined();
});

it('recovers historical mail, refuses malformed entries and never backfills a fabricated scene',()=>{
  const stamp={...seed,choice:1,at:start-5*day};
  const key=today-5;
  const week=load({book:{week:{steps}},mailV1:{source:'book',repliesV1:{[key]:stamp}}});
  expect(week.repliesV1).toBeUndefined();
  expect(exchange(memories(week)[0])[0].note).toContain('다시 그린');
  expect(albumRecord(steps,today,{[key]:{...stamp,scene:'<img>'}}).albumV1![key].scene).toBeUndefined();
  for (const bad of [{index:-1},{choice:2},{pick:300},{sign:'__proto__'},{at:1}])
    expect(albumRecord(steps,today,{[key]:{...stamp,...bad}})).toEqual({});
  expect(albumRecord(steps,today-6,{[key]:stamp})).toEqual({});
});

it('gates the book on all 100 lessons, including returning learners with no replies',()=>{
  const book={steps:[...steps]};
  book.steps[52]=5;
  expect(hundredPages(book,'가을')).toEqual([]);
  book.steps[52]=6;
  const pages=hundredPages(book,'가을');
  expect(pages[0].lines[0]).toContain('가을');
  expect(pages.at(-1)?.heart).toBe(true);
  expect(pages.some(p=>p.seal)).toBe(false);
});

it('preserves the named edition after the hundredth lesson and omits later answers',()=>{
  const book=journal({week:{steps,planetV1:{0:{pick:2,at:1},36:{pick:0,at:2}},planetName:{day:36,pick:0,at:2}}});
  replyTo(book.week,seed,1,start-day);
  sealBook(book.week,start);
  const initial=hundredPages(book.week,'가을');
  expect(initial[0].lines[0]).toContain('날개 물고기');
  expect(initial.some(p=>p.lines.includes(paths[seed.sign][1][3]))).toBe(true);
  book.week.planetV1![0].pick=0;
  replyTo(book.week,tale(54,0),0,start+100);
  sealBook(book.week,start+200);
  const roundTrip=load(cloudJournal(book));
  expect(hundredPages(roundTrip,'가을')).toEqual(initial);
  expect(restore(roundTrip.editionV1!.scene).steps).toHaveLength(100);
  expect(memories(roundTrip)).toHaveLength(2);
});

it('retains a full year and all sixteen branches without putting artwork in the family document',()=>{
  const book=journal({week:{steps}});
  for(let i=0;i<365;i++) replyTo(book.week,{...tale(i,0),sign:signs[i%8]},i%16<8?0:1,start-(365-i)*day);
  const cloud=cloudJournal(book);
  const history=memories(load(cloud));
  expect(history).toHaveLength(365);
  expect(new Set(history.map(s=>exchange(s)[1].lines[0])).size).toBe(16);
  expect(JSON.stringify(cloud.keepsakesV1).length).toBeLessThan(120000);
});
