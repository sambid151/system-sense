import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BACKUP_SLOT } from './backupStorage';
import { emptyProgress, type ProgressData } from './progressData';
import { envelope, V1_EMPTY, V1_FULL, V1_PARTIAL, V1_WITH_JUNK, V1_WITH_JUNK_CLEANED, V2_FULL } from './progressFixtures';

const KEY = 'systemsense:progress';
const CORRUPT = 'systemsense:progress:corrupt';

/** Minimal in-memory localStorage that can be told to refuse writes, like a full or blocked browser store. */
class MemoryStorage {
  private map = new Map<string, string>();
  failWritesFor: (key: string) => boolean = () => false;
  get length() {
    return this.map.size;
  }
  key(i: number) {
    return [...this.map.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.map.has(k) ? (this.map.get(k) as string) : null;
  }
  setItem(k: string, v: string) {
    if (this.failWritesFor(k)) throw new DOMException('quota', 'QuotaExceededError');
    this.map.set(k, String(v));
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
  clear() {
    this.map.clear();
  }
}

let mem: MemoryStorage;

/** A fresh copy of the store module, as after a page reload, reading whatever is in `mem`. */
async function load() {
  vi.resetModules();
  return (await import('./progress')).useProgress;
}
const stored = (key = KEY) => JSON.parse(mem.getItem(key) as string);
const dataOnly = (s: ProgressData) => ({ read: s.read, solved: s.solved, quiz: s.quiz, bookmarks: s.bookmarks, lastVisit: s.lastVisit });

beforeEach(() => {
  mem = new MemoryStorage();
  vi.stubGlobal('localStorage', mem);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('loading existing v1 progress', () => {
  it('keeps everything and rewrites it as v2', async () => {
    mem.setItem(KEY, envelope(V1_PARTIAL, 1));
    const useProgress = await load();
    expect(dataOnly(useProgress.getState())).toEqual({ ...V1_PARTIAL, lastVisit: null });
    const written = stored();
    expect(written.version).toBe(2);
    expect(written.state).toEqual({ ...V1_PARTIAL, lastVisit: null });
  });

  it('keeps an untouched copy of the v1 data before migrating', async () => {
    mem.setItem(KEY, envelope(V1_PARTIAL, 1));
    await load();
    const backup = stored(BACKUP_SLOT);
    expect(backup.reason).toBe('migration');
    expect(backup.schemaVersion).toBe(1);
    expect(backup.data).toEqual(V1_PARTIAL);
  });

  it('survives repeated reloads without changing anything', async () => {
    mem.setItem(KEY, envelope(V1_FULL, 1));
    await load();
    const afterFirst = mem.getItem(KEY);
    const backupFirst = mem.getItem(BACKUP_SLOT);
    for (let i = 0; i < 3; i++) {
      const useProgress = await load();
      expect(dataOnly(useProgress.getState())).toEqual({ ...V1_FULL, lastVisit: null });
    }
    expect(mem.getItem(KEY)).toBe(afterFirst);
    expect(mem.getItem(BACKUP_SLOT)).toBe(backupFirst);
  });

  it('does not create a backup for an empty record', async () => {
    mem.setItem(KEY, envelope(V1_EMPTY, 1));
    const useProgress = await load();
    expect(dataOnly(useProgress.getState())).toEqual(emptyProgress());
    expect(mem.getItem(BACKUP_SLOT)).toBeNull();
  });

  it('keeps valid entries from a damaged record and saves the original first', async () => {
    mem.setItem(KEY, envelope(V1_WITH_JUNK, 1));
    const useProgress = await load();
    expect(dataOnly(useProgress.getState())).toEqual(V1_WITH_JUNK_CLEANED);
    expect(stored(BACKUP_SLOT).data.somethingNew).toEqual({ keepNothingHere: true });
  });
});

describe('loading current and unusual stored data', () => {
  it('loads a v2 record unchanged and writes no backup', async () => {
    mem.setItem(KEY, envelope(V2_FULL, 2));
    const useProgress = await load();
    expect(dataOnly(useProgress.getState())).toEqual(V2_FULL);
    expect(mem.getItem(BACKUP_SLOT)).toBeNull();
  });

  it('validates v2 data on load too, and backs up before dropping entries', async () => {
    mem.setItem(KEY, envelope({ ...V2_FULL, read: { ...V2_FULL.read, bad: 'x' } }, 2));
    const useProgress = await load();
    expect(useProgress.getState().read).toEqual(V2_FULL.read);
    expect(stored(BACKUP_SLOT).data.read.bad).toBe('x');
  });

  it('parks unreadable text instead of using or silently overwriting it', async () => {
    mem.setItem(KEY, '{"state": {"read": {"a1": 1766');
    const useProgress = await load();
    expect(dataOnly(useProgress.getState())).toEqual(emptyProgress());
    expect(mem.getItem(CORRUPT)).toBe('{"state": {"read": {"a1": 1766');
  });

  it.each(['"just a string"', '[1,2,3]', '42', 'null', '{"version":2}'])('does not trust stored value %s', async (raw) => {
    mem.setItem(KEY, raw);
    const useProgress = await load();
    expect(dataOnly(useProgress.getState())).toEqual(emptyProgress());
  });

  it('shows what it can of data from a newer build and leaves the record untouched', async () => {
    const newer = envelope({ ...V2_FULL, futureThing: { x: 1 } }, 3);
    mem.setItem(KEY, newer);
    const useProgress = await load();
    expect(dataOnly(useProgress.getState())).toEqual(V2_FULL);
    expect(useProgress.getState().storageStatus).toBe('newer');
    expect(mem.getItem(KEY)).toBe(newer);
    expect(mem.getItem(BACKUP_SLOT)).toBeNull();
  });

  it('starts empty and does not throw when storage is unavailable', async () => {
    vi.stubGlobal('localStorage', undefined);
    const useProgress = await load();
    expect(dataOnly(useProgress.getState())).toEqual(emptyProgress());
    expect(() => useProgress.getState().markRead('a1')).not.toThrow();
  });
});

describe('actions', () => {
  it('records and persists the last visited lesson and section', async () => {
    const useProgress = await load();
    useProgress.getState().visit('caching', 'architecture');
    expect(useProgress.getState().lastVisit).toMatchObject({ slug: 'caching', section: 'architecture' });
    expect(stored().state.lastVisit).toMatchObject({ slug: 'caching', section: 'architecture' });
  });

  it('reopening a lesson keeps the section already reached', async () => {
    const useProgress = await load();
    useProgress.getState().visit('caching', 'architecture');
    useProgress.getState().visit('caching', null);
    expect(useProgress.getState().lastVisit?.section).toBe('architecture');
    useProgress.getState().visit('quorums', null);
    expect(useProgress.getState().lastVisit).toMatchObject({ slug: 'quorums', section: null });
  });

  it('skips a repeat visit inside the refresh window', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_766_000_000_000);
    const useProgress = await load();
    useProgress.getState().visit('caching', 'quiz');
    const first = useProgress.getState().lastVisit;
    vi.setSystemTime(1_766_000_010_000);
    useProgress.getState().visit('caching', 'quiz');
    expect(useProgress.getState().lastVisit).toBe(first);
    vi.setSystemTime(1_766_000_070_000);
    useProgress.getState().visit('caching', 'quiz');
    expect(useProgress.getState().lastVisit?.at).toBe(1_766_000_070_000);
  });

  it('stamps a quiz result and keeps the best attempt', async () => {
    const useProgress = await load();
    useProgress.getState().recordQuiz('caching', 2, 3);
    expect(useProgress.getState().quiz.caching).toMatchObject({ correct: 2, total: 3 });
    expect(typeof useProgress.getState().quiz.caching.at).toBe('number');
    useProgress.getState().recordQuiz('caching', 1, 3);
    expect(useProgress.getState().quiz.caching.correct).toBe(2);
    useProgress.getState().recordQuiz('caching', 3, 3);
    expect(useProgress.getState().quiz.caching.correct).toBe(3);
  });

  it('reset saves a safety copy first', async () => {
    mem.setItem(KEY, envelope(V2_FULL, 2));
    const useProgress = await load();
    expect(await useProgress.getState().reset()).toEqual({ ok: true });
    expect(dataOnly(useProgress.getState())).toEqual(emptyProgress());
    expect(stored(BACKUP_SLOT)).toMatchObject({ reason: 'reset', data: V2_FULL });
  });

  it('reset of an empty record leaves an earlier backup alone', async () => {
    mem.setItem(BACKUP_SLOT, JSON.stringify({ reason: 'reset', savedAt: 1, schemaVersion: 2, data: V2_FULL }));
    const useProgress = await load();
    useProgress.getState().reset();
    expect(stored(BACKUP_SLOT).data).toEqual(V2_FULL);
  });
});

describe('replacing progress (import and restore)', () => {
  it('backs up what is there, then replaces it', async () => {
    mem.setItem(KEY, envelope(V1_PARTIAL, 1));
    const useProgress = await load();
    const incoming = { ...V2_FULL };
    expect(await useProgress.getState().replaceProgress(incoming, 'import')).toEqual({ ok: true });
    expect(dataOnly(useProgress.getState())).toEqual(V2_FULL);
    expect(stored().state).toEqual(V2_FULL);
    expect(stored(BACKUP_SLOT)).toMatchObject({ reason: 'import', data: { ...V1_PARTIAL, lastVisit: null } });
  });

  it('skips the backup when there is nothing to protect', async () => {
    const useProgress = await load();
    expect(await useProgress.getState().replaceProgress(V2_FULL, 'import')).toEqual({ ok: true });
    expect(mem.getItem(BACKUP_SLOT)).toBeNull();
  });

  it('changes nothing if the safety copy cannot be saved', async () => {
    mem.setItem(KEY, envelope(V1_PARTIAL, 1));
    const useProgress = await load();
    const before = mem.getItem(KEY);
    mem.failWritesFor = (k) => k === BACKUP_SLOT;
    const r = await useProgress.getState().replaceProgress(V2_FULL, 'import');
    expect(r.ok).toBe(false);
    expect(dataOnly(useProgress.getState())).toEqual({ ...V1_PARTIAL, lastVisit: null });
    expect(mem.getItem(KEY)).toBe(before);
  });

  it('rolls back if the new progress cannot be saved', async () => {
    mem.setItem(KEY, envelope(V2_FULL, 2));
    const useProgress = await load();
    mem.failWritesFor = (k) => k === KEY;
    const r = await useProgress.getState().replaceProgress({ ...emptyProgress(), read: { a1: 1_766_300_000_000 } }, 'import');
    expect(r.ok).toBe(false);
    expect(dataOnly(useProgress.getState())).toEqual(V2_FULL);
  });
});
