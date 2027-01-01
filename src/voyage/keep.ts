// 놀이 기록을 지키는 곳. 기기에 먼저 적고, 로그인한 아이의 것은 계정과 맞춘다.
import { goldCount } from './gold';
import { onSpaceReader, spaceCloud } from '../spaceCloud';
import { mergeBook, newBook, readBook, sameBook, writeBook, type Book } from './book';

const keys = {
  journal: 'malbit:space-journal:1',
  cargo: 'malbit:space-cargo:1',
  tour: 'malbit:space-tour:1',
  roads: 'malbit:space-roads:1',
  courses: 'malbit:space-courses:1',
  workshop: 'malbit:space-workshop:1',
  subsea: 'malbit:space-subsea:1',
  candies: 'malbit:space-candy:1',
  yard: 'malbit:space-garage:1',
  finds: 'malbit:space-finds:1',
  friends: 'malbit:space-friends:1',
  tail: 'malbit:space-tail:1',
  best: 'malbit:space-play:1',
} as const;
export type Kept = keyof typeof keys;
const kinds = Object.keys(keys) as Kept[];
const baseKey = 'malbit:space-base:1:', movedKey = 'malbit:space-moved:1';
/** 마지막으로 계정과 같았던 기록, 그리고 보냈지만 답을 못 받은 기록. */
type Base = { book: Book; sent?: { mark: string; book: Book } };

