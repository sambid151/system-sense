/**
 * Makes tabs take turns writing progress, using the Web Locks API.
 *
 * A lock alone is not enough: each tab reads its own cached copy of localStorage, which can still be behind when the
 * lock is granted. Locks themselves are shared accurately between tabs, so each writer leaves a second lock whose
 * name carries a fingerprint of what it wrote. The next writer waits until its own copy matches before reading.
 * Nothing is added to the stored record.
 */
import { STORAGE_KEY } from './progressStorage';

const WRITE_LOCK = 'systemsense:progress';
const MARK = 'systemsense:progress:written:';
/** Longest wait for another tab to finish, for example one the browser has frozen. */
export const ACQUIRE_TIMEOUT_MS = 2_000;
/** Longest wait for this tab's copy of storage to catch up. */
export const FRESH_TIMEOUT_MS = 1_000;

/** Null where locks do not exist: older browsers, and pages not served over HTTPS or from localhost. */
export function lockManager(): LockManager | null {
  try {
    return typeof window !== 'undefined' && typeof navigator !== 'undefined' && navigator.locks ? navigator.locks : null;
  } catch {
    return null;
  }
}

function fingerprint(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return `${text.length}.${h >>> 0}`;
}

function record(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

/** The marker this tab holds for its own latest write. */
let held: { print: string; release: () => void } | null = null;

export function releaseMarker(): void {
  held?.release();
  held = null;
}

/** Another tab has written since: our marker no longer describes the record. */
export function releaseIfSuperseded(): void {
  if (held && held.print !== fingerprint(record())) releaseMarker();
}

async function latestMark(locks: LockManager): Promise<{ seq: number; print: string } | null> {
  const { held: all = [] } = await locks.query();
  let best: { seq: number; print: string } | null = null;
  for (const { name } of all) {
    if (!name?.startsWith(MARK)) continue;
    const [seq, print] = name.slice(MARK.length).split(':');
    if (!best || Number(seq) > best.seq) best = { seq: Number(seq), print };
  }
  return best;
}

/** Wait for the write the marker describes to reach this tab. Gives up after a while: an old build leaves no marker. */
function arrival(print: string): Promise<void> {
  if (fingerprint(record()) === print) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      window.removeEventListener('storage', check);
      clearTimeout(timer);
      resolve();
    };
    const check = () => {
      if (fingerprint(record()) === print) done();
    };
    const timer = setTimeout(done, FRESH_TIMEOUT_MS);
    window.addEventListener('storage', check);
  });
}

async function leaveMark(locks: LockManager, seq: number, text: string): Promise<void> {
  const print = fingerprint(text);
  const previous = held;
  await new Promise<void>((granted, failed) => {
    locks
      .request(`${MARK}${seq}:${print}`, { mode: 'shared' }, () => new Promise<void>((release) => {
        held = { print, release };
        granted();
      }))
      .catch(failed);
  });
  previous?.release();
}

/**
 * Run `task`, which reads and writes the record, while no other tab is doing so and after this tab has caught up.
 * Rejects without running the task if the lock cannot be had in time.
 */
export async function withWriteLock<T>(locks: LockManager, task: () => T): Promise<T> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), ACQUIRE_TIMEOUT_MS);
  try {
    return await locks.request(WRITE_LOCK, { signal: abort.signal }, async () => {
      clearTimeout(timer);
      let mark: Awaited<ReturnType<typeof latestMark>> = null;
      try {
        mark = await latestMark(locks);
        if (mark) await arrival(mark.print);
      } catch {
        /* no way to tell; carry on with what this tab has */
      }
      const before = record();
      const result = task();
      const after = record();
      if (after !== before) {
        try {
          await leaveMark(locks, (mark?.seq ?? 0) + 1, after);
        } catch {
          /* the write is made; only the next writer loses the hint */
        }
      }
      return result;
    });
  } finally {
    clearTimeout(timer);
  }
}
