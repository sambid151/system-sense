/**
 * Several tabs and unsafe storage. A second import of the store is a second tab: its own memory, the same storage.
 * The browser's `storage` event is delivered by hand, so each test controls when a tab hears about a change.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BACKUP_SLOT } from './backupStorage';
import { emptyProgress, type ProgressData } from './progressData';
import { envelope, V1_PARTIAL, V2_FULL } from './progressFixtures';

const KEY = 'systemsense:progress';
const CORRUPT = 'systemsense:progress:corrupt';

let map: Map<string, string>;
let writes: string[];
let failWrite: (key: string) => boolean;

async function openTab() {
  vi.resetModules();
  const mod = await import('./progress');
  return {
    state: () => mod.useProgress.getState(),
    /** Deliver the event for a change another tab made, from `before` to what is stored now. */
    hear: (before: string | null, after: string | null = map.get(KEY) ?? null) => mod.syncFromStorage({ key: KEY, oldValue: before, newValue: after }),
    sync: (event?: Parameters<typeof mod.syncFromStorage>[0]) => mod.syncFromStorage(event),
  };
}
const raw = () => map.get(KEY) ?? null;
const stored = (key = KEY) => JSON.parse(map.get(key) as string);
const saved = () => stored().state as ProgressData;
const keys = (o: object) => Object.keys(o).sort();
const dataOf = (s: ProgressData): ProgressData => ({ read: s.read, solved: s.solved, quiz: s.quiz, bookmarks: s.bookmarks, lastVisit: s.lastVisit });
const NEWER = envelope({ ...V2_FULL, futureThing: { x: 1 } }, 3);

beforeEach(() => {
  map = new Map();
  writes = [];
  failWrite = () => false;
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (failWrite(k)) throw new DOMException('quota', 'QuotaExceededError');
      writes.push(k);
      map.set(k, v);
    },
    removeItem: (k: string) => void map.delete(k),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('two tabs, one after the other', () => {
  it('keeps reading, lab, quiz, bookmark and resume changes made in either tab, even before they hear of each other', async () => {
    const a = await openTab();
    const b = await openTab();
    a.state().markRead('caching');
    b.state().markRead('quorums');
    a.state().markSolved('cache-eviction');
    b.state().recordQuiz('caching', 2, 3);
    a.state().toggleBookmark('raft');
    b.state().toggleBookmark('sagas');
    b.state().visit('quorums', 'quiz');
    expect(keys(saved().read)).toEqual(['caching', 'quorums']);
    expect(keys(saved().solved)).toEqual(['cache-eviction']);
    expect(saved().quiz.caching.correct).toBe(2);
    expect(keys(saved().bookmarks)).toEqual(['raft', 'sagas']);
    expect(saved().lastVisit).toMatchObject({ slug: 'quorums', section: 'quiz' });
  });

  it('keeps the best quiz score whichever tab is last', async () => {
    const a = await openTab();
    const b = await openTab();
    a.state().recordQuiz('caching', 3, 3);
    b.state().recordQuiz('caching', 1, 3);
    expect(saved().quiz.caching.correct).toBe(3);
    expect(b.state().quiz.caching.correct).toBe(3);
  });

  it('does not restore a removed bookmark, and does not remove one the learner just asked to add', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    const b = await openTab();
    a.state().toggleBookmark('caching');
    b.state().markRead('quorums');
    expect(saved().bookmarks).toEqual({});

    const c = await openTab();
    const d = await openTab();
    c.state().toggleBookmark('raft');
    d.state().toggleBookmark('raft');
    expect(keys(saved().bookmarks)).toEqual(['raft']);
  });

  it('shows another tab’s changes without writing anything back, so tabs cannot loop', async () => {
    const a = await openTab();
    const b = await openTab();
    const before = raw();
    a.state().markRead('caching');
    writes = [];
    b.hear(before);
    expect(keys(b.state().read)).toEqual(['caching']);
    expect(writes).toEqual([]);
  });

  it('writes nothing for an action that changes nothing', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    a.state().markRead('load-balancing');
    a.state().markSolved('load-balancing');
    a.state().recordQuiz('load-balancing', 1, 3);
    a.state().visit('caching', null);
    a.state().visit('caching', 'simulation');
    expect(writes.filter((k) => k === KEY).length).toBeLessThanOrEqual(1);
  });
});

