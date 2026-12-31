import { expect, it } from 'vitest';
import { challengeStep, type Command, type Ledger } from './challenge';
import { withSettlement } from './settlement';

const attempt = { game: 'echo', level: 1, ticket: 'a'.repeat(36) } as const;
const win = { ...attempt, result: { score: 1 } };

function setup() {
  const data = new Map<string, string>();
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
  };
  const book: Ledger = { echo: { ...attempt, day: 70 } };
  let balance = 4;
  const send = async (cmd?: Command) => {
    const { today, delta, write, entry } = challengeStep(book, 70, cmd);
    if (write) book[write.game] = write;
    balance += delta;
    return { balance, today, entry };
  };
  return { store, send, data, book };
}

it('settles a lost confirmation once even when the tab reopens the menu', async () => {
  const { store, send, data } = setup();
  const lost = async (cmd?: Command) => {
    await send(cmd);
    throw Error('offline');
  };
  await expect(withSettlement('u:a', lost, win, store)).rejects.toThrow('offline');
  expect(data.size).toBe(1);
  expect((await withSettlement('u:a', send, undefined, store)).balance).toBe(5);
  expect(data.size).toBe(0);
  expect((await withSettlement('u:a', send, win, store)).balance).toBe(5);
});

it('keeps an offline result scoped to the original account and child', async () => {
  const { store, send, data } = setup();
  const offline = async () => { throw Error('offline'); };
  await expect(withSettlement('u:a', offline, win, store)).rejects.toThrow();
  for (const reader of ['u:b', 'v:a']) {
    expect((await withSettlement(reader, send, undefined, store)).balance).toBe(4);
    expect(data.size).toBe(1);
  }
  expect((await withSettlement('u:a', send, undefined, store)).balance).toBe(5);
  expect(data.size).toBe(0);
});

it('discards a stale finish without touching the newer ticket', async () => {
  const { store, send, book, data } = setup();
  const offline = async () => { throw Error('offline'); };
  await expect(withSettlement('u:a', offline, win, store)).rejects.toThrow();
  book.echo = { ...attempt, day: 70, ticket: 'b'.repeat(36) };
  const receipt = await withSettlement('u:a', send, undefined, store);
  expect(receipt.balance).toBe(4);
  expect(receipt.today.echo?.paid).toBeUndefined();
  expect(data.size).toBe(0);
});
