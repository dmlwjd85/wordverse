import { days } from './expedition';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  journal,
  parseFamily,
  loginEmail,
  completed,
  combine,
  mergeGuest,
  guestToMerge,
  saveGuest,
  guestBook,
  markGuestLinked,
  type Child,
  type Journal,
} from './journal';
import { Outbox } from './sync';

const child = (id: string, book = journal()): Child => ({
  id,
  name: '반짝',
  planet: 1,
  createdAt: 1,
  book,
});
const id = 'a'.repeat(32);
const bookAt = (n: number) => journal({ week: { steps: [n] }, updatedAt: n });

describe('픽쳐북과 연결한 아이의 우주', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('픽쳐북의 아이디 규칙을 따르고 잘못된 프로필과 자유 입력은 무시한다', () => {
    expect(loginEmail(' Sky7 ')).toBe('sky7@picbook.example.com');
    expect(loginEmail('누구@test.test')).toBeNull();
    const data = parseFamily({
      nickname: '부모',
      wordverseV1: {
        [id]: {
          ...child(id),
          book: { input: '보내지 않기', stars: { found: ['수나무', 'abcdef', '수나무'] } },
        },
        bad: child(id),
        ['c'.repeat(32)]: { ...child(id), planet: 9 },
      },
    });
    expect(data.children).toHaveLength(1);
    expect(data.children[0].book.stars.found).toEqual(['수물', '수나무']);
    expect(JSON.stringify(data)).not.toContain('보내지 않기');
  });
  it('7일 기록을 살리고 서로 다른 기기에서 모은 별, 숨은 낱말과 진도를 합친다', () => {
    const old = journal({
      week: { steps: [6, 6, 6, 6, 6, 6, 6], below: true },
      stars: { rare: true },
      updatedAt: 2,
    });
    const newer = journal({
      week: { steps: [1, 0, 0, 0, 0, 0, 0, 2], last: 7 },
      treasures: ['강풍/세다'],
      stars: { found: ['상위'], current: '상위' },
      updatedAt: 3,
    });
    const merged = combine(old, newer);
    expect(merged.week.steps).toHaveLength(days.length);
    expect(completed(merged)).toBe(44);
    expect(merged.week.below).toBe(true);
    expect(merged.week.last).toBe(7);
    expect(merged.stars.found).toEqual(['수물', '수나무', '상위']);
    expect(merged.stars.current).toBe('상위');
    expect(merged.treasures).toEqual(newer.treasures);
    expect(combine(merged, old)).toEqual(merged);
  });
  it('확인한 기기 진도만 새 우주에 합치며 중복 문제, 복습, 다른 날의 기록을 보존한다', () => {
    const account = journal({
      afterReset: true,
      week: { steps: [6, 1], retry: ['basic-1-1'] },
      stars: { found: ['상위'] },
    });
    const device = journal({
      week: { steps: [2, 6], retry: ['basic-2-1'] },
      stars: { found: ['수나무'] },
    });
    expect(combine(account, device)).toEqual(account);
    const both = mergeGuest(account, device);
    expect(both.afterReset).toBe(true);
    expect(both.week.steps.slice(0, 2)).toEqual([6, 6]);
    expect(both.week.retry).toEqual(['basic-1-1', 'basic-2-1']);
    expect(both.stars.found).toEqual(['수물', '상위', '수나무']);
    expect(mergeGuest(both, device)).toEqual(both);
    expect(device.afterReset).toBeUndefined();
    expect(account.week.steps[1]).toBe(1);
  });
  it('승인한 기기 기록은 지우거나 다른 아이에게 다시 제안하지 않고 새 진도는 따로 물어본다', () => {
    const mem = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => mem.get(k),
      setItem: (k: string, v: string) => mem.set(k, v),
      removeItem: (k: string) => mem.delete(k),
    });
    saveGuest(bookAt(2));
    const initial = guestToMerge()!;
    expect(completed(initial)).toBe(2);
    saveGuest(bookAt(3));
    markGuestLinked(initial);
    expect(completed(guestToMerge()!)).toBe(3);
    markGuestLinked(guestToMerge()!);
    expect(guestToMerge()).toBeUndefined();
    expect(completed(guestBook())).toBe(3);
    saveGuest(bookAt(5));
    expect(completed(guestToMerge()!)).toBe(5);
  });
  it('저장에 실패한 기록은 같은 부모와 아이의 우주에서만 복구한다', async () => {
    const mem = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => mem.get(key),
      setItem: (key: string, val: string) => mem.set(key, val),
      removeItem: (key: string) => mem.delete(key),
    });
    const status = vi.fn();
    const queue = new Outbox(
      'A',
      async () => {
        throw Error('offline');
      },
      status,
    );
    queue.stage(id, bookAt(3));
    await vi.waitFor(() => expect(status).toHaveBeenLastCalledWith('waiting'));
    queue.close();
    const send = vi.fn(async (i: string, b: Journal) => child(i, b));
    new Outbox('B', send, status).recover([child(id)]);
    const fresh = new Outbox('A', send, status);
    fresh.recover([child('b'.repeat(32))]);
    expect(send).not.toHaveBeenCalled();
    fresh.recover([child(id)]);
    await vi.waitFor(() => expect(mem.size).toBe(0));
    expect(send).toHaveBeenCalledWith(id, bookAt(3));
  });
  it('오프라인 꾸미기를 재시작 후 다른 기기와 합치고 전송한 기록만 비운다', async () => {
    const mem = new Map<string,string>();
    vi.stubGlobal('localStorage', {
      getItem: (k:string)=>mem.get(k),
      setItem: (k:string,v:string)=>mem.set(k,v),
      removeItem: (k:string)=>mem.delete(k),
    });
    const first = journal({week:{steps:[6], planetV1:{0:{pick:2,at:41}}}});
    const other = journal({week:{steps:[6,6], planetV1:{1:{pick:1,at:49}}}});
    const stale = new Outbox('test', async () => {throw Error('offline');}, () => {});
    stale.stage(id, first);
    stale.close();
    const send = vi.fn(async (i:string,b:Journal)=>child(i,b));
    const resumed = new Outbox('test',send,()=>{});
    resumed.recover([child(id,other)]);
    await vi.waitFor(()=>expect(mem.size).toBe(0));
    expect(send.mock.calls[0][1].week.planetV1).toEqual({0:{pick:2,at:41},1:{pick:1,at:49}});
    resumed.recover([child(id,other)]);
    expect(send).toHaveBeenCalledTimes(1);
    resumed.close();
  });
  it('저장 실패 뒤 자동 재시도하며 같은 가족의 다른 아이를 막지 않는다', async () => {
    vi.useFakeTimers();
    const saved: string[] = [];
    let interrupted = true;
    const q = new Outbox('retry', async (key, b) => {
      if (key === 'first' && interrupted) throw Error('temporary');
      saved.push(key);
      return child(key, b);
    }, () => {});
    try {
      q.stage('first', bookAt(1));
      q.stage('second', bookAt(2));
      await vi.advanceTimersByTimeAsync(10);
      expect(saved).toEqual(['second']);
      interrupted = false;
      await vi.advanceTimersByTimeAsync(3000);
      expect(saved).toEqual(['second', 'first']);
      interrupted = true;
      q.stage('first', bookAt(3));
      await vi.advanceTimersByTimeAsync(10);
      q.close();
      interrupted = false;
      await vi.advanceTimersByTimeAsync(65000);
      expect(saved).toEqual(['second', 'first']);
    } finally {
      q.close();
      vi.useRealTimers();
    }
  });
  it('저장 중 추가로 푼 문제와 다른 아이의 진도를 모두 보낸다', async () => {
    const saved: string[] = [];
    const queue = new Outbox(
      'A',
      async (i, b) => {
        saved.push(i + ' ' + completed(b));
        return child(i, b);
      },
      () => {},
    );
    queue.stage('하늘', bookAt(1));
    queue.stage('하늘', bookAt(2));
    queue.stage('바다', bookAt(4));
    await vi.waitFor(() => expect(saved).toEqual(['하늘 1', '하늘 2', '바다 4']));
  });
});