describe('reset, import and restore across tabs', () => {
  it('does not bring reset records back from a tab that had them on screen', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    const b = await openTab();
    a.state().reset();
    b.state().markRead('quorums');
    expect(keys(saved().read)).toEqual(['quorums']);
    expect(saved().quiz).toEqual({});
    expect(keys(b.state().read)).toEqual(['quorums']);
  });

  it('empties the other tab when it hears of the reset, and keeps the safety copy', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    const b = await openTab();
    const before = raw();
    a.state().reset();
    b.hear(before);
    expect(dataOf(b.state())).toEqual(emptyProgress());
    b.state().reset();
    expect(stored(BACKUP_SLOT).data).toEqual(V2_FULL);
  });

  it('keeps an import made in one tab when the other carries on, and restores across tabs', async () => {
    map.set(KEY, envelope({ ...V1_PARTIAL, lastVisit: null }, 2));
    const a = await openTab();
    const b = await openTab();
    expect(await a.state().replaceProgress(V2_FULL, 'import')).toEqual({ ok: true });
    b.state().markRead('quorums');
    expect(keys(saved().read)).toEqual(['load-balancing', 'quorums']);
    expect(saved().quiz).toEqual(V2_FULL.quiz);

    const copy = stored(BACKUP_SLOT).data as ProgressData;
    expect(copy.read).toEqual(V1_PARTIAL.read);
    const beforeRestore = raw();
    expect(await b.state().replaceProgress(copy, 'restore')).toEqual({ ok: true });
    a.hear(beforeRestore);
    expect(a.state().read).toEqual(V1_PARTIAL.read);
  });

  it('follows storage being cleared elsewhere', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    map.clear();
    a.sync({ key: null, oldValue: null, newValue: null });
    expect(dataOf(a.state())).toEqual(emptyProgress());
  });

  it('deletes nothing when the safety copy cannot be written', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    failWrite = (k) => k === BACKUP_SLOT;
    expect((await a.state().reset()).ok).toBe(false);
    expect(saved()).toEqual(V2_FULL);
    expect(a.state().quiz).toEqual(V2_FULL.quiz);
  });
});

describe('two tabs writing at the same moment', () => {
  /**
   * Both tabs read the same record and write without seeing each other; the second write lands on top. As observed in
   * Chrome, the tab on top then gets the other's event (old value: the shared record), and the tab underneath gets an
   * event whose old value is its own write.
   */
  async function race(first: (t: Awaited<ReturnType<typeof openTab>>) => void, second: (t: Awaited<ReturnType<typeof openTab>>) => void) {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    const b = await openTab();
    const base = raw() as string;
    first(a);
    const fromA = raw() as string;
    map.set(KEY, base);
    second(b);
    const fromB = raw() as string;
    return { a, b, base, fromA, fromB };
  }

  it('merges the two, once, and both tabs end up the same', async () => {
    const { a, b, base, fromA, fromB } = await race((t) => t.state().markRead('caching'), (t) => t.state().markRead('quorums'));
    b.hear(base, fromA);
    expect(keys(saved().read)).toEqual(['caching', 'load-balancing', 'quorums']);
    a.hear(fromA, fromB);
    a.hear(fromB);
    writes = [];
    b.hear(base, fromA);
    expect(writes).toEqual([]);
    expect(a.state().read).toEqual(saved().read);
    expect(b.state().read).toEqual(saved().read);
  });

  it('does not merge when the other tab had seen the change', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    const b = await openTab();
    const base = raw();
    a.state().toggleBookmark('raft');
    const fromA = raw();
    b.hear(base);
    b.state().toggleBookmark('raft');
    a.hear(fromA);
    writes = [];
    a.hear(base);
    expect(writes).toEqual([]);
    expect(keys(saved().bookmarks)).toEqual(['caching']);
  });

  it.each(['reset first', 'reset second'])('lets a reset win over a change made at the same moment (%s)', async (order) => {
    const reset = (t: Awaited<ReturnType<typeof openTab>>) => void t.state().reset();
    const read = (t: Awaited<ReturnType<typeof openTab>>) => t.state().markRead('quorums');
    const first = order === 'reset first' ? reset : read;
    const { a, b, base, fromA, fromB } = await race(first, order === 'reset first' ? read : reset);
    b.hear(base, fromA);
    a.hear(fromA, fromB);
    a.hear(fromB);
    expect(saved()).toEqual(emptyProgress());
    expect(dataOf(a.state())).toEqual(emptyProgress());
    expect(dataOf(b.state())).toEqual(emptyProgress());
  });
});

