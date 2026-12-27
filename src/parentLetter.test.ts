import { expect, it } from 'vitest';
import { canDeliver, cleanLetter, deliveredPage, familyScenes, parentLetter, readParentLetter } from './parentLetter';
import { hundredPages } from './planetPages';
import { journal, cloudJournal, parseFamily } from './journal';
import { koreaDay } from './studyVisits';
import { chooseFavorite, replyTo, snapshot } from './planetReply';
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

it('treats both appearances of the same place alike and freezes the pair across devices',()=>{
  const week=story().week;
  chooseFavorite(week,{kind:'place',index:36,scene:snapshot(week,36)},start);
  const pages=hundredPages(week,name);
  const body=pages.find(p=>!p.favorite && p.focus===36 && p.moment?.kind==='place')!;
  const sent=[body,pages.at(-1)!,pages.find(p=>p.cover)!,pages.find(p=>p.heart)!]
    .map(p=>parentLetter(p,'편지',start+10,week.favoriteV1));
  chooseFavorite(week,{kind:'place',index:0,scene:'1'},start+20);
  const pairs=sent.map(letter=>{
    const copy=JSON.parse(JSON.stringify({...letter,source:'book'}));
    return familyScenes(week,readParentLetter(copy,'book',steps)!)!;
  });
  expect(pairs.map(pair=>pair.same)).toEqual([true,true,false,false]);
  expect(pairs.every(pair=>pair.child.title.includes('체온'))).toBe(true);
  expect(pairs[0].parent.title).toBe(pairs[1].child.title);
  expect(pairs[0].parent.book.planetV1).toEqual(pairs[1].child.book.planetV1);
  expect(pairs[3].parent.heart).toBe(true);
  sent[3].picture.pair!.same=true;
  expect(familyScenes(week,sent[3])).toBeUndefined();
});

it('distinguishes a reply from a place and its next-day result even with the same underlying planet',()=>{
  const week=story().week;
  const stamp=week.albumV1![koreaDay()-1];
  chooseFavorite(week,{kind:'reply',stamp},start);
  const pages=hundredPages(week,name);
  for(const kind of ['place','reply','news']) {
    const page=pages.find(p=>!p.favorite && p.moment?.kind===kind && p.focus===36)!;
    const letter=parentLetter(page,'편지',start+1,week.favoriteV1);
    const pair=familyScenes(week,readParentLetter({...letter,source:'book'},'book',steps)!)!;
    expect(pair.same).toBe(kind==='reply');
    expect(pair.child.seal).toBe('sprout');
    if(kind==='news') expect(pair.parent.seal).toBe('wing');
  }
  chooseFavorite(week,{kind:'news',stamp},start+2);
  const page=hundredPages(week,name).at(-1)!;
  expect(familyScenes(week,parentLetter(page,'편지',start+3,week.favoriteV1))?.same).toBe(true);
});

it('keeps a solo letter intact if the child did not choose, chose later or has damaged comparison data',()=>{
  const week=story().week;
  const letter=parentLetter(hundredPages(week,name)[0],'간직해 줘',start+1);
  chooseFavorite(week,{kind:'place',index:0,scene:'1'},start+2);
  for(const pair of [null,undefined,{}, {same:true,favorite:{at:start,moment:{kind:'place',index:99,scene:'!'}}}]) {
    const copy=readParentLetter({...letter,source:'book',picture:{...letter.picture,pair}},'book',steps)!;
    expect(familyScenes(week,copy)).toBeUndefined();
    expect(deliveredPage(copy).lines).toEqual(['간직해 줘']);
  }
});

it('compares an older letter only when the original scene can still be recovered',()=>{
  const week=story().week;
  chooseFavorite(week,{kind:'place',index:0,scene:'1'},start);
  const pages=hundredPages(week,name,start+2);
  for(const page of [pages[0],pages[2],pages.at(-1)!]) {
    const old=parentLetter(page,'지난 편지',start+2);
    delete old.picture.pair;
    const saved=readParentLetter({...old,source:'book'},'book',steps)!;
    expect(familyScenes(week,saved)?.same).toBe(!page.cover);
    saved.picture.label='다른 날';
    expect(familyScenes(week,saved)).toBeUndefined();
  }
});
