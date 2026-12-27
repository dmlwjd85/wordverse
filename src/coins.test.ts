import { beforeEach, expect, it, vi } from 'vitest';
import { coinsLeft, lessonsDone } from './coins';
import { days } from './expedition';
import { journal, parseFamily, type Journal } from './journal';
import { update } from './picbook';
import { teenDays, teenSteps } from './teenSchedule';

const mock = vi.hoisted(() => {
  const state = { data: {} as Record<string, any>, user: { uid: 'member' } };
  class FieldPath {
    fields: string[];
    constructor(...keys: string[]) {
      this.fields = keys;
    }
  }
  const tx = {
    get: async () => ({
      exists: () => true,
      data: () => structuredClone(state.data),
      get: (key: FieldPath | string) =>
        structuredClone(
          (typeof key === 'string' ? [key] : key.fields).reduce((o, k) => o?.[k], state.data as any),
        ),
    }),
    update: (_: string, ...pairs: any[]) => {
      for (let i = 0; i < pairs.length; i += 2) {
        const path = typeof pairs[i] === 'string' ? [pairs[i]] : pairs[i].fields;
        let dest = state.data;
        for (const field of path.slice(0, -1)) dest = dest[field] ??= {};
        dest[path.at(-1)] = structuredClone(pairs[i + 1]);
      }
    },
  };
  return { state, FieldPath, tx };
});
vi.mock('firebase/app', () => ({ initializeApp: () => ({}) }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: mock.state.user }) }));
vi.mock('firebase/firestore/lite', () => ({
  getFirestore: () => ({}),
  serverTimestamp: () => ({ seconds: 123, nanoseconds: 0 }),
  doc: (_: unknown, path: string) => path,
  FieldPath: mock.FieldPath,
  runTransaction: async (_: unknown, fn: (tx: typeof mock.tx) => unknown) => fn(mock.tx),
}));

const a = 'a'.repeat(32), b = 'b'.repeat(32);
const book = (steps: number[], extra = {}): Journal => journal({ week: { steps, ...extra } });
const save = async (id: string, next: Journal) => {
  const saved = await update('member', id, { book: next });
  return 'coins' in saved ? saved.coins : undefined;
};
beforeEach(() => {
  const child = (name: string, steps: number[]) => ({ name, planet: 0, createdAt: 1, book: book(steps) });
  mock.state.data = {
    nickname: '보호자',
    playgroundV1: { hockey: { rev: 'keep' } },
    wordverseV1: { [a]: child('하늘', [6, 6, 5]), [b]: child('바다', []) },
  };
});

it('하루 수업의 마지막 별을 모을 때만 코인을 하나 받는다', async () => {
  expect(days[2].count).toBe(6);
  expect(await save(b, book([5]))).toEqual({ added: 0, have: 0 });
  expect(mock.state.data.wordverseV1[b].savedAt.seconds).toBe(123);
  expect(mock.state.data.coinsV1).toBeUndefined();
  expect(await save(b, book([6]))).toEqual({ added: 1, have: 1 });
  expect(await save(a, book([6, 6, 6]))).toEqual({ added: 1, have: 1 });
  expect(mock.state.data.coinsV1).toBeUndefined();
  expect(parseFamily(mock.state.data).children.map(c => c.balance)).toEqual([1, 1]);
  expect(mock.state.data.playgroundV1).toEqual({ hockey: { rev: 'keep' } });
});
it('복습하거나 같은 저장을 다시 보내도 코인이 늘지 않는다', async () => {
  await save(a, book([6, 6, 6]));
  expect(await save(a, book([6, 6, 6]))).toEqual({ added: 0, have: 1 });
  expect(await save(a, book([6, 2]))).toEqual({ added: 0, have: 1 });
  expect(mock.state.data.wordverseV1[a].coinsV1).toEqual({ got: 1 });
});
it('연결이 끊긴 동안 마친 수업은 한꺼번에 받고 놀이터가 쓴 수는 그대로 둔다', async () => {
  mock.state.data.coinsV1 = { got: 19, used: 6 };
  mock.state.data.wordverseV1[b].coinsV1 = { got: 4, used: 3, day: 20000, last: 'x' };
  expect(await save(b, book([6, 6, 6, 1]))).toEqual({ added: 3, have: 4 });
  expect(mock.state.data.wordverseV1[b].coinsV1).toEqual({ got: 7, used: 3, day: 20000, last: 'x' });
  expect(parseFamily(mock.state.data).children.find(c => c.id === b)?.balance).toBe(4);
  expect(parseFamily(mock.state.data).sharedCoins).toBe(13);
  expect(mock.state.data.coinsV1).toEqual({ got: 19, used: 6 });
});
it('로그인 전에 푼 기록을 합칠 때는 코인을 주지 않는다', async () => {
  const saved = await update('member', b, { device: book([6, 6]), reset: false });
  expect(saved).toMatchObject({ coins: { added: 0, have: 0 } });
  expect(mock.state.data.coinsV1).toBeUndefined();
  expect(await save(b, book([6, 6, 6]))).toEqual({ added: 1, have: 1 });
});
it('청소년편의 하루 수업도 센다', () => {
  const key = teenDays[0].key;
  expect(lessonsDone(book([], { teenV1: { [key]: teenSteps - 1 } }).week)).toBe(0);
  expect(lessonsDone(book([], { teenV1: { [key]: teenSteps } }).week)).toBe(1);
});
it('잘못된 값은 0개로 읽는다', () => {
  for (const raw of [undefined, null, {}, { got: 'many' }, { got: -2 }, { got: 1.5 }, { got: 1, used: 5 }])
    expect(coinsLeft(raw)).toBe(0);
});
it('통장에 새로 끝낸 과정과 일차, 잔액만 쓰고 복습·가져오기·형제는 구별한다', async () => {
  await save(a, book([6, 6, 6]));
  await save(a, book([6, 6, 6]));
  const log = () => mock.state.data.wordverseV1[a].coinLogV1;
  expect(log().head).toMatchObject({ kind: 'lesson', ref: 'b3', delta: 1, left: 1 });
  expect(log().past).toEqual([]);
  await save(a, book([6, 6, 6, 6], { teenV1: { [teenDays[0].key]: teenSteps } }));
  expect(log().past).toHaveLength(1);
  expect(log().head).toMatchObject({ ref: 'b4,t1', delta: 2, left: 3 });
  await update('member', b, { device: book([6]), reset: false });
  expect(mock.state.data.wordverseV1[b].coinLogV1).toBeUndefined();
});
