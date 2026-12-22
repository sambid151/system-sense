/**
 * Learner progress, kept in this browser's localStorage only.
 *
 * Several tabs may be open. A change is therefore never written from this tab's memory: it is applied to the
 * record as it is in storage now, and only that result is written. Where the browser has Web Locks, the change is first
 * saved on its own, and the record is only ever written while holding the lock. See docs/PROGRESS_DATA.md, "Several tabs".
 */
import { create } from 'zustand';
import { saveBackup } from './backupStorage';
import { mergeProgress } from './mergeProgress';
import { conceptStatus, emptyProgress, isEmptyProgress, type ProgressData } from './progressData';
import { applyOp, markReplaced, readJournal, removeJournal, replacedAt, stamp, writeJournal, type Op, type Pending } from './progressJournal';
import { lockManager, NotFresh, releaseIfSuperseded, releaseMarker, withWriteLock } from './progressLock';
import { readRecord, readStored, STORAGE_KEY, writeStored, type Stored, type StoredKind } from './progressStorage';

export { conceptStatus };
export type { LastVisit, ProgressData, QuizRecord } from './progressData';

/**
 * Whether what is on screen is also in the record. `waiting`: saved on its own, but another tab is holding things up.
 * `unsaved`: the last write failed.
 */
export type StorageStatus = 'ok' | 'waiting' | 'unsaved' | 'newer' | 'blocked' | 'unavailable';

type Result = { ok: true } | { ok: false; error: string };

interface ProgressActions {
  toggleBookmark: (slug: string) => void;
  markRead: (slug: string) => void;
  markSolved: (simId: string) => void;
  recordQuiz: (slug: string, correct: number, total: number) => void;
  /** Remember which lesson and section the learner has open, for "continue learning". */
  visit: (slug: string, section: string | null) => void;
  /**
   * Replace all progress with `data` (already validated). The current progress is copied to the safety
   * backup first; if that or the write fails, nothing is changed. Resolves once it is saved.
   */
  replaceProgress: (data: ProgressData, reason: 'import' | 'restore') => Promise<Result>;
  /** Delete all progress. A safety copy is saved first; if it cannot be, nothing is deleted. */
  reset: () => Promise<Result>;
}

type ProgressState = ProgressData & ProgressActions & { storageStatus: StorageStatus };

/** A change to progress. Returns the object it was given when there is nothing to change. */
type Change = (data: ProgressData) => ProgressData;

/** How long a change or a replacement may wait for other tabs before the learner is told. */
export const PATIENCE_MS = 2_000;
/** How long after a write another tab's write can still be one that never saw it. */
const RACE_WINDOW_MS = 2_000;

/** Changes made while storage refused writes. They are applied again on the next successful write. */
let unsaved: Change[] = [];
/**
 * Changes shown on screen and not yet in the record, oldest first. Each asks for the lock on its own, so the browser's
 * queue keeps every change and replacement, from every tab, in the order it was made.
 */
let waiting: Pending[] = [];
/** Set while a change has waited longer than it should, or this tab could not catch up. */
let stalled = false;
/** Every save that has had to wait, chained so that one promise covers them all. */
let latestSave: Promise<unknown> = Promise.resolve();
const track = (save: Promise<unknown>) => (latestSave = Promise.allSettled([latestSave, save]));

/** Resolves when everything changed so far has been written, or has failed to be. */
export async function settled(): Promise<void> {
  let seen;
  do {
    seen = latestSave;
    await seen;
  } while (seen !== latestSave);
}
/** What recent writes here started from, to recognise one made by another tab from the same record. */
let recentWrites: { base: string | null; replaces: boolean; at: number }[] = [];
const remember = (base: string | null, replaces = false) => {
  const at = Date.now();
  recentWrites = [...recentWrites.filter((w) => at - w.at < RACE_WINDOW_MS), { base, replaces, at }];
};

const dataOf = (s: ProgressData): ProgressData => ({ read: s.read, solved: s.solved, quiz: s.quiz, bookmarks: s.bookmarks, lastVisit: s.lastVisit });
const applyAll = (data: ProgressData, changes: Change[]) => changes.reduce((d, change) => change(d), data);
const applyOps = (data: ProgressData, entries: Pending[]) => entries.reduce((d, { op }) => applyOp(d, op), data);
const statusOf = (stored: Stored): StorageStatus => (stored.kind === 'ok' ? (unsaved.length ? 'unsaved' : stalled ? 'waiting' : 'ok') : stored.kind);
/** Saved changes from every tab, plus this tab's own, made no later than `cutoff` and not since replaced. */
function due(cutoff: number): Pending[] {
  const all = new Map<string | number, Pending>();
  for (const entry of [...readJournal(), ...waiting]) all.set(entry.key ?? entry.order, entry);
  return [...all.values()].filter((e) => e.order <= cutoff).sort((a, b) => a.order - b.order);
}

