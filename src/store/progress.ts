/**
 * Learner progress, kept in this browser's localStorage only.
 *
 * Several tabs may be open. A change is therefore never written from this tab's memory: it is applied to the
 * record as it is in storage now, and only that result is written. See docs/PROGRESS_DATA.md, "Several tabs".
 */
import { create } from 'zustand';
import { saveBackup } from './backupStorage';
import { mergeProgress } from './mergeProgress';
import { conceptStatus, emptyProgress, isEmptyProgress, type ProgressData } from './progressData';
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
   * backup first; if that or the write fails, nothing is changed.
   */
  replaceProgress: (data: ProgressData, reason: 'import' | 'restore') => Result;
  /** Delete all progress. A safety copy is saved first; if it cannot be, nothing is deleted. */
  reset: () => Result;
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
/** What recent writes here started from, to recognise one made by another tab from the same record. */
let recentWrites: { base: string | null; replaces: boolean; at: number }[] = [];
const remember = (base: string | null, replaces = false) => {
  const at = Date.now();
  recentWrites = [...recentWrites.filter((w) => at - w.at < RACE_WINDOW_MS), { base, replaces, at }];
};

const dataOf = (s: ProgressData): ProgressData => ({ read: s.read, solved: s.solved, quiz: s.quiz, bookmarks: s.bookmarks, lastVisit: s.lastVisit });
const applyUnsaved = (data: ProgressData) => unsaved.reduce((d, change) => change(d), data);
const statusOf = (stored: Stored): StorageStatus => (stored.kind === 'ok' ? (unsaved.length ? 'unsaved' : 'ok') : stored.kind);

const REFUSED: Record<Exclude<StoredKind, 'ok'>, string> = {
  newer: 'Your saved progress was written by a newer version of SystemSense, so nothing was changed. Reload to update.',
  blocked: 'Your saved progress cannot be read or copied aside, so nothing was changed.',
  unavailable: 'This browser is not allowing storage, so nothing was changed.',
};
const NO_COPY = 'A safety copy of your current progress could not be saved (browser storage may be full or blocked, or the existing copy is from a newer version), so nothing was changed.';

/** Bring this tab up to date with storage. The browser events at the end call it; exported for tests. */
export let syncFromStorage: (event?: Pick<StorageEvent, 'key' | 'oldValue' | 'newValue'>) => void;

const initial = readStored();
// Bring an older record to the current shape straight away, after copying the original.
const initialSaved = !initial.original || writeStored(initial, initial.data);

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

  const run = (change: Change) => {
    const stored = readStored();
    if (stored.kind !== 'ok') {
      // The screen still responds, but nothing is written over a record this version must not touch.
      show(change(dataOf(get())), stored.kind);
      return;
    }
    const latest = applyUnsaved(stored.data);
    const next = change(latest);
    if (next === stored.data) {
      show(next, 'ok');
    } else if (writeStored(stored, next)) {
      unsaved = [];
      remember(stored.raw);
      show(next, 'ok');
    } else {
      if (next !== latest) unsaved.push(change);
      show(next, 'unsaved');
    }
  };

  /** Import, restore and reset: the whole record is replaced, and either all of that happens or none of it. */
  const replaceAll = (data: ProgressData, reason: 'import' | 'restore' | 'reset'): Result => {
    const stored = readStored();
    if (stored.kind !== 'ok') return { ok: false, error: REFUSED[stored.kind] };
    const before = applyUnsaved(stored.data);
    const copied = !isEmptyProgress(before);
    if (copied && !saveBackup(reason, before)) return { ok: false, error: NO_COPY };
    // The copy just taken is the one to keep: do not let a migration copy replace it.
    if (!writeStored(copied ? { ...stored, original: undefined } : stored, data)) {
      return { ok: false, error: 'Your browser refused to save the change, so your previous progress was kept.' };
    }
    unsaved = [];
    remember(stored.raw, true);
    show(data, 'ok');
    return { ok: true };
  };

  /** Another tab changed storage, or this one may have missed changes. Reading never writes, so tabs cannot loop. */
  syncFromStorage = (event) => {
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

    // Two tabs can write at the same moment, each without the other's change. The one whose write landed second can
    // tell: the event shows the other tab started from the same record this one did, yet storage holds this tab's
    // write. It merges the two. An import or reset made here is not merged: it replaces.
    let data = stored.data;
    const now = Date.now();
    recentWrites = recentWrites.filter((w) => now - w.at < RACE_WINDOW_MS);
    if (event?.key === STORAGE_KEY && stored.raw !== event.newValue && stored.raw !== event.oldValue) {
      const match = recentWrites.findIndex((w) => w.base === event.oldValue);
      if (match >= 0 && !recentWrites.some((w) => w.replaces)) {
        recentWrites.splice(match, 1);
        const base = readRecord(event.oldValue);
        const theirs = readRecord(event.newValue);
        if (base && theirs) {
          const merged = mergeProgress(base, theirs, data);
          if (JSON.stringify(merged) !== JSON.stringify(data) && writeStored(stored, merged)) {
            remember(stored.raw);
            data = merged;
          }
        }
      }
    }
    show(applyUnsaved(data), statusOf(stored));
  };

  return {
    ...initial.data,
    storageStatus: initial.kind !== 'ok' ? initial.kind : initialSaved ? 'ok' : 'unsaved',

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

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => syncFromStorage(e));
  // Pages restored from the back/forward cache missed any events sent while they were frozen.
  window.addEventListener('pageshow', (e) => e.persisted && syncFromStorage());
}
