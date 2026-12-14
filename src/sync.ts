import { combine, journal, type Journal, type Child } from './journal';
export type SyncState = 'saved' | 'saving' | 'waiting' | 'memory';

// A queue belongs to exactly one authenticated parent. Only unfinished writes
// are kept locally. No nicknames, credentials or free text go in the outbox.
export class Outbox {
  private readonly pending = new Map<string, Journal>();
  private running = false;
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
    for (const child of children) {
      const dirty = this.pending.get(child.id) ?? this.read(child.id);
      if (!dirty) continue;
      child.book = combine(child.book, dirty);
      this.pending.set(child.id, child.book);
    }
    void this.flush();
  }
  close() {
    this.closed = true;
  }
  stage(id: string, book: Journal) {
    if (this.closed) return;
    const copy = journal(book);
    const older = this.pending.get(id) ?? this.read(id);
    const value = older ? combine(older, copy) : copy;
    this.pending.set(id, value);
    try {
      if (this.storage) this.storage.setItem(this.prefix + id, JSON.stringify(value));
      else this.volatile = true;
    } catch {
      this.volatile = true;
    }
    void this.flush();
  }
  async flush() {
    if (this.closed || this.running || !this.pending.size) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.report(this.volatile ? 'memory' : 'waiting');
      return;
    }
    this.running = true;
    this.report('saving');
    try {
      while (!this.closed && this.pending.size) {
        const [id, snapshot] = this.pending.entries().next().value!;
        await this.send(id, snapshot);
        if (this.pending.get(id) !== snapshot) continue;
        this.pending.delete(id);
        try {
          const key = this.prefix + id;
          if (this.storage?.getItem(key) === JSON.stringify(snapshot)) this.storage.removeItem(key);
        } catch {
          /* a later retry is idempotent */
        }
      }
    } catch {
      /* retain the snapshot and retry on reconnect or on request */
    } finally {
      this.running = false;
      if (!this.closed) this.report(!this.pending.size ? 'saved' : this.volatile ? 'memory' : 'waiting');
    }
  }
}
