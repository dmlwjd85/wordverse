import { targets, type Challenge, type Command } from './challenge';
import type { GameId } from './games';

// Remember only unacknowledged finishes in this tab. A retry can settle only
// the exact ticket already held in Firestore for this parent, child and game.
// Neither the wallet balance nor a grant is ever read from browser storage.
export async function withSettlement(
  reader: string, send: Challenge, command?: Command,
  store: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined = tab(),
) {
  if (!store) return send(command);
  const key = (game: GameId) => 'malbit:arcade-finish:1:' + reader + ':' + game;
  const last = (game: GameId): Command | undefined => {
    try {
      const saved = JSON.parse(store.getItem(key(game)) || 'null');
      if (saved?.game === game && saved?.result && typeof saved.ticket === 'string') return saved;
    } catch { /* Storage may be blocked. */ }
  };
  const clear = (cmd: Command) => {
    try {
      if (last(cmd.game)?.ticket === cmd.ticket) store.removeItem(key(cmd.game));
    } catch { /* Repeating a confirmed result is idempotent. */ }
  };
  if (command?.result) {
    try { store.setItem(key(command.game), JSON.stringify(command)); } catch { /* Allow a live retry. */ }
    const receipt = await send(command);
    clear(command);
    return receipt;
  }
  // Reconcile before displaying the next balance or starting a new day.
  for (const game of Object.keys(targets) as GameId[]) {
    const pending = last(game);
    if (!pending) continue;
    try {
      await send(pending);
    } catch (error) {
      if (!(error instanceof Error && ['expired', 'attempt'].includes(error.message))) throw error;
    }
    clear(pending);
  }
  return send(command);
}

function tab() {
  try { return sessionStorage; } catch { return undefined; }
}
