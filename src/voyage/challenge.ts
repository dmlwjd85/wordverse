import type { GameId } from './games';

export const levels = ['쉬움', '보통', '어려움'] as const;
export const targets: Record<GameId, readonly string[]> = {
  race: ['다섯 글자 찾기', '90초 안에 완주', '펭귄보다 먼저 도착'],
  rail: ['첫 시도에 1개 맞히기', '첫 시도에 60% 맞히기', '모든 선로 한 번에 맞히기'],
  bubble: ['낱말 1개 완성', '낱말 4개 완성', '낱말 8개 완성'],
  echo: ['1박자 기억하기', '4박자 기억하기', '7박자 기억하기'],
};
export type Level = 1 | 2 | 3;
export type Attempt = { game: GameId; ticket: string; level: Level };
export type Outcome = { score: number; first?: boolean; total?: number };
export type Entry = Attempt & { day: number; paid?: number };
export type Ledger = Partial<Record<GameId, Entry>>;
export type Command = Attempt & { result?: Outcome };
export type Receipt = { today: Ledger; balance: number; entry?: Entry };
export type Challenge = (command?: Command) => Promise<Receipt>;

export function won(game: GameId, level: Level, { score, first, total }: Outcome) {
  if (!Number.isSafeInteger(score) || score < 1) return false;
  switch (game) {
    case 'race':
      return level === 1 || (level === 2 ? score <= 90 : first === true);
    case 'rail':
      return (
        !!total &&
        Number.isSafeInteger(total) &&
        total <= 8 &&
        score <= total &&
        score >= [1, Math.ceil(total * 0.6), total][level - 1]
      );
    case 'echo':
      return score <= 10 && score >= [1, 4, 7][level - 1];
    case 'bubble':
      return score >= [1, 4, 8][level - 1];
  }
}

// One slot per title on each child's profile, independent of the 30-day statement.
// Replaying a start or result after a lost reply returns the original receipt.
export function challengeStep(book: Ledger, day: number, cmd?: Command) {
  if (!Number.isSafeInteger(day) || day <= 0) throw Error('clock');
  const today: Ledger = {};
  for (const id of Object.keys(targets) as GameId[]) {
    const slot = book[id];
    if (slot && slot.day >= day) today[id] = slot;
  }
  if (!cmd) return { today, delta: 0 };
  const { game, ticket, level, result } = cmd;
  if (!Object.hasOwn(targets, game) || ![1, 2, 3].includes(level) || !/^[a-f0-9-]{36}$/.test(ticket))
    throw Error('attempt');
  const old = book[game];
  const same = old?.ticket === ticket && old.level === level;
  let write: Entry | undefined, entry: Entry | undefined;
  if (result) {
    if (!old || !same || old.day > day || old.day < day - 1) throw Error('expired');
    entry = old.paid === undefined ? (write = { ...old, paid: won(game, level, result) ? level : 0 }) : old;
  } else if (!today[game] && !same) {
    entry = write = { game, ticket, level, day };
  } else if (same) entry = old;
  if (entry?.day === day) today[game] = entry;
  return { today, entry, write, delta: write?.paid ?? 0 };
}

// Only compiled into the isolated review build. No Firebase session or family data.
export const reviewWallet = import.meta.env.VITE_VOYAGE_REVIEW === '1';
export const rehearsal: Challenge = async (cmd) => {
  if (!reviewWallet) throw Error('private');
  const key = 'voyage-test-purse-v1';
  const run = () => {
    const data: { games: Ledger; balance: number } = JSON.parse(
      localStorage.getItem(key) || '{"games":{},"balance":0}',
    );
    const day = Math.floor((Date.now() + 32400000) / 86400000);
    const step = challengeStep(data.games, day, cmd);
    if (step.write) {
      data.games[step.write.game] = step.write;
      data.balance += step.delta;
      localStorage.setItem(key, JSON.stringify(data));
    }
    return { today: step.today, entry: step.entry, balance: data.balance };
  };
  return navigator.locks ? navigator.locks.request(key, run) : run();
};
