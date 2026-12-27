import { expect, it } from 'vitest';
import { canDeliver, cleanLetter, deliveredPage, parentLetter, readParentLetter } from './parentLetter';
import { hundredPages } from './planetPages';
import { journal, cloudJournal, parseFamily } from './journal';
import { koreaDay } from './studyVisits';
import { replyTo } from './planetReply';
import { tale } from './planetMorning';
import { picked } from './planetStory';

const start=koreaDay()*86400000-9*3600000;
const steps=Array(100).fill(6);
const name='해님';
function story() {
  const book=journal({week:{steps,planetV1:{0:{pick:1,at:1},36:{pick:0,at:10}},planetName:{day:36,pick:0,at:10}}});
  replyTo(book.week,tale(36,0),1,start-1000);
  return book;
}
it('preserves the chosen illustration independently of later changes and keeps parent text out of the book',()=>{
  const book=story();
  const pages=hundredPages(book.week,name);
  const news=pages.find(p=>p.seal==='wing')!;
  const letter=parentLetter(news,'  네가 들려준 나비 이야기.\n고마워!  ',start+200);
  book.week.planetV1![0].pick=2;
  const child={name,planet:1,...cloudJournal(book),parentLetterV1:{source:'book',...letter}};
  const data=parseFamily({wordverseV1:{['a'.repeat(32)]:child}}).children[0];
  const view=deliveredPage(data.parentLetter!);
  expect(view.seal).toBe('wing');
  expect(picked(view.book,0)).toBe(1);
  expect(view.lines).toEqual(['네가 들려준 나비 이야기.\n고마워!']);
  expect(JSON.stringify(data.book)).not.toContain('네가 들려준');
  expect(JSON.stringify(hundredPages(data.book.week,name))).not.toContain('네가 들려준');
  expect(parseFamily({wordverseV1:{['a'.repeat(32)]:{...child,bookV2:book}}}).children[0].parentLetter).toBeUndefined();
});
it('restores every spread including a named heart and rejects corrupted artwork',()=>{
  const book=story();
  for (const page of hundredPages(book.week,name)) {
    const message={...parentLetter(page,'가족의 편지'),source:'bookV2'};
    const saved=readParentLetter(message,'bookV2',steps)!;
    expect(saved).toBeDefined();
    expect(deliveredPage(saved).title).toBe(page.title);
    if(page.heart) expect(deliveredPage(saved).book.planetName).toEqual(book.week.planetName);
    expect(readParentLetter(message,'book',steps)).toBeUndefined();
    expect(readParentLetter(message,'bookV2',steps.slice(1))).toBeUndefined();
    for(const bad of [{focus:-1},{scene:'<?>'},{seal:'__proto__'}])
      expect(readParentLetter({...message,picture:{...message.picture,...bad}},'bookV2',steps)).toBeUndefined();
  }
});
it('delivers only upon the 101st exploration, a later return or a later lesson, never on incomplete progress',()=>{
  const book=story().week;
  const message=parentLetter(hundredPages(book,name)[0],'자랑스러워',start+1);
  expect(canDeliver(book,message,99,start+2)).toBe(false);
  expect(canDeliver(book,message,100,start+2)).toBe(true);
  expect(canDeliver(book,message,-1,start+86400000)).toBe(true);
  expect(canDeliver(book,undefined,100,start+2)).toBe(false);
  book.steps[100]=1;
  expect(canDeliver(book,message,-1,start+2)).toBe(true);
  book.steps[30]=1;
  expect(canDeliver(book,message,100,start+86400000)).toBe(false);
});
it('normalizes short Korean letters, preserves lines and rejects invisible or oversized text',()=>{
  expect(cleanLetter('  가\r\n나  ')).toBe('가\n나');
  for (const invalid of ['   ','\u200b','<\u0000>','가'.repeat(241),null]) expect(cleanLetter(invalid)).toBe('');
  expect(cleanLetter('가'.repeat(240)).length).toBe(240);
});
