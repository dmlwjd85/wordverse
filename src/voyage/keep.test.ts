import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setSpaceCloud } from '../spaceCloud';
import { lower, mergeBook, newBook, readBook, sameBook, writeBook, type Book } from './book';
import { noTune, spentOn, tuneCost } from './fleet';
import { games } from './games';
import { Keep } from './keep';

const book = (change: (b: Book) => void, from = newBook()) => {
  const b = readBook(structuredClone(from));
  change(b);
  return readBook(b);
};

describe('수중 열차', () => {
  it('옛 우주 저장은 설계도부터, 완료된 열차는 한 대만 남는다', () => {
    expect(readBook('{"candies":31}')).toMatchObject({ subsea: 0, candies:31 });
    for(const value of [-1, 1.5, 5, null, '4', true]) expect(readBook({subsea:value}).subsea).toBe(0);
    for(const step of [0,1,2,3,4]) {
      const record=book(b=>{ b.subsea=step; });
      expect(readBook(writeBook(record,'s')).subsea).toBe(step);
      const launched=book(b=>{b.subsea=4;});
      expect(mergeBook(launched,newBook(),record).subsea).toBe(4);
      expect(mergeBook(record,newBook(),launched).subsea).toBe(4);
    }
  });
});
describe('놀이 기록 합치기', () => {
  it('두 기기에서 따로 놀아도 모은 것을 잃지 않는다', () => {
    const base = book((b) => { b.candies = 100; b.finds = ['a_drop']; b.yard.fuel = 0.8; });
    const school = book((b) => { b.candies = 150; b.finds.push('u_ring'); b.yard.fuel = 0.5; b.yard.opened = ['s1']; }, base);
    const home = book((b) => { b.candies = 130; b.finds.push('k_ticket'); b.yard.ship = 's2'; b.yard.fuel = 0.7; b.friends = ['fox']; }, base);
    const m = mergeBook(home, base, school);
    expect(m.candies).toBe(180);
    expect(m.finds).toEqual(['a_drop', 'k_ticket', 'u_ring']);
    expect(m.friends).toEqual(['fox']);
    expect(m.yard.ship).toBe('s2');
    expect(m.yard.opened).toEqual(['s1']);
    expect(m.yard.fuel).toBeCloseTo(0.4);
  });
  it('이 기기에서 바꾸지 않은 것은 계정의 것을 따른다', () => {
    const base = newBook(), theirs = book((b) => { b.yard.ship = 'h3'; b.tail = 2; b.yard.look = { h3: { paint: 2, lamp: 1, mascot: 'u_ring' } }; b.yard.gear = { h3: 2 }; });
    expect(sameBook(mergeBook(newBook(), base, theirs), theirs)).toBe(true);
    const undo = mergeBook(newBook(), theirs, theirs);
    expect(undo.yard.gear).toEqual({});
    expect(undo.tail).toBe(0);
  });
  it('같은 부품을 두 기기에서 사도 값은 한 번만 치른다', () => {
    const tuned = book((b) => { b.candies = 100; b.yard.tune = { boat: { ...noTune(), speed: 2 } }; b.yard.spent = tuneCost[0] + tuneCost[1]; });
    const other = book((b) => { b.candies = 100; b.yard.tune = { boat: { ...noTune(), speed: 1, tank: 1 } }; b.yard.spent = tuneCost[0] * 2; });
    const m = mergeBook(tuned, book((b) => { b.candies = 100; }), other);
    expect(m.yard.tune.boat).toMatchObject({ speed: 2, tank: 1 });
    expect(m.yard.spent).toBe(tuneCost[0] * 2 + tuneCost[1]);
    expect(spentOn({})).toBe(0);
  });
  it('놓친 문제는 맞혀서 지운 것도 옮긴다', () => {
    const base = book((b) => { b.yard.miss = { 'word/수영': 1, 'word/해상': 2 }; });
    const mine = book((b) => { b.yard.miss = { 'word/해상': 2 }; }, base), theirs = book((b) => { b.yard.miss['root/수상/0'] = 2; }, base);
    expect(mergeBook(mine, base, theirs).yard.miss).toEqual({ 'root/수상/0': 2, 'word/해상': 2 });
  });
  it('미니게임은 더 좋은 기록을 남긴다', () => {
    expect([...lower]).toEqual(games.filter((g) => g.less).map((g) => g.id));
    const m = mergeBook(book((b) => { b.best = { race: 40, rail: 5 }; }), newBook(), book((b) => { b.best = { race: 30, rail: 7, echo: 2 }; }));
    expect(m.best).toEqual({ race: 30, rail: 7, echo: 2 });
  });
  it('망가진 기록도 빈 기록으로 읽는다', () => {
    for (const bad of [undefined, null, '{{', 7, [], '{"candies":-3,"finds":"x","yard":null,"best":[]}']) expect(sameBook(readBook(bad), newBook())).toBe(true);
    const b = book((x) => { x.candies = 9; x.finds = ['b', 'a']; });
    expect(sameBook(readBook(writeBook(b, 'm1')), b)).toBe(true);
    expect(readBook(writeBook(b, 'm1')).mark).toBe('m1');
  });
});

