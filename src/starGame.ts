// One tab, one launch from picbook's playground. A copied link cannot select
// an account or a game. No arbitrary destination, room code or host role.
const key = 'bichum:star-game:v1';
const routes = /^\/playground\/\?game=(?:boardgame&play=[a-z]{1,20}|chimera|starlight|dongne(?:&pack=[a-z]{1,20})?)$/;
export type StarGame = { uid: string; child: string; path: string; title: string; at: number };

export function takeGame(store: Pick<Storage, 'getItem' | 'removeItem'>, search: string, now = Date.now()): StarGame | undefined {
  try {
    const raw = store.getItem(key);
    store.removeItem(key);
    const query = new URLSearchParams(search);
    if (!raw || query.get('from') !== 'playground' || query.get('start') !== '1') return;
    const g = JSON.parse(raw);
    if (!g || typeof g.uid !== 'string' || !g.uid || typeof g.child !== 'string' ||
        !/^[a-f0-9]{32}$/.test(g.child) || typeof g.path !== 'string' || !routes.test(g.path) ||
        typeof g.title !== 'string' || !g.title.trim() || g.title.length > 40 ||
        !Number.isSafeInteger(g.at) || now < g.at || now - g.at > 300_000) return;
    return g;
  } catch {
    return;
  }
}

export function incomingGame() {
  try { return takeGame(sessionStorage, location.search); }
  catch { return undefined; }
}

export function gameForReader(game: StarGame | undefined, uid?: string | null, id?: string) {
  return game && game.uid === uid && game.child === id ? game : undefined;
}
