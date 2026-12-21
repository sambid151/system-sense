import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { saveBackup } from './backupStorage';
import { conceptStatus, emptyProgress, isEmptyProgress, migrateProgress, parseProgress, PROGRESS_SCHEMA_VERSION, type ProgressData } from './progressData';

export { conceptStatus };
export type { LastVisit, ProgressData, QuizRecord } from './progressData';

interface ProgressActions {
  toggleBookmark: (slug: string) => void;
  markRead: (slug: string) => void;
  markSolved: (simId: string) => void;
  recordQuiz: (slug: string, correct: number, total: number) => void;
  /** Remember which lesson and section the learner has open, for "continue learning". */
  visit: (slug: string, section: string | null) => void;
  /**
   * Replace all progress with `data` (already validated). The current progress is copied to the safety
   * backup first and the write is verified; if either step fails nothing is changed.
   */
  replaceProgress: (data: ProgressData, reason: 'import' | 'restore') => { ok: true } | { ok: false; error: string };
  /** Delete all progress. A safety copy is saved first; the result says whether that copy was written. */
  reset: () => { backedUp: boolean };
}

type ProgressState = ProgressData & ProgressActions;

const STORAGE_KEY = 'systemsense:progress';
/** Where unreadable stored text is parked, so a corrupted record is never just overwritten. */
const CORRUPT_KEY = 'systemsense:progress:corrupt';
/** Re-saving the same lesson and section within this window is skipped, to avoid needless writes. */
const VISIT_REFRESH_MS = 60_000;

let writeFailed = false;

function browserStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** localStorage that never throws, never feeds unparseable text to the store, and reports failed writes. */
const guardedStorage: StateStorage = {
  getItem: (name) => {
    const ls = browserStorage();
    if (!ls) return null;
    try {
      const raw = ls.getItem(name);
      if (raw === null) return null;
      try {
        const parsed: unknown = JSON.parse(raw);
        // Must be zustand's { state, version } envelope; anything else is parked, not used.
        if (typeof parsed !== 'object' || parsed === null || !('state' in parsed)) throw new Error('not a progress record');
        return raw;
      } catch {
        try {
          ls.setItem(CORRUPT_KEY, raw);
        } catch {
          /* could not park it; still do not use it */
        }
        return null;
      }
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      browserStorage()?.setItem(name, value);
    } catch {
      writeFailed = true;
    }
  },
  removeItem: (name) => {
    try {
      browserStorage()?.removeItem(name);
    } catch {
      /* nothing to remove */
    }
  },
};

const dataOf = (s: ProgressData): ProgressData => ({ read: s.read, solved: s.solved, quiz: s.quiz, bookmarks: s.bookmarks, lastVisit: s.lastVisit });

/** Before saved data is rewritten in a new shape or with entries left out, keep an untouched copy. */
function protectRaw(raw: unknown, version: number): void {
  const { data, dropped } = parseProgress(raw, 'lenient');
  if (dropped > 0 || !isEmptyProgress(data)) saveBackup('migration', raw, version);
}

/** Learner progress, kept in this browser's localStorage only. */
export const useProgress = create<ProgressState>()(
  persist<ProgressState, [], [], ProgressData>(
    (set, get) => ({
      ...emptyProgress(),
      toggleBookmark: (slug) =>
        set((s) => {
          const next = { ...s.bookmarks };
          if (next[slug]) delete next[slug];
          else next[slug] = Date.now();
          return { bookmarks: next };
        }),
      markRead: (slug) => set((s) => (s.read[slug] ? s : { read: { ...s.read, [slug]: Date.now() } })),
      markSolved: (simId) => set((s) => (s.solved[simId] ? s : { solved: { ...s.solved, [simId]: Date.now() } })),
      recordQuiz: (slug, correct, total) =>
        set((s) => {
          const prev = s.quiz[slug];
          // Keep the best attempt.
          if (prev && prev.correct >= correct) return s;
          return { quiz: { ...s.quiz, [slug]: { correct, total, at: Date.now() } } };
        }),
      visit: (slug, section) =>
        set((s) => {
          const lv = s.lastVisit;
          const now = Date.now();
          // Opening a lesson again must not forget the section the learner had reached in it.
          const keep = lv && lv.slug === slug && section === null ? lv.section : section;
          if (lv && lv.slug === slug && lv.section === keep && now - lv.at < VISIT_REFRESH_MS) return s;
          return { lastVisit: { slug, section: keep, at: now } };
        }),
      replaceProgress: (data, reason) => {
        const before = dataOf(get());
        if (!isEmptyProgress(before) && !saveBackup(reason, before)) {
          return { ok: false, error: 'A safety copy of your current progress could not be saved (browser storage may be full or blocked), so nothing was changed.' };
        }
        writeFailed = false;
        set(dataOf(data));
        if (writeFailed) {
          set(before);
          return { ok: false, error: 'Your browser refused to save the new progress, so your previous progress was kept.' };
        }
        return { ok: true };
      },
      reset: () => {
        const before = dataOf(get());
        const backedUp = isEmptyProgress(before) ? true : saveBackup('reset', before);
        set(emptyProgress());
        return { backedUp };
      },
    }),
    {
      name: STORAGE_KEY,
      version: PROGRESS_SCHEMA_VERSION,
      storage: createJSONStorage(() => guardedStorage),
      partialize: dataOf,
      // Called when the stored version differs from the current one (v1 -> v2, or data from a newer build).
      migrate: (persisted, version) => {
        protectRaw(persisted, version);
        return migrateProgress(persisted);
      },
      // Called on every load, including when versions match, so stored values are always validated, never trusted.
      merge: (persisted, current) => {
        const read = parseProgress(persisted, 'lenient');
        if (read.dropped > 0) saveBackup('migration', persisted, PROGRESS_SCHEMA_VERSION);
        return { ...current, ...read.data };
      },
    },
  ),
);
