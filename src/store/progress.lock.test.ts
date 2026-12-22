/**
 * Saving with Web Locks. The stand-in lock manager grants in request order, like the browser's. It cannot show the
 * reason the marker lock exists (tabs reading a stale copy of storage); that is checked against Chrome instead.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BACKUP_SLOT } from './backupStorage';
import { emptyProgress, type ProgressData } from './progressData';
import { envelope, V1_PARTIAL, V2_FULL } from './progressFixtures';

const KEY = 'systemsense:progress';
const REV = 'systemsense:progress:rev';
const PENDING = 'systemsense:progress:pending:';

interface Held {
  name: string;
  mode: 'exclusive' | 'shared';
}

class FakeLocks {
  held: Held[] = [];
  private queue: { lock: Held; grant: () => void }[] = [];

  request(name: string, a: unknown, b?: unknown): Promise<unknown> {
    const callback = (b ?? a) as () => unknown;
    const options = (b ? a : {}) as { mode?: 'exclusive' | 'shared'; signal?: AbortSignal };
    const lock: Held = { name, mode: options.mode ?? 'exclusive' };
    return new Promise((resolve, reject) => {
      const entry = {
        lock,
        grant: () => {
          this.held.push(lock);
          Promise.resolve()
            .then(callback)
            .then(resolve, reject)
            .finally(() => {
              this.held.splice(this.held.indexOf(lock), 1);
              this.advance();
            });
        },
      };
      options.signal?.addEventListener('abort', () => {
        const at = this.queue.indexOf(entry);
        if (at < 0) return;
        this.queue.splice(at, 1);
        reject(new DOMException('timed out', 'AbortError'));
      });
      this.queue.push(entry);
      this.advance();
    });
  }

  async query() {
    return { held: [...this.held], pending: [] };
  }

  private advance() {
    for (const entry of [...this.queue]) {
      const blocked = this.held.some((h) => h.name === entry.lock.name && (h.mode === 'exclusive' || entry.lock.mode === 'exclusive'));
      if (blocked) continue;
      this.queue.splice(this.queue.indexOf(entry), 1);
      entry.grant();
    }
  }
}

let map: Map<string, string>;
let writes: number;
let failWrite: (key: string) => boolean;
let locks: FakeLocks;
let listeners: Record<string, ((event: unknown) => void)[]>;

const fire = (type: string, event: unknown = {}) => [...(listeners[type] ?? [])].forEach((l) => l(event));

async function openTab() {
  vi.resetModules();
  const mod = await import('./progress');
  return { state: () => mod.useProgress.getState(), settled: mod.settled };
}
const raw = () => map.get(KEY) ?? null;
const saved = () => JSON.parse(map.get(KEY) as string).state as ProgressData;
const keys = (o: object) => Object.keys(o).sort();
const pending = () => [...map.keys()].filter((k) => k.startsWith(PENDING));
const markers = () => locks.held.filter((l) => l.name.startsWith('systemsense:progress:written:'));
/** Put storage back as a tab that has not yet received the latest write sees it. */
const behind = (record: string | null, rev: string | null) => {
  for (const [k, v] of [[KEY, record], [REV, rev]] as const) if (v === null) map.delete(k);
  else map.set(k, v);
};
/** Take the write lock and keep it, like a tab the browser has frozen. */
function holdWriteLock() {
  let release!: () => void;
  void locks.request('systemsense:progress', () => new Promise<void>((done) => (release = done)));
  return () => release();
}

