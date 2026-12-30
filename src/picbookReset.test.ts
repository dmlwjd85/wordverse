import { expect, it, vi } from 'vitest';
import { parentLetter } from './parentLetter';
import { hundredPages } from './planetPages';
import { journal } from './journal';
import { family, update, changeParentLetter, readerChild } from './picbook';
import { resetMarker } from './memberReset';
import { choose, namePlanet, picked, starName } from './planetStory';

const mock = vi.hoisted(() => {
  const state = {
    data: {} as Record<string, any>,
    user: { uid: 'member', metadata: { creationTime: '' }, getIdTokenResult: vi.fn() },
    writes: 0,
  };
  class FieldPath {
    fields: string[];
    constructor(...keys: string[]) {
      this.fields = keys;
    }
  }
  async function getDoc(ref: string) {
    return {
      exists: () => ref === 'users',
      data: () => structuredClone(state.data),
      get: (key: FieldPath | string) =>
        typeof key === 'string'
          ? state.data[key]
          : key.fields.reduce((obj, k) => obj?.[k], state.data),
    };
  }
  const tx = {
    get: getDoc,
    update: (ref: string, ...pairs: any[]) => {
      if (ref !== 'users') throw Error('Unexpected write');
      state.writes++;
      for (let i = 0; i < pairs.length; i += 2) {
        const key = pairs[i];
        const path = typeof key === 'string' ? [key] : key.fields;
        let dest = state.data;
        for (const field of path.slice(0, -1)) dest = dest[field];
        dest[path.at(-1)] = structuredClone(pairs[i + 1]);
      }
    },
  };
  return { state, FieldPath, getDoc, tx };
});
vi.mock('firebase/app', () => ({ initializeApp: () => ({}) }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: mock.state.user }) }));
vi.mock('firebase/firestore/lite', () => ({
  getFirestore: () => ({}),
  serverTimestamp: () => ({ seconds: 123, nanoseconds: 0 }),
  doc: (_: unknown, path: string) => path,
  FieldPath: mock.FieldPath,
  getDoc: mock.getDoc,
  runTransaction: async (_: unknown, fn: (tx: typeof mock.tx) => unknown) => fn(mock.tx),
}));

it('회원 본인 접속 시 두 프로필을 한 번에 초기화하고 이전 기기와 픽쳐북을 분리한다', async () => {
  const { state } = mock;
  const a = 'a'.repeat(32),
    b = 'b'.repeat(32);
  const old = journal({
    week: { steps: [6, 6], adultV1: { '초안/草案': 63 } },
    stars: { rare: true },
    updatedAt: 900,
  });
  const profile = { planet: 1, name: '하늘', createdAt: 100, book: old };
  state.data = {
    nickname: '별',
    bookshelf: ['test'],
    wordverseV1: { [a]: profile, [b]: { ...profile, name: '강' } },
  };
  const before = structuredClone(state.data);
  state.user.metadata.creationTime = '2026-12-15T04:59:59.000Z';
  await family('member');
  expect(state.user.getIdTokenResult).not.toHaveBeenCalled();
  state.user.metadata.creationTime = '2026-12-15T05:21:00.000Z';
  const readOnly = await family('member', true);
  expect(readOnly.children).toHaveLength(2);
  expect(state.user.getIdTokenResult).not.toHaveBeenCalled();
  expect(state.data).toEqual(before);
  state.user.getIdTokenResult.mockResolvedValueOnce({ issuedAtTime: '2026-12-15T05:59:59.000Z' });
  expect((await family('member')).wait).toBe(1000);
  expect(state.data).toEqual(before);
  state.user.getIdTokenResult.mockResolvedValueOnce({ issuedAtTime: '2026-12-15T06:00:00.000Z' });
  const result = await family('member');
  expect(state.writes).toBe(1);
  expect(state.data[resetMarker]).toBe(true);
  expect(result.children.map((c) => c.name)).toEqual(['하늘', '강']);
  expect(result.children.map((c) => c.book)).toEqual([
    journal({ afterReset: true }),
    journal({ afterReset: true }),
  ]);
  expect(state.data.wordverseV1[a].book).toEqual(journal());
  const fresh = result.children[0].book;
  fresh.week.steps[0] = 2;
  await update('member', a, { book: fresh });
  await update('member', a, { book: old });
  state.data.wordverseV1[a].book = old;
  const restored = await family('member');
  expect(restored.children.map((c) => c.book.week.steps[0])).toEqual([2, 0]);
  expect(state.writes).toBe(3);
  expect(state.data.bookshelf).toEqual(before.bookshelf);
  expect(state.data.nickname).toEqual(before.nickname);
});

