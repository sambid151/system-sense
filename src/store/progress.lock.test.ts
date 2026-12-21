/**
 * Saving with Web Locks. The stand-in lock manager grants in request order, like the browser's. It cannot show the
 * reason the marker lock exists (tabs reading a stale copy of storage); that is checked against Chrome instead.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BACKUP_SLOT } from './backupStorage';
import { emptyProgress, type ProgressData } from './progressData';
import { envelope, V1_PARTIAL, V2_FULL } from './progressFixtures';

const KEY = 'systemsense:progress';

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
let documentListeners: Record<string, ((event: unknown) => void)[]>;
let visibility: string;

const fire = (type: string, event: unknown = {}) => [...(listeners[type] ?? [])].forEach((l) => l(event));
/** Hide the tab, as a browser does before discarding or closing it. */
const hide = () => {
  visibility = 'hidden';
  [...(documentListeners.visibilitychange ?? [])].forEach((l) => l({}));
};

async function openTab() {
  vi.resetModules();
  const mod = await import('./progress');
  return { state: () => mod.useProgress.getState(), settled: mod.settled };
}
const raw = () => map.get(KEY) ?? null;
const saved = () => JSON.parse(map.get(KEY) as string).state as ProgressData;
const keys = (o: object) => Object.keys(o).sort();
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
  documentListeners = {};
  visibility = 'visible';
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (failWrite(k)) throw new DOMException('quota', 'QuotaExceededError');
      if (k === KEY) writes++;
      map.set(k, v);
    },
    removeItem: (k: string) => void map.delete(k),
  });
  vi.stubGlobal('navigator', { locks });
  vi.stubGlobal('document', {
    addEventListener: (type: string, l: (event: unknown) => void) => (documentListeners[type] ??= []).push(l),
    get visibilityState() {
      return visibility;
    },
  });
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
    a.state().markRead('before');
    const reset = b.state().reset();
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

  it('saves anyway, and refuses to replace, when another tab never lets go', async () => {
    vi.useFakeTimers();
    map.set(KEY, envelope(V2_FULL, 2));
    holdWriteLock();
    const a = await openTab();
    a.state().markRead('caching');
    const reset = a.state().reset();
    await vi.advanceTimersByTimeAsync(2_100);
    expect((await reset).ok).toBe(false);
    expect(keys(saved().read)).toEqual(['caching', 'load-balancing']);
    expect(saved().quiz).toEqual(V2_FULL.quiz);
  });

  it('writes waiting changes straight away when the page is closed', async () => {
    holdWriteLock();
    const a = await openTab();
    a.state().recordQuiz('caching', 3, 3);
    expect(raw()).toBeNull();
    fire('pagehide');
    expect(saved().quiz.caching.correct).toBe(3);
    expect(writes).toBe(1);
  });

  it('leaves a marker describing its write, and drops it when the page is closed', async () => {
    const a = await openTab();
    a.state().markRead('caching');
    await a.settled();
    a.state().markRead('quorums');
    await a.settled();
    const markers = () => locks.held.filter((l) => l.name.startsWith('systemsense:progress:written:'));
    expect(markers().map((l) => l.name.split(':')[3])).toEqual(['2']);
    fire('pagehide');
    await Promise.resolve();
    await new Promise((r) => setTimeout(r));
    expect(markers()).toEqual([]);
  });

  it('waits for this tab’s copy to catch up with the marker before reading', async () => {
    const a = await openTab();
    a.state().markRead('caching');
    await a.settled();
    const current = raw() as string;
    // A tab whose copy of storage is still behind: it has not received the write yet.
    map.delete(KEY);
    const b = await openTab();
    b.state().markRead('quorums');
    await new Promise((r) => setTimeout(r, 20));
    expect(raw()).toBeNull();
    map.set(KEY, current);
    fire('storage', { key: KEY, oldValue: null, newValue: current });
    await b.settled();
    expect(keys(saved().read)).toEqual(['caching', 'quorums']);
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

describe('a tab being hidden', () => {
  it('writes waiting changes when the tab is hidden, not only when it closes', async () => {
    holdWriteLock();
    const a = await openTab();
    a.state().toggleBookmark('raft');
    expect(raw()).toBeNull();
    hide();
    expect(keys(saved().bookmarks)).toEqual(['raft']);
  });
});