beforeEach(() => {
  map = new Map();
  writes = 0;
  failWrite = () => false;
  locks = new FakeLocks();
  listeners = {};
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (failWrite(k)) throw new DOMException('quota', 'QuotaExceededError');
      if (k === KEY) writes++;
      map.set(k, v);
    },
    removeItem: (k: string) => void map.delete(k),
    get length() {
      return map.size;
    },
    key: (i: number) => [...map.keys()][i] ?? null,
  });
  vi.stubGlobal('navigator', { locks });
  vi.stubGlobal('window', {
    addEventListener: (type: string, l: (event: unknown) => void) => (listeners[type] ??= []).push(l),
    removeEventListener: (type: string, l: (event: unknown) => void) => (listeners[type] = (listeners[type] ?? []).filter((x) => x !== l)),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('saving under a lock', () => {
  it('shows a change at once and saves it when its turn comes', async () => {
    const release = holdWriteLock();
    const a = await openTab();
    a.state().markRead('caching');
    a.state().markRead('quorums');
    a.state().toggleBookmark('raft');
    expect(keys(a.state().read)).toEqual(['caching', 'quorums']);
    expect(raw()).toBeNull();
    release();
    await a.settled();
    expect(keys(saved().read)).toEqual(['caching', 'quorums']);
    expect(keys(saved().bookmarks)).toEqual(['raft']);
    expect(writes).toBe(3);
  });

  it('keeps every change when several tabs act at once', async () => {
    const tabs = [await openTab(), await openTab(), await openTab(), await openTab()];
    tabs.forEach((t, i) => {
      t.state().markRead(`lesson-${i}`);
      t.state().recordQuiz('caching', i, 3);
      t.state().toggleBookmark(`mark-${i}`);
      t.state().visit(`lesson-${i}`, 'quiz');
    });
    await Promise.all(tabs.map((t) => t.settled()));
    expect(keys(saved().read)).toHaveLength(4);
    expect(keys(saved().bookmarks)).toHaveLength(4);
    expect(saved().quiz.caching.correct).toBe(3);
    expect(saved().lastVisit?.slug).toBe('lesson-3');
  });

  it('orders a reset between the changes made before it and after it', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    const b = await openTab();
    // Each tab stamps its own changes, and two tabs acting in the same millisecond cannot be told apart (the later
    // change then counts as earlier and goes into the safety copy, so nothing is lost). Pin the clock so this test
    // does not depend on which millisecond each step lands in.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(1_700_000_000_000);
    a.state().markRead('before');
    vi.setSystemTime(1_700_000_000_001);
    const reset = b.state().reset();
    vi.setSystemTime(1_700_000_000_002);
    a.state().markRead('after');
    b.state().markRead('after-too');
    expect(await reset).toEqual({ ok: true });
    await Promise.all([a.settled(), b.settled()]);
    expect(keys(saved().read)).toEqual(['after', 'after-too']);
    expect(saved().quiz).toEqual({});
    expect(JSON.parse(map.get(BACKUP_SLOT) as string).data.read.before).toBeTypeOf('number');
  });

  it('orders an import and a restore from different tabs by when they were asked for', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    const b = await openTab();
    const other: ProgressData = { ...emptyProgress(), read: { imported: 1 } };
    const first = a.state().replaceProgress(other, 'import');
    const second = b.state().replaceProgress(V2_FULL, 'restore');
    expect([await first, await second]).toEqual([{ ok: true }, { ok: true }]);
    expect(saved()).toEqual(V2_FULL);
    expect(JSON.parse(map.get(BACKUP_SLOT) as string).data).toEqual(other);
  });

  it('reports failure, not success, when a queued replacement cannot be written', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    failWrite = (k) => k === KEY;
    expect((await a.state().replaceProgress(emptyProgress(), 'import')).ok).toBe(false);
    expect((await a.state().reset()).ok).toBe(false);
    expect(saved()).toEqual(V2_FULL);
    expect(a.state().quiz).toEqual(V2_FULL.quiz);
  });

  it('says unsaved when a queued change cannot be written, and saves it later', async () => {
    const a = await openTab();
    failWrite = (k) => k === KEY;
    a.state().markRead('caching');
    await a.settled();
    expect(a.state().storageStatus).toBe('unsaved');
    failWrite = () => false;
    a.state().markRead('quorums');
    await a.settled();
    expect(a.state().storageStatus).toBe('ok');
    expect(keys(saved().read)).toEqual(['caching', 'quorums']);
  });

  it('never writes without the lock: it says the change is waiting, keeps it, and writes it when the lock is free', async () => {
    vi.useFakeTimers();
    map.set(KEY, envelope(V2_FULL, 2));
    const release = holdWriteLock();
    const a = await openTab();
    a.state().markRead('caching');
    const reset = a.state().reset();
    await vi.advanceTimersByTimeAsync(60_000);
    expect((await reset).ok).toBe(false);
    expect(saved()).toEqual(V2_FULL);
    expect(a.state().storageStatus).toBe('waiting');
    expect(a.state().read.caching).toBeTypeOf('number');
    expect(pending()).toHaveLength(1);
    release();
    await a.settled();
    expect(keys(saved().read)).toEqual(['caching', 'load-balancing']);
    expect(saved().quiz).toEqual(V2_FULL.quiz);
    expect(a.state().storageStatus).toBe('ok');
    expect(pending()).toEqual([]);
  });

  it('keeps a change from a tab that closed, crashed or reloaded before writing it', async () => {
    holdWriteLock();
    const a = await openTab();
    a.state().recordQuiz('caching', 3, 3);
    a.state().toggleBookmark('raft');
    // The tab is gone, with its lock requests: nothing of it runs again.
    fire('pagehide');
    locks = new FakeLocks();
    vi.stubGlobal('navigator', { locks });
    expect(raw()).toBeNull();
    const reopened = await openTab();
    expect(reopened.state().quiz.caching.correct).toBe(3);
    await reopened.settled();
    expect(saved().quiz.caching.correct).toBe(3);
    expect(keys(saved().bookmarks)).toEqual(['raft']);
    expect(pending()).toEqual([]);
  });

  it('lets another tab’s next change carry along one left behind', async () => {
    map.set(`${PENDING}1-x`, JSON.stringify({ v: 2, order: 1, op: { type: 'read', slug: 'left-behind', at: 1 } }));
    const a = await openTab();
    await a.settled();
    a.state().markRead('caching');
    await a.settled();
    expect(keys(saved().read)).toEqual(['caching', 'left-behind']);
    expect(pending()).toEqual([]);
  });

  it('does not bring back a change left behind before a reset', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    expect((await a.state().reset()).ok).toBe(true);
    // Turns up late, as if from a tab that crashed before the reset.
    map.set(`${PENDING}1-x`, JSON.stringify({ v: 2, order: 1, op: { type: 'read', slug: 'ghost', at: 1 } }));
    a.state().markRead('caching');
    await a.settled();
    expect(keys(saved().read)).toEqual(['caching']);
  });

  it('ignores saved changes that do not pass the progress rules', async () => {
    map.set(`${PENDING}1-a`, JSON.stringify({ v: 2, order: 1, op: { type: 'read', slug: '__proto__', at: 1 } }));
    map.set(`${PENDING}2-b`, JSON.stringify({ v: 2, order: 2, op: { type: 'quiz', slug: 'caching', correct: 9, total: 3, at: 1 } }));
    map.set(`${PENDING}3-c`, '{broken');
    const a = await openTab();
    a.state().markRead('caching');
    await a.settled();
    expect(keys(saved().read)).toEqual(['caching']);
    expect(saved().quiz).toEqual({});
  });

  it('holds at most one marker per tab, drops superseded ones, and leaves none behind', async () => {
    const a = await openTab();
    a.state().markRead('one');
    await a.settled();
    a.state().markRead('two');
    await a.settled();
    expect(markers().map((l) => l.name)).toEqual(['systemsense:progress:written:2']);
    const b = await openTab();
    b.state().markRead('three');
    await b.settled();
    // Each tab in this file shares the fake window, so the event reaches both: the older marker is let go.
    fire('storage', { key: KEY, oldValue: null, newValue: raw() });
    await new Promise((r) => setTimeout(r));
    expect(markers().map((l) => l.name)).toEqual(['systemsense:progress:written:3']);
    fire('pagehide');
    await new Promise((r) => setTimeout(r));
    expect(markers()).toEqual([]);
  });

  it('stops writing once everything is saved, however many storage events arrive', async () => {
    const a = await openTab();
    const b = await openTab();
    a.state().markRead('one');
    b.state().markRead('two');
    await Promise.all([a.settled(), b.settled()]);
    const count = writes;
    for (let i = 0; i < 20; i++) fire('storage', { key: KEY, oldValue: raw(), newValue: raw() });
    await Promise.all([a.settled(), b.settled()]);
    expect(writes).toBe(count);
  });

  it('waits for this tab’s copy to catch up before reading', async () => {
    const a = await openTab();
    a.state().markRead('caching');
    await a.settled();
    const [record, rev] = [raw() as string, map.get(REV) as string];
    behind(null, '0');
    const b = await openTab();
    b.state().markRead('quorums');
    await new Promise((r) => setTimeout(r, 20));
    expect(raw()).toBeNull();
    behind(record, rev);
    fire('storage', { key: REV, oldValue: '0', newValue: rev });
    await b.settled();
    expect(keys(saved().read)).toEqual(['caching', 'quorums']);
  });

  it('writes nothing over a copy that never catches up, says so, and saves once it does', async () => {
    vi.useFakeTimers();
    const a = await openTab();
    a.state().markRead('caching');
    await a.settled();
    const [record, rev] = [raw() as string, map.get(REV) as string];
    const stale = envelope(V2_FULL, 2);
    behind(stale, '0');
    const b = await openTab();
    b.state().markRead('quorums');
    const replace = b.state().replaceProgress(emptyProgress(), 'import');
    await vi.advanceTimersByTimeAsync(20_000);
    expect(raw()).toBe(stale);
    expect((await replace).ok).toBe(false);
    expect(b.state().storageStatus).toBe('waiting');
    expect(pending()).toHaveLength(1);
    behind(record, rev);
    fire('storage', { key: REV, oldValue: '0', newValue: rev });
    await b.settled();
    expect(keys(saved().read)).toEqual(['caching', 'quorums']);
  });

  it('does not wait for a write that an older build, without the counter, has since replaced', async () => {
    const a = await openTab();
    a.state().markRead('caching');
    await a.settled();
    map.set(KEY, envelope(V2_FULL, 2));
    const b = await openTab();
    b.state().markRead('quorums');
    await b.settled();
    expect(keys(saved().read)).toEqual(['load-balancing', 'quorums']);
  });

  it('upgrades an old record under the lock, after copying it', async () => {
    map.set(KEY, envelope(V1_PARTIAL, 1));
    const release = holdWriteLock();
    const a = await openTab();
    expect(JSON.parse(raw() as string).version).toBe(1);
    release();
    await a.settled();
    expect(JSON.parse(raw() as string).version).toBe(2);
    expect(JSON.parse(map.get(BACKUP_SLOT) as string)).toMatchObject({ reason: 'migration', data: V1_PARTIAL });
  });

  it('still never writes over a newer record', async () => {
    const newer = envelope(V2_FULL, 3);
    map.set(KEY, newer);
    const a = await openTab();
    a.state().markRead('quorums');
    expect((await a.state().reset()).ok).toBe(false);
    await a.settled();
    expect(raw()).toBe(newer);
    expect(a.state().storageStatus).toBe('newer');
  });
});