const REFUSED: Record<Exclude<StoredKind, 'ok'>, string> = {
  newer: 'Your saved progress was written by a newer version of SystemSense, so nothing was changed. Reload to update.',
  blocked: 'Your saved progress cannot be read or copied aside, so nothing was changed.',
  unavailable: 'This browser is not allowing storage, so nothing was changed.',
};
const BUSY = 'Another tab is still saving, so nothing was changed. Try again.';
const NO_COPY = 'A safety copy of your current progress could not be saved (browser storage may be full or blocked, or the existing copy is from a newer version), so nothing was changed.';

/** Bring this tab up to date with storage. The browser events at the end call it; exported for tests. */
export let syncFromStorage: (event?: Pick<StorageEvent, 'key' | 'oldValue' | 'newValue'>) => void;

const initial = readStored();
/** Changes left by a tab that closed before it could write them are part of what is shown from the start. */
const leftOver = lockManager() && initial.kind === 'ok' ? readJournal().filter((e) => e.order > replacedAt()) : [];
/** Set by the store: write whatever saved changes are still not in the record. */
let drain = () => {};

export const useProgress = create<ProgressState>()((set, get) => {
  /** Show `data`, keeping the old object for any part that has not changed so nothing re-renders needlessly. */
  const show = (data: ProgressData, storageStatus: StorageStatus) => {
    const now = get();
    const next: Partial<ProgressState> = {};
    for (const key of Object.keys(dataOf(data)) as (keyof ProgressData)[]) {
      if (JSON.stringify(now[key]) !== JSON.stringify(data[key])) Object.assign(next, { [key]: data[key] });
    }
    if (now.storageStatus !== storageStatus) next.storageStatus = storageStatus;
    if (Object.keys(next).length) set(next);
  };

  /** Apply a change to the record as it is stored now, and write it. False when the write failed. */
  const persist = (change: Change): boolean => {
    const stored = readStored();
    if (stored.kind !== 'ok') {
      // The screen still responds, but nothing is written over a record this version must not touch.
      show(change(dataOf(get())), stored.kind);
      return false;
    }
    const latest = applyAll(stored.data, unsaved);
    const next = change(latest);
    // What is still waiting stays on screen.
    const shown = applyOps(next, waiting);
    if (next === stored.data) {
      show(shown, statusOf(stored));
      return true;
    }
    if (writeStored(stored, next)) {
      unsaved = [];
      remember(stored.raw);
      show(shown, statusOf(stored));
      return true;
    }
    if (next !== latest) unsaved.push(change);
    show(shown, 'unsaved');
    return false;
  };

  /** Under the lock: put every change made up to `cutoff` into the record. */
  const commit = (cutoff: number) => {
    const entries = due(cutoff);
    const replaced = replacedAt();
    const live = entries.filter((e) => e.order > replaced);
    waiting = waiting.filter((w) => !entries.some((e) => (e.key ?? e.order) === (w.key ?? w.order)));
    if (!waiting.length) stalled = false;
    if (persist((data) => applyOps(data, live))) removeJournal(entries);
  };

  const save = (cutoff: number) => {
    const locks = lockManager();
    if (!locks) return;
    // Say so if it takes long. The request stays queued: nothing is written without the lock.
    const patience = setTimeout(() => {
      if (!waiting.some((w) => w.order <= cutoff)) return;
      stalled = true;
      set({ storageStatus: statusOf(readStored()) });
    }, PATIENCE_MS);
    track(
      withWriteLock(locks, () => commit(cutoff))
        .catch((error: unknown) => {
          // Locks exist but cannot be used here (a sandboxed frame, say): behave as a browser without them.
          if (!(error instanceof NotFresh)) return commit(cutoff);
          // This tab is behind: leave the change saved on its own and try again when storage next changes.
          stalled = true;
          set({ storageStatus: statusOf(readStored()) });
        })
        .finally(() => clearTimeout(patience)),
    );
  };

  const run = (op: Op) => {
    if (!lockManager()) return void persist((data) => applyOp(data, op));
    const { kind } = readStored();
    show(applyOp(dataOf(get()), op), kind === 'ok' ? get().storageStatus : kind);
    // A record this version must not touch gets no saved changes either.
    if (kind !== 'ok') return;
    const order = stamp();
    waiting.push({ op, order, key: writeJournal(op, order) });
    save(order);
  };

  drain = () => save(stamp());

  /** A change worked out from other records, which only matters where someone wrote without the lock. */
  const derived = (change: Change) => {
    const locks = lockManager();
    if (!locks) return void persist(change);
    track(withWriteLock(locks, () => persist(change)));
  };

  /** Import, restore and reset: the whole record is replaced, and either all of that happens or none of it. */
  const replaceNow = (data: ProgressData, reason: 'import' | 'restore' | 'reset', cutoff: number): Result => {
    const stored = readStored();
    if (stored.kind !== 'ok') return { ok: false, error: REFUSED[stored.kind] };
    // Changes made before this was asked for belong to what is being replaced, so they go into the safety copy.
    const earlier = lockManager() ? due(cutoff) : [];
    const before = applyOps(applyAll(stored.data, unsaved), earlier.filter((e) => e.order > replacedAt()));
    const copied = !isEmptyProgress(before);
    if (copied && !saveBackup(reason, before)) return { ok: false, error: NO_COPY };
    // The copy just taken is the one to keep: do not let a migration copy replace it.
    if (!writeStored(copied ? { ...stored, original: undefined } : stored, data)) {
      return { ok: false, error: 'Your browser refused to save the change, so your previous progress was kept.' };
    }
    unsaved = [];
    remember(stored.raw, true);
    if (lockManager()) {
      markReplaced(cutoff);
      removeJournal(earlier);
      waiting = waiting.filter((w) => w.order > cutoff);
    }
    if (!waiting.length) stalled = false;
    show(applyOps(data, waiting), statusOf(stored));
    return { ok: true };
  };

  const replaceAll = (data: ProgressData, reason: 'import' | 'restore' | 'reset'): Promise<Result> => {
    const locks = lockManager();
    const cutoff = stamp();
    if (!locks) return Promise.resolve(replaceNow(data, reason, cutoff));
    // Unlike a change, a replacement does not wait indefinitely: it is refused, and nothing is changed.
    const abort = new AbortController();
    const patience = setTimeout(() => abort.abort(), PATIENCE_MS);
    const result = withWriteLock(locks, () => {
      clearTimeout(patience);
      return replaceNow(data, reason, cutoff);
    }, abort.signal)
      .catch((): Result => ({ ok: false, error: BUSY }))
      .finally(() => clearTimeout(patience));
    track(result);
    return result;
  };

  /** Another tab changed storage, or this one may have missed changes. Reading never writes, so tabs cannot loop. */
  syncFromStorage = (event) => {
    releaseIfSuperseded();
    // Something in storage changed and this tab had given up: try again.
    if (stalled && waiting.length) drain();
    if (event && event.key !== STORAGE_KEY && event.key !== null) return;
    const stored = readStored();
    if (stored.kind === 'unavailable') return;
    if (stored.kind !== 'ok') {
      unsaved = [];
      recentWrites = [];
      show(stored.data, stored.kind);
      return;
    }
    // Deleted or reset elsewhere: changes waiting here must not bring old records back.
    if (isEmptyProgress(stored.data)) unsaved = [];

    // Without a lock (an older tab or browser) two tabs can write at the same moment, each
    // without the other's change. The one whose write landed second can tell: the event shows the other tab started
    // from the same record this one did, yet storage holds this tab's write. It merges the two. An import or reset
    // made here is not merged: it replaces.
    const now = Date.now();
    recentWrites = recentWrites.filter((w) => now - w.at < RACE_WINDOW_MS);
    if (event?.key === STORAGE_KEY && stored.raw !== event.newValue && stored.raw !== event.oldValue) {
      const match = recentWrites.findIndex((w) => w.base === event.oldValue);
      if (match >= 0 && !recentWrites.some((w) => w.replaces)) {
        recentWrites.splice(match, 1);
        const base = readRecord(event.oldValue);
        const theirs = readRecord(event.newValue);
        if (base && theirs) {
          derived((data) => {
            const merged = mergeProgress(base, theirs, data);
            return JSON.stringify(merged) === JSON.stringify(data) ? data : merged;
          });
          return;
        }
      }
    }
    show(applyOps(applyAll(stored.data, unsaved), waiting), statusOf(stored));
  };

  return {
    ...applyOps(initial.data, leftOver),
    storageStatus: initial.kind,

    // What the learner asked for is decided from what this tab shows, not flipped again on the stored value.
    toggleBookmark: (slug) => run({ type: 'bookmark', slug, add: !get().bookmarks[slug], at: Date.now() }),
    markRead: (slug) => run({ type: 'read', slug, at: Date.now() }),
    markSolved: (id) => run({ type: 'solved', id, at: Date.now() }),
    recordQuiz: (slug, correct, total) => run({ type: 'quiz', slug, correct, total, at: Date.now() }),
    visit: (slug, section) => run({ type: 'visit', slug, section, at: Date.now() }),
    replaceProgress: (data, reason) => replaceAll(dataOf(data), reason),
    reset: () => replaceAll(emptyProgress(), 'reset'),
  };
});

// Bring an older record to the current shape straight away, after copying the original.
if (initial.original) {
  const upgrade = () => {
    const stored = readStored();
    if (stored.original && !writeStored(stored, stored.data)) useProgress.setState({ storageStatus: 'unsaved' });
  };
  const locks = lockManager();
  // A tab that cannot catch up leaves the upgrade to another: it never writes a copy it knows to be behind.
  if (locks) track(withWriteLock(locks, upgrade).catch((error: unknown) => error instanceof NotFresh || upgrade()));
  else upgrade();
}

if (leftOver.length) drain();

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => syncFromStorage(e));
  // Pages restored from the back/forward cache missed any events sent while they were frozen.
  window.addEventListener('pageshow', (e) => e.persisted && syncFromStorage());
  // Nothing needs writing as a page goes: unwritten changes are already saved. Its marker goes with it.
  window.addEventListener('pagehide', releaseMarker);
}
