import { combine, journal, type Journal, type Child } from './journal';
export type SyncState = 'saved' | 'saving' | 'waiting' | 'memory';

// A queue belongs to exactly one authenticated parent. Only unfinished writes
// are kept locally. No nicknames, credentials or free text go in the outbox.
export class Outbox {
  private readonly pending = new Map<string, Journal>();
  private running = false;
  private retry?: ReturnType<typeof setTimeout>;
  private delay = 3000;
  private closed = false;
  private volatile = false;
  private prefix: string;
  private send: (id: string, book: Journal) => Promise<Child>;
  private report: (status: SyncState) => void;
  private storage: Storage | undefined;
  constructor(
    uid: string,
    send: (id: string, book: Journal) => Promise<Child>,
    report: (status: SyncState) => void,
  ) {
    this.prefix = 'malbit:pending:1:' + uid + ':';
    this.send = send;
    this.report = report;
    try {
      this.storage = localStorage;
    } catch {
      /* session only */
    }
  }
  private read(id: string) {
    try {
      const raw = this.storage?.getItem(this.prefix + id);
      if (raw) return journal(JSON.parse(raw));
    } catch {
      /* no local copy */
    }
  }
  recover(children: Child[]) {
    if (this.closed) return;
    for (const child of children) {
      const dirty = this.unsent(child.id);
      if (!dirty) continue;
      child.book = combine(child.book, dirty);
      // A different device may have decorated more days since we went offline.
      // Persist the exact snapshot flush() will compare before clearing it.
      this.retain(child.id, child.book);
    }
    void this.flush();
  }
  close() {
    this.closed = true;
    clearTimeout(this.retry);
  }
  stage(id: string, book: Journal) {
    if (this.closed) return;
    const copy = journal(book);
    const older = this.unsent(id);
    this.retain(id, older ? combine(older, copy) : copy);
    void this.flush();
  }
  private unsent(id: string) {
    const a = this.pending.get(id), b = this.read(id);
    return a && b ? combine(a,b) : a ?? b;
  }
  private retain(id: string, value: Journal) {
    this.pending.set(id, value);
    try {
      if (this.storage) this.storage.setItem(this.prefix + id, JSON.stringify(value));
      else this.volatile = true;
    } catch {
      this.volatile = true;
    }
  }
  async flush() {
    if (this.closed || this.running || !this.pending.size) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.report(this.volatile ? 'memory' : 'waiting');
      return;
    }
    clearTimeout(this.retry);
    this.running = true;
    this.report('saving');
    try {
      const failed = new Set<string>();
      while (!this.closed && this.pending.size) {
        const next = [...this.pending.entries()].find(([id]) => !failed.has(id));
        if (!next) break;
        const [id, snapshot] = next;
        try {
          await this.send(id, snapshot);
        } catch {
          // One interrupted family write must not starve another child.
          failed.add(id);
          continue;
        }
        if (this.pending.get(id) !== snapshot) continue;
        this.pending.delete(id);
        try {
          const key = this.prefix + id;
          if (this.storage?.getItem(key) === JSON.stringify(snapshot)) this.storage.removeItem(key);
        } catch {
          /* a later retry is idempotent */
        }
      }
    } finally {
      if (!this.closed && this.pending.size) {
        this.retry = setTimeout(() => void this.flush(), this.delay);
        this.delay = Math.min(this.delay * 2, 60000);
      } else {
        this.delay = 3000;
      }
      this.running = false;
      if (!this.closed) this.report(!this.pending.size ? 'saved' : this.volatile ? 'memory' : 'waiting');
    }
  }
}
