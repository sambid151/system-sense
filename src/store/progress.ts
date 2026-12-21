/**
 * Learner progress, kept in this browser's localStorage only.
 *
 * Several tabs may be open. A change is therefore never written from this tab's memory: it is applied to the
 * record as it is in storage now, and only that result is written. Where the browser has Web Locks, tabs also take
 * turns doing that. See docs/PROGRESS_DATA.md, "Several tabs".
 */
import { create } from 'zustand';
import { saveBackup } from './backupStorage';
import { mergeProgress } from './mergeProgress';
import { conceptStatus, emptyProgress, isEmptyProgress, type ProgressData } from './progressData';
import { lockManager, releaseIfSuperseded, releaseMarker, withWriteLock } from './progressLock';
import { readRecord, readStored, STORAGE_KEY, writeStored, type Stored, type StoredKind } from './progressStorage';

export { conceptStatus };
export type { LastVisit, ProgressData, QuizRecord } from './progressData';

/** Whether what is on screen is also saved. `unsaved` means the last write failed. */
export type StorageStatus = 'ok' | 'unsaved' | 'newer' | 'blocked' | 'unavailable';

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

/** Re-saving the same lesson and section within this window is skipped, to avoid needless writes. */
const VISIT_REFRESH_MS = 60_000;
/** How long after a write another tab's write can still be one that never saw it. */
const RACE_WINDOW_MS = 2_000;

/** Changes made while storage refused writes. They are applied again on the next successful write. */
let unsaved: Change[] = [];
/**
 * Changes shown on screen and waiting for their turn to be saved, oldest first. Each asks for the lock on its own, so
 * the browser's queue keeps every change and replacement, from every tab, in the order it was made.
 */