it('기존 진도를 두 기기에서 꾸며도 일차별로 합쳐지고 이전 버전의 수업 저장 뒤에도 남는다', async () => {
  const { state } = mock;
  const a = 'a'.repeat(32), b = 'b'.repeat(32);
  state.user.metadata.creationTime = '2026-12-25T00:00:00Z';
  const original = { week: { steps: [...Array(37).fill(6), 2], last: 37 } };
  const sibling = { name: '강', planet: 2, createdAt: 12, book: original };
  state.data = { nickname: '가족', bookshelf: ['첫 책'], wordverseV1: {
    [a]: { name: '하늘', planet: 1, createdAt: 11, book: original, coinsV1: { got: 37 } },
    [b]: structuredClone(sibling),
  }};
  const first = (await family('member')).children[0].book;
  const second = journal(first);
  expect(choose(first.week,37,1)).toBe(false);
  choose(first.week,0,1);
  choose(first.week,36,0);
  namePlanet(first.week,36);
  choose(second.week,1,1);
  await update('member',a,{book:first});
  await update('member',a,{book:second});
  const stored = state.data.wordverseV1[a];
  expect(stored.coinsV1).toEqual({got:37});
  expect(stored.book.week.steps.slice(0,38)).toEqual(original.week.steps);
  expect(stored.book.week.planetV1).toBeUndefined();
  expect(stored.worldV1.source).toBe('book');
  stored.book = original;
  const restored = (await family('member')).children[0].book;
  expect([0,1,36].map(i=>picked(restored.week,i))).toEqual([1,1,0]);
  expect(starName(restored.week)).toEqual(starName(first.week));
  expect(state.data.wordverseV1[b]).toEqual(sibling);
  expect(state.data.bookshelf).toEqual(['첫 책']);
  stored.bookV2 = {week:{steps:[6,6]}};
  const reset = (await family('member')).children[0].book;
  expect(reset.week.planetV1).toBeUndefined();
  expect(starName(reset.week)).toBe('');
  choose(reset.week,0,2);
  await update('member',a,{book:reset});
  await update('member',a,{book:first});
  const final = (await family('member')).children[0].book;
  expect(stored.worldV1.source).toBe('bookV2');
  expect(picked(final.week,0)).toBe(2);
  expect(picked(final.week,1)).toBeUndefined();
  expect(final.week.steps[2]).toBe(0);
});

it('stores one family letter without overwriting a sibling, an earlier letter, or a reset generation',async()=>{
  const id='a'.repeat(32),other='c'.repeat(32);
  const book=journal({week:{steps:Array(100).fill(6)}});
  const page=hundredPages(book.week,'하늘')[0];
  const send=parentLetter(page,'사랑해');
  const child={name:'하늘',planet:1,book};
  mock.state.data={wordverseV1:{[id]:child,[other]:{...child,name:'구름'}}};
  const post=(text:string)=>changeParentLetter('member',id,false,()=>true,{send:{...send,text}});
  await expect(post('사랑해')).resolves.toBe('sent');
  await expect(post('다른 편지')).resolves.toBe('exists');
  expect((await readerChild('member',id))?.parentLetter?.text).toBe('사랑해');
  expect((await readerChild('member',other))?.parentLetter).toBeUndefined();
  await changeParentLetter('member',id,false,()=>true,{open:send.at});
  expect((await readerChild('member',id))?.parentLetter?.opened).toBe(true);
  expect(()=>changeParentLetter('member',id,false,()=>false,{send})).toThrow();
  mock.state.data.wordverseV1[id].bookV2=book;
  expect((await readerChild('member',id))?.parentLetter).toBeUndefined();
  await expect(post('이전 세션')).rejects.toThrow();
});