describe('writes that fail', () => {
  it('keeps the change on screen, says it is unsaved, and saves it with the next successful write', async () => {
    const a = await openTab();
    const b = await openTab();
    failWrite = (k) => k === KEY;
    a.state().markRead('caching');
    expect(a.state().storageStatus).toBe('unsaved');
    expect(keys(a.state().read)).toEqual(['caching']);
    failWrite = () => false;
    b.state().markRead('quorums');
    a.sync();
    expect(keys(a.state().read)).toEqual(['caching', 'quorums']);
    a.state().markSolved('cache-eviction');
    expect(a.state().storageStatus).toBe('ok');
    expect(keys(saved().read)).toEqual(['caching', 'quorums']);
  });

  it('drops unsaved changes if progress is reset elsewhere', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    const b = await openTab();
    failWrite = (k) => k === KEY;
    a.state().markRead('caching');
    failWrite = () => false;
    const before = raw();
    b.state().reset();
    a.hear(before);
    expect(dataOf(a.state())).toEqual(emptyProgress());
    a.state().markRead('quorums');
    expect(keys(saved().read)).toEqual(['quorums']);
  });

  it('leaves an old record as it was when the copy taken before upgrading it fails', async () => {
    const old = envelope(V1_PARTIAL, 1);
    map.set(KEY, old);
    failWrite = (k) => k === BACKUP_SLOT;
    const a = await openTab();
    a.state().markRead('quorums');
    expect(raw()).toBe(old);
    expect(a.state().storageStatus).toBe('unsaved');
  });

  it('copies an older record written by an old tab before upgrading it', async () => {
    const a = await openTab();
    map.set(KEY, envelope(V1_PARTIAL, 1));
    a.state().markRead('quorums');
    expect(stored(BACKUP_SLOT)).toMatchObject({ reason: 'migration', schemaVersion: 1, data: V1_PARTIAL });
    expect(stored().version).toBe(2);
    expect(keys(saved().read)).toContain('quorums');
  });
});

describe('a record from a newer version', () => {
  it('is never rewritten by any action', async () => {
    map.set(KEY, NEWER);
    const a = await openTab();
    a.state().markRead('quorums');
    a.state().markSolved('cache-eviction');
    a.state().recordQuiz('quorums', 3, 3);
    a.state().toggleBookmark('raft');
    a.state().visit('quorums', 'quiz');
    expect((await a.state().reset()).ok).toBe(false);
    expect((await a.state().replaceProgress(V2_FULL, 'import')).ok).toBe(false);
    expect(raw()).toBe(NEWER);
    expect(map.has(BACKUP_SLOT)).toBe(false);
    expect(a.state().storageStatus).toBe('newer');
    expect(a.state().read.quorums).toBeTypeOf('number');
  });

  it('is respected by a tab that was already open', async () => {
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    map.set(KEY, NEWER);
    a.state().markRead('quorums');
    expect(raw()).toBe(NEWER);
    expect(a.state().storageStatus).toBe('newer');
  });

  it('leaves an earlier safety copy alone', async () => {
    const copy = JSON.stringify({ reason: 'reset', savedAt: 1, schemaVersion: 2, data: V2_FULL });
    map.set(BACKUP_SLOT, copy);
    map.set(KEY, NEWER);
    const a = await openTab();
    a.state().reset();
    a.state().replaceProgress(V2_FULL, 'restore');
    expect(map.get(BACKUP_SLOT)).toBe(copy);
  });

  it('keeps a newer safety copy from being overwritten after going back to an older version', async () => {
    const copy = JSON.stringify({ reason: 'reset', savedAt: 1, schemaVersion: 3, data: { x: 1 } });
    map.set(BACKUP_SLOT, copy);
    map.set(KEY, envelope(V2_FULL, 2));
    const a = await openTab();
    expect((await a.state().reset()).ok).toBe(false);
    expect((await a.state().replaceProgress(emptyProgress(), 'import')).ok).toBe(false);
    expect(map.get(BACKUP_SLOT)).toBe(copy);
    expect(saved()).toEqual(V2_FULL);
  });
});

describe('unreadable or unreachable storage', () => {
  it('keeps every damaged record that turns up', async () => {
    map.set(KEY, '{broken one');
    const a = await openTab();
    a.state().markRead('caching');
    map.set(KEY, '{broken two');
    a.state().markRead('quorums');
    const parked = [...map.entries()].filter(([k]) => k.startsWith(CORRUPT)).map(([, v]) => v);
    expect(parked.sort()).toEqual(['{broken one', '{broken two']);
  });

  it('does not overwrite a damaged record it cannot copy aside', async () => {
    map.set(KEY, '{broken');
    failWrite = (k) => k.startsWith(CORRUPT);
    const a = await openTab();
    a.state().markRead('caching');
    expect(raw()).toBe('{broken');
    expect(a.state().storageStatus).toBe('blocked');
    expect((await a.state().reset()).ok).toBe(false);
  });

  it('keeps working in memory when the browser refuses access', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new DOMException('denied', 'SecurityError');
      },
    });
    const a = await openTab();
    a.state().markRead('caching');
    a.sync();
    expect(a.state().storageStatus).toBe('unavailable');
    expect(keys(a.state().read)).toEqual(['caching']);
    expect((await a.state().replaceProgress(V2_FULL, 'import')).ok).toBe(false);
  });

  it('gives a tab opened mid-way exactly what has been saved', async () => {
    const a = await openTab();
    a.state().markRead('caching');
    const b = await openTab();
    a.state().markRead('quorums');
    b.state().markSolved('cache-eviction');
    const c = await openTab();
    expect(dataOf(c.state())).toEqual(saved());
    expect(keys(c.state().read)).toEqual(['caching', 'quorums']);
  });
});