let waiting: Change[] = [];
/** The latest save that had to wait. */
let latestSave: Promise<unknown> = Promise.resolve();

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
const statusOf = (stored: Stored): StorageStatus => (stored.kind === 'ok' ? (unsaved.length ? 'unsaved' : 'ok') : stored.kind);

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
/** Set by the store: write everything that is still waiting, without waiting any longer. */
let saveNow = () => {};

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

  /** Apply a change to the record as it is stored now, and write it. */
  const persist = (change: Change) => {
    const stored = readStored();
    if (stored.kind !== 'ok') {
      // The screen still responds, but nothing is written over a record this version must not touch.
      show(change(dataOf(get())), stored.kind);
      return;
    }
    const latest = applyAll(stored.data, unsaved);
    const next = change(latest);
    // What is still waiting stays on screen.
    const shown = applyAll(next, waiting);
    if (next === stored.data) {
      show(shown, 'ok');
    } else if (writeStored(stored, next)) {
      unsaved = [];
      remember(stored.raw);
      show(shown, 'ok');
    } else {
      if (next !== latest) unsaved.push(change);
      show(shown, 'unsaved');
    }
  };

  const commit = (change: Change) => {
    const at = waiting.indexOf(change);
    if (at < 0) return; // already written as the page was closing
    waiting.splice(at, 1);
    persist(change);
  };

  const run = (change: Change) => {
    const locks = lockManager();
    if (!locks) return persist(change);
    show(change(dataOf(get())), get().storageStatus);
    waiting.push(change);
    // Still not our turn after a while: save anyway. Losing the change for certain would be worse.
    latestSave = withWriteLock(locks, () => commit(change)).catch(() => commit(change));
  };

  saveNow = () => {
    while (waiting.length) commit(waiting[0]);
  };

  /** Import, restore and reset: the whole record is replaced, and either all of that happens or none of it. */
  const replaceNow = (data: ProgressData, reason: 'import' | 'restore' | 'reset'): Result => {
    const stored = readStored();
    if (stored.kind !== 'ok') return { ok: false, error: REFUSED[stored.kind] };
    const before = applyAll(stored.data, unsaved);
    const copied = !isEmptyProgress(before);
    if (copied && !saveBackup(reason, before)) return { ok: false, error: NO_COPY };
    // The copy just taken is the one to keep: do not let a migration copy replace it.
    if (!writeStored(copied ? { ...stored, original: undefined } : stored, data)) {
      return { ok: false, error: 'Your browser refused to save the change, so your previous progress was kept.' };
    }
    unsaved = [];
    remember(stored.raw, true);
    show(applyAll(data, waiting), 'ok');
    return { ok: true };
  };

  const replaceAll = (data: ProgressData, reason: 'import' | 'restore' | 'reset'): Promise<Result> => {
    const locks = lockManager();
    if (!locks) return Promise.resolve(replaceNow(data, reason));
    const result = withWriteLock(locks, () => replaceNow(data, reason)).catch((): Result => ({ ok: false, error: BUSY }));
    latestSave = result;
    return result;
  };

  /** Another tab changed storage, or this one may have missed changes. Reading never writes, so tabs cannot loop. */
  syncFromStorage = (event) => {
    if (event && event.key !== STORAGE_KEY && event.key !== null) return;
    releaseIfSuperseded();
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

    // Without a lock (an older tab or browser, or a page being closed) two tabs can write at the same moment, each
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
          run((data) => {
            const merged = mergeProgress(base, theirs, data);
            return JSON.stringify(merged) === JSON.stringify(data) ? data : merged;
          });
          return;
        }
      }
    }
    show(applyAll(applyAll(stored.data, unsaved), waiting), statusOf(stored));
  };

  return {
    ...initial.data,
    storageStatus: initial.kind,

    toggleBookmark: (slug) => {
      // What the learner asked for is decided from what this tab shows, not flipped again on the stored value.
      const add = !get().bookmarks[slug];
      const at = Date.now();
      run((d) => {
        if (Boolean(d.bookmarks[slug]) === add) return d;
        const bookmarks = { ...d.bookmarks };
        if (add) bookmarks[slug] = at;
        else delete bookmarks[slug];
        return { ...d, bookmarks };
      });
    },
    markRead: (slug) => {
      const at = Date.now();
      run((d) => (d.read[slug] ? d : { ...d, read: { ...d.read, [slug]: at } }));
    },
    markSolved: (simId) => {
      const at = Date.now();
      run((d) => (d.solved[simId] ? d : { ...d, solved: { ...d.solved, [simId]: at } }));
    },
    recordQuiz: (slug, correct, total) => {
      const at = Date.now();
      // Keep the best attempt, whichever tab made it.
      run((d) => (d.quiz[slug] && d.quiz[slug].correct >= correct ? d : { ...d, quiz: { ...d.quiz, [slug]: { correct, total, at } } }));
    },
    visit: (slug, section) => {
      const at = Date.now();
      run((d) => {
        const lv = d.lastVisit;
        // Opening a lesson again must not forget the section the learner had reached in it.
        const keep = lv && lv.slug === slug && section === null ? lv.section : section;
        if (lv && lv.slug === slug && lv.section === keep && at - lv.at < VISIT_REFRESH_MS) return d;
        return { ...d, lastVisit: { slug, section: keep, at } };
      });
    },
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
  if (locks) latestSave = withWriteLock(locks, upgrade).catch(upgrade);
  else upgrade();
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => syncFromStorage(e));
  // Pages restored from the back/forward cache missed any events sent while they were frozen.
  window.addEventListener('pageshow', (e) => e.persisted && syncFromStorage());
  // A page being closed cannot wait its turn: write what is still waiting now.
  // A page being closed or hidden cannot wait its turn: write what is still waiting now. "hidden" is the last
  // moment some browsers offer before a tab is discarded, and pagehide does not fire at all in every engine.
  const saveImmediately = () => {
    saveNow();
    releaseMarker();
  };
  window.addEventListener('pagehide', saveImmediately);
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && saveImmediately());
}