describe('a tab going away', () => {
  it('writes nothing just because it is hidden or closing while another tab holds the lock', async () => {
    holdWriteLock();
    const a = await openTab();
    a.state().toggleBookmark('raft');
    fire('pagehide');
    expect(raw()).toBeNull();
    expect(pending()).toHaveLength(1);
  });
});

describe('the journal after a crash or a full disk', () => {
  /** A saved change as a crashed tab would have left it. */
  const leave = (order: number, op: object, id = `${order}`) => map.set(`${PENDING}${order}-${id}`, JSON.stringify({ v: 2, order, op }));
  const THEN = Date.now() - 60_000;

  it('replays changes the record already holds without changing or duplicating anything', async () => {
    // The tab wrote the record, then died before it could delete the saved changes.
    const held: ProgressData = {
      ...emptyProgress(),
      read: { caching: THEN },
      quiz: { caching: { correct: 3, total: 3, at: THEN } },
      bookmarks: { raft: THEN },
      lastVisit: { slug: 'caching', section: 'quiz', at: THEN },
    };
    map.set(KEY, envelope(held, 2));
    leave(THEN - 4, { type: 'read', slug: 'caching', at: THEN });
    leave(THEN - 3, { type: 'quiz', slug: 'caching', correct: 3, total: 3, at: THEN });
    leave(THEN - 2, { type: 'bookmark', slug: 'raft', add: true, at: THEN });
    leave(THEN - 1, { type: 'visit', slug: 'caching', section: 'quiz', at: THEN });
    const a = await openTab();
    await a.settled();
    a.state().markRead('quorums');
    await a.settled();
    const after = saved();
    expect(after.read.caching).toBe(THEN);
    expect(keys(after.read)).toEqual(['caching', 'quorums']);
    expect(after.quiz).toEqual(held.quiz);
    expect(after.bookmarks).toEqual({ raft: THEN });
    expect(after.lastVisit).toEqual(held.lastVisit);
    expect(pending()).toEqual([]);
  });

  it('replays a bookmark added and then removed to the same result as the first time', async () => {
    // Both were applied (the record has no bookmark) but neither was deleted.
    map.set(KEY, envelope(emptyProgress(), 2));
    leave(THEN, { type: 'bookmark', slug: 'raft', add: true, at: THEN });
    leave(THEN + 1, { type: 'bookmark', slug: 'raft', add: false, at: THEN + 1 });
    const a = await openTab();
    expect(a.state().bookmarks).toEqual({});
    await a.settled();
    a.state().markRead('caching');
    await a.settled();
    expect(saved().bookmarks).toEqual({});
    expect(pending()).toEqual([]);
  });

  it('keeps the latest change when only the later of two was left behind', async () => {
    map.set(KEY, envelope({ ...emptyProgress(), bookmarks: {} }, 2));
    leave(THEN + 1, { type: 'bookmark', slug: 'raft', add: false, at: THEN + 1 });
    const a = await openTab();
    a.state().markRead('caching');
    await a.settled();
    expect(saved().bookmarks).toEqual({});
  });

  it('keeps a change in the journal when the record cannot be written, and writes it exactly once later', async () => {
    const a = await openTab();
    failWrite = (k) => k === KEY;
    a.state().markRead('caching');
    await a.settled();
    expect(a.state().storageStatus).toBe('unsaved');
    expect(pending()).toHaveLength(1);
    expect(raw()).toBeNull();
    failWrite = () => false;
    a.state().markRead('quorums');
    await a.settled();
    expect(keys(saved().read)).toEqual(['caching', 'quorums']);
    expect(pending()).toEqual([]);
    expect(a.state().storageStatus).toBe('ok');
  });

  it('still saves the record when the journal entry itself cannot be stored', async () => {
    const a = await openTab();
    failWrite = (k) => k.startsWith(PENDING);
    a.state().markRead('caching');
    await a.settled();
    expect(keys(saved().read)).toEqual(['caching']);
    expect(pending()).toEqual([]);
    expect(a.state().storageStatus).toBe('ok');
  });

  it('shows the change and says unsaved when neither the journal nor the record can be written, then recovers', async () => {
    const a = await openTab();
    failWrite = (k) => k === KEY || k.startsWith(PENDING);
    a.state().markRead('caching');
    await a.settled();
    expect(a.state().read.caching).toBeTypeOf('number');
    expect(a.state().storageStatus).toBe('unsaved');
    expect(raw()).toBeNull();
    failWrite = () => false;
    a.state().markRead('quorums');
    await a.settled();
    expect(keys(saved().read)).toEqual(['caching', 'quorums']);
    expect(a.state().storageStatus).toBe('ok');
  });

  it('does not bring back changes left before an import or a restore, but keeps ones made after it', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    const other: ProgressData = { ...emptyProgress(), read: { imported: 1 } };
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(1_700_000_000_000);
    leave(1, { type: 'read', slug: 'ghost-before', at: 1 });
    expect((await a.state().replaceProgress(other, 'import')).ok).toBe(true);
    // Made by another tab a moment after the import, and not yet written.
    leave(1_700_000_000_001, { type: 'read', slug: 'made-after', at: 1_700_000_000_001 });
    vi.setSystemTime(1_700_000_000_002);
    a.state().markRead('caching');
    await a.settled();
    expect(keys(saved().read)).toEqual(['caching', 'imported', 'made-after']);

    leave(2, { type: 'read', slug: 'ghost-before-restore', at: 2 });
    expect((await a.state().replaceProgress(V2_FULL, 'restore')).ok).toBe(true);
    expect(saved().read).not.toHaveProperty('ghost-before-restore');
    expect(pending().every((k) => !k.includes('-ghost'))).toBe(true);
  });

  it('does not bring back changes after a reset even when the reset marker cannot be stored', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    leave(THEN, { type: 'read', slug: 'ghost', at: THEN });
    failWrite = (k) => k === 'systemsense:progress:replaced';
    expect((await a.state().reset()).ok).toBe(true);
    failWrite = () => false;
    a.state().markRead('caching');
    await a.settled();
    expect(keys(saved().read)).toEqual(['caching']);
    expect(pending()).toEqual([]);
  });

  it('never leaves a record that fails its own validation, whatever was replayed', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    leave(THEN, { type: 'quiz', slug: 'caching', correct: 2, total: 3, at: THEN });
    leave(THEN + 1, { type: 'quiz', slug: 'caching', correct: 3, total: 3, at: THEN + 1 });
    leave(THEN + 2, { type: 'read', slug: 'x', at: 'not a time' });
    const a = await openTab();
    a.state().markRead('caching');
    await a.settled();
    const { parseProgress } = await import('./progressData');
    expect(parseProgress(saved(), 'strict').errors).toEqual([]);
    expect(saved().quiz.caching.correct).toBeGreaterThanOrEqual(V2_FULL.quiz.caching?.correct ?? 0);
  });
});