export class Keep {
  // Exchange counts come from the account and stay separate from mergeable earned candy.
  get gold() { return this.who ? goldCount(Number(this.raw('malbit:space-gold:1:' + this.who))) : 0; }
  rememberGold(who: string, count: number) {
    const key = 'malbit:space-gold:1:' + who;
    this.put(key, String(Math.max(goldCount(Number(this.raw(key))), count)));
  }
  private memory = new Map<string, string>(); // 저장 공간을 못 쓰는 기기
  private adopt?: () => void;
  private timer = 0;
  private due = Infinity;
  private last = -Infinity;
  private wait = 30000;
  private busy = false;
  private again = false;
  /** 로그인한 아이의 계정에 적고 있는지. */
  get linked() {
    return !!this.who;
  }
  private get who() {
    return spaceCloud()?.id ?? '';
  }
  private raw(key: string): string | null {
    try {
      return localStorage.getItem(key) ?? this.memory.get(key) ?? null;
    } catch {
      return this.memory.get(key) ?? null;
    }
  }
  private put(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
      this.memory.delete(key);
    } catch {
      this.memory.set(key, value);
    }
  }
  private drop(key: string) {
    this.memory.delete(key);
    try {
      localStorage.removeItem(key);
    } catch {
      /* 이번 여행에서만 기억한 것이다. */
    }
  }
  private name(kind: Kept, who: string) {
    return keys[kind] + (who ? ':' + who : '');
  }
  get(kind: Kept) {
    return this.raw(this.name(kind, this.who));
  }
  json(kind: Kept): unknown {
    try {
      return JSON.parse(this.get(kind) ?? 'null');
    } catch {
      return null;
    }
  }
  /** soon이면 곧바로, 아니면 모아 두었다가 계정에 적는다. */
  set(kind: Kept, value: string, soon = false) {
    const key = this.name(kind, this.who);
    if (this.raw(key) === value) return;
    this.put(key, value);
    if (this.who) this.plan(soon ? Math.max(5000, this.last + 15000 - Date.now()) : Math.max(20000, this.last + 60000 - Date.now()));
  }
  private listening = false;
  /** 수업에서 먼저 도면을 발견해도 아이별로 동기화한다. 우주가 열리면 화면 갱신만 연결한다. */
  open(adopt?: () => void) {
    if (adopt) this.adopt = adopt;
    if (this.listening) return;
    this.listening = true;
    onSpaceReader(() => {
      window.clearTimeout(this.timer);
      this.due = Infinity;
      this.last = -Infinity;
      this.adopt?.();
      void this.sync();
    });
    document.addEventListener('visibilitychange', () => {
      // 화면을 떠날 때는 남은 것을 적고, 한참 뒤에 돌아오면 다른 기기의 것을 받는다.
      if (document.hidden ? this.due < Infinity : Date.now() - this.last > 120000) void this.sync();
    });
    window.addEventListener('online', () => void this.sync());
    void this.sync();
  }
  private plan(delay: number) {
    const at = Date.now() + delay;
    if (at >= this.due) return;
    this.due = at;
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.sync(), delay);
  }
  private read(who: string): Book {
    const part = (kind: Kept): unknown => {
      try {
        return JSON.parse(this.raw(this.name(kind, who)) ?? 'null');
      } catch {
        return null;
      }
    };
    return readBook(Object.fromEntries(kinds.map((k) => [k, part(k) ?? undefined])));
  }
  private write(who: string, book: Book) {
    for (const k of kinds) this.put(this.name(k, who), JSON.stringify(book[k]));
  }
  private base(who: string): Base {
    try {
      const o = JSON.parse(this.raw(baseKey + who) ?? 'null');
      if (o) return { book: readBook(o.book), ...(o.sent ? { sent: { mark: String(o.sent.mark), book: readBook(o.sent.book) } } : {}) };
    } catch {
      /* 처음 맞추는 기기 */
    }
    return { book: newBook() };
  }
  async sync() {
    const cloud = spaceCloud();
    if (!cloud) return;
    if (this.busy) {
      this.again = true;
      return;
    }
    if (navigator.onLine === false) return;
    this.busy = true;
    this.due = Infinity;
    window.clearTimeout(this.timer);
    const who = cloud.id, kept = this.base(who), mine = this.read(who);
    const mark = Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
    let merged = mine, claimed = false, exchanged = 0;
    try {
      await cloud.sync((stored, gold) => {
        exchanged = goldCount(gold);
        // 계정에 아직 기록이 없으면 이 기기에서 놀던 것을 이어받는다.
        const guest = this.read('');
        claimed = stored === undefined && sameBook(mine, newBook()) && !sameBook(guest, newBook());
        const send = claimed ? guest : mine, theirs = readBook(stored ?? {});
        // 지난번에 보낸 것이 닿았는데 답만 못 받았다면, 그때 보낸 것을 두 번 더하지 않는다.
        const from = kept.sent && kept.sent.mark === theirs.mark ? kept.sent.book : kept.book;
        merged = mergeBook(send, from, theirs);
        if (sameBook(merged, theirs)) return undefined;
        this.put(baseKey + who, JSON.stringify({ book: from, sent: { mark, book: send } }));
        return writeBook(merged, mark);
      });
      // 저장하는 사이에 더 논 것을 얹는다.
      const now = this.read(who), next = mergeBook(now, mine, merged);
      this.put(baseKey + who, JSON.stringify({ book: merged }));
      this.write(who, next);
      if (claimed) this.moveGuest();
      const oldGold = this.gold;
      this.rememberGold(who, exchanged);
      this.last = Date.now();
      this.wait = 30000;
      if (this.who === who) {
        if (!sameBook(next, now)) this.adopt?.();
        if (oldGold !== this.gold) window.dispatchEvent(new Event('voyage-gold'));
        if (!sameBook(next, merged)) this.plan(60000);
      }
    } catch {
      // 연결이 끊겼으면 기기에 적어 둔 채로 조금씩 뜸하게 다시 해 본다.
      if (this.who === who) this.plan(this.wait);
      this.wait = Math.min(600000, this.wait * 2);
    } finally {
      this.busy = false;
      if (this.again) {
        this.again = false;
        void this.sync();
      }
    }
  }
  /** 이어받은 것은 따로 남겨 두고, 다음 손님은 새로 시작하게 한다. */
  private moveGuest() {
    this.put(movedKey, JSON.stringify(this.read('')));
    for (const k of kinds) this.drop(keys[k]);
  }
}
export const keep = new Keep();