/** 계정 한 칸과 기기 하나를 흉내 낸다. */
class Shelf {
  stored: string | undefined;
  writes = 0;
  fail: '' | 'before' | 'after' = '';
  during?: () => void;
  link(id: string) {
    setSpaceCloud({
      id,
      sync: async (merge) => {
        await Promise.resolve();
        if (this.fail === 'before') throw Error('offline');
        const next = merge(this.stored);
        this.during?.();
        if (next !== undefined) {
          this.stored = next;
          this.writes++;
        }
        if (this.fail === 'after') throw Error('lost');
      },
    });
  }
  get book() {
    return readBook(this.stored);
  }
}
const device = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m };
};
describe('계정에 저장하기', () => {
  let a: ReturnType<typeof device>;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('document', { hidden: false, addEventListener() {} });
    vi.stubGlobal('addEventListener', () => {});
    vi.stubGlobal('navigator', { onLine: true });
    vi.stubGlobal('localStorage', (a = device()));
    setSpaceCloud();
  });
  afterEach(() => {
    setSpaceCloud();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const settle = () => vi.advanceTimersByTimeAsync(0);
  it('아이별 낱말길은 답이 끊겨도 중복 저장되지 않고 다른 기기에서 이어진다', async () => {
    const first = new Shelf(), second = new Shelf(), store = new Keep();
    first.link('family:one');
    store.open();
    await settle();
    first.fail = 'after';
    store.set('roads',JSON.stringify({ 수상: 5 }),true);
    await store.sync();
    first.fail = '';
    await store.sync();
    expect(first.book.roads).toEqual({ 수상: 5 });
    second.link('family:two');
    await settle();
    expect(store.json('roads')).toEqual({});
    store.set('roads',JSON.stringify({ 수상: 1 }),true);
    await store.sync();
    expect(second.book.roads).toEqual({ 수상: 1 });
    vi.stubGlobal('localStorage',device());
    first.link('family:one');
    await settle();
    expect(store.json('roads')).toEqual({ 수상: 5 });
  });
  it('keeps a course and story with its child, including after opening a different device', async () => {
    const first=new Shelf(), second=new Shelf(), store=new Keep();
    first.link('family:one');
    store.open();
    await settle();
    const mine=[{title:'바다 편지',stops:[{key:'star:수水',line:'편지가 왔어!', land:'sea'}]},null,null];
    store.set('courses',JSON.stringify(mine),true);
    await vi.advanceTimersByTimeAsync(15500);
    expect(first.book.courses).toEqual(mine);
    second.link('family:two');
    await settle();
    expect(store.json('courses')).toEqual([null,null,null]);
    store.set('courses',JSON.stringify([{title:'겨울',stops:[{key:'star:설雪',line:''}]}]),true);
    await vi.advanceTimersByTimeAsync(15500);
    expect(second.book.courses[0]?.title).toBe('겨울');
    vi.stubGlobal('localStorage',device());
    first.link('family:one');
    await settle();
    expect(store.json('courses')).toEqual(mine);
  });
  it('첫 도면을 수업에서 발견한 뒤 우주를 열어도 아이별로 한 번만 이어진다', async () => {
    const older = new Shelf(), younger = new Shelf(), deviceOne = new Keep();
    older.link('family:one');
    deviceOne.open();
    await settle();
    deviceOne.set('workshop', JSON.stringify(['found:train']), true);
    const update = vi.fn();
    deviceOne.open(update);
    await vi.advanceTimersByTimeAsync(15500);
    expect(older.book.workshop).toEqual(['found:train']);
    younger.link('family:two');
    await settle();
    expect(update).toHaveBeenCalledTimes(1);
    expect(deviceOne.json('workshop')).toEqual([]);
    deviceOne.set('workshop', JSON.stringify(['found:ice']), true);
    await vi.advanceTimersByTimeAsync(15500);
    expect(younger.book.workshop).toEqual(['found:ice']);
    older.link('family:one');
    await settle();
    expect(deviceOne.json('workshop')).toEqual(['found:train']);
  });
  it('아이별 실험 별을 따로 저장하고 같은 아이의 다른 기기로 이어 준다', async () => {
    const older = new Shelf(),
      younger = new Shelf(),
      first = new Keep();
    older.link('family:one');
    first.open(() => {});
    await settle();
    first.set('workshop', JSON.stringify(['수압/물', '방수/막다']), true);
    await vi.advanceTimersByTimeAsync(15500);
    expect(older.book.workshop).toEqual(['방수/막다', '수압/물']);
    younger.link('family:two');
    await settle();
    expect(first.json('workshop')).toEqual([]);
    first.set('workshop', JSON.stringify(['수압/물']), true);
    await vi.advanceTimersByTimeAsync(15500);
    expect(younger.book.workshop).toEqual(['수압/물']);
    vi.stubGlobal('localStorage', device());
    const other = new Keep();
    older.link('family:one');
    other.open(() => {});
    await settle();
    expect(other.json('workshop')).toEqual(['방수/막다', '수압/물']);
  });
  it('학교에서 놀고 집에서 이어 논다', async () => {
    const shelf = new Shelf(), school = new Keep();
    shelf.link('p:kid');
    school.open(() => {});
    await settle();
    school.set('candies', '40');
    school.set('yard', JSON.stringify({ ship: 's1', fuel: 0.6, opened: ['s1'] }), true);
    expect(shelf.writes).toBe(0);
    await vi.advanceTimersByTimeAsync(15000);
    expect(shelf.book).toMatchObject({ candies: 40, yard: { ship: 's1', fuel: 0.6 } });
    // 집의 다른 기기
    vi.stubGlobal('localStorage', device());
    const home = new Keep(), adopt = vi.fn();
    home.open(adopt);
    await settle();
    expect(adopt).toHaveBeenCalledTimes(1);
    expect(home.get('candies')).toBe('40');
    expect(JSON.parse(home.get('yard')!)).toMatchObject({ ship: 's1', fuel: 0.6 });
  });
  it('자주 바뀌어도 1분에 한 번 안팎으로만 적는다', async () => {
    const shelf = new Shelf(), k = new Keep();
    shelf.link('p:kid');
    k.open(() => {});
    await settle();
    for (let i = 1; i <= 600; i++) {
      k.set('candies', String(i));
      await vi.advanceTimersByTimeAsync(1000);
    }
    expect(shelf.writes).toBeLessThanOrEqual(11);
    expect(shelf.writes).toBeGreaterThanOrEqual(9);
    await vi.advanceTimersByTimeAsync(60000);
    expect(shelf.book.candies).toBe(600);
  });
  it('저장은 됐는데 답을 못 받아도 두 번 더하지 않는다', async () => {
    const shelf = new Shelf(), k = new Keep();
    shelf.link('p:kid');
    k.open(() => {});
    await settle();
    k.set('candies', '50');
    shelf.fail = 'after';
    await vi.advanceTimersByTimeAsync(60000);
    expect(shelf.book.candies).toBe(50);
    k.set('candies', '70');
    shelf.fail = '';
    await vi.advanceTimersByTimeAsync(120000);
    expect(shelf.book.candies).toBe(70);
  });
  it('연결이 끊겼다 돌아와도, 저장하는 사이에 더 모아도 잃지 않는다', async () => {
    const shelf = new Shelf(), k = new Keep();
    shelf.link('p:kid');
    shelf.fail = 'before';
    k.open(() => {});
    k.set('candies', '10');
    await vi.advanceTimersByTimeAsync(200000);
    expect(shelf.stored).toBeUndefined();
    shelf.fail = '';
    shelf.during = () => { shelf.during = undefined; k.set('candies', '25'); };
    await vi.advanceTimersByTimeAsync(900000);
    expect(shelf.book.candies).toBe(25);
    expect(k.get('candies')).toBe('25');
  });
  it('남매가 서로 다른 화물과 열차를 이어 간다', async () => {
    const first=new Shelf(),second=new Shelf(),k=new Keep();
    k.open(()=>{});
    first.link('p:first');
    await settle();
    k.set('subsea','4',true);
    await k.sync();
    second.link('p:second');
    await settle();
    expect(k.get('subsea')).toBe('0');
    k.set('subsea','1',true);
    await k.sync();
    first.link('p:first');
    await settle();
    expect(k.get('subsea')).toBe('4');
    expect(second.book.subsea).toBe(1);
    expect(first.book.subsea).toBe(4);
  });
  it('이 기기에서 놀던 것은 처음 로그인한 아이가 한 번만 이어받는다', async () => {
    a.setItem('malbit:space-candy:1', '33');
    a.setItem('malbit:space-finds:1', '["u_ring"]');
    const first = new Shelf(), second = new Shelf(), k = new Keep(), adopt = vi.fn();
    k.open(adopt);
    expect(k.get('candies')).toBe('33');
    first.link('p:one');
    await settle();
    expect(first.book).toMatchObject({ candies: 33, finds: ['u_ring'] });
    expect(k.get('candies')).toBe('33');
    second.link('p:two');
    await settle();
    expect(second.book.candies).toBe(0);
    expect(k.get('candies')).toBe('0');
    expect(first.book.candies).toBe(33);
    // 원본은 따로 남아 있다.
    expect(readBook(a.getItem('malbit:space-moved:1')).candies).toBe(33);
    setSpaceCloud();
    expect(k.get('candies')).toBeNull();
  });
  it('계정에 기록이 있는 아이에게는 손님이 놀던 것을 섞지 않는다', async () => {
    a.setItem('malbit:space-candy:1', '33');
    const shelf = new Shelf(), k = new Keep();
    shelf.stored = writeBook(book((b) => { b.candies = 5; }), 'x');
    k.open(() => {});
    shelf.link('p:one');
    await settle();
    expect(k.get('candies')).toBe('5');
    expect(shelf.writes).toBe(0);
    setSpaceCloud();
    expect(k.get('candies')).toBe('33');
  });
});
