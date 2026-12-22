/**
 * Makes tabs take turns writing progress, using the Web Locks API.
 *
 * A lock alone is not enough: each tab reads its own cached copy of localStorage, which can still be behind when the
 * lock is granted. So every locked write bumps a counter kept beside the record, and the writer then holds a second
 * lock naming that number. Locks are shared accurately between tabs, so the next writer knows which number to wait for
 * before it reads. It never writes over a copy it knows to be behind. The record itself is not changed by any of this.
 */
import { STORAGE_KEY } from './progressStorage';

const WRITE_LOCK = 'systemsense:progress';
const MARK = 'systemsense:progress:written:';
/** Counts locked writes of the record. Older builds leave it alone, which is safe: they only ever write afterwards. */
const REVISION_KEY = `${STORAGE_KEY}:rev`;
/** Longest wait for this tab's copy of storage to catch up before giving up without writing. */
export const FRESH_TIMEOUT_MS = 5_000;

/** This tab's copy of storage never caught up, so nothing was written. */
export class NotFresh extends Error {}

/** Null where locks do not exist: older browsers, and pages not served over HTTPS or from localhost. */
export function lockManager(): LockManager | null {
  try {
    return typeof window !== 'undefined' && typeof navigator !== 'undefined' && navigator.locks ? navigator.locks : null;
  } catch {
    return null;
  }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
const revision = () => Number(read(REVISION_KEY)) || 0;
/** Storage emptied by someone: there is nothing left that a write could destroy. */
const cleared = () => read(STORAGE_KEY) === null && read(REVISION_KEY) === null;

/** The marker this tab holds for its own latest write. A tab holds at most one. */
let held: { rev: number; release: () => void } | null = null;

export function releaseMarker(): void {
  held?.release();
  held = null;
}

/** A later write has arrived, or storage was emptied: our marker no longer says anything. */
export function releaseIfSuperseded(): void {
  if (held && (revision() > held.rev || cleared())) releaseMarker();
}

async function latestMark(locks: LockManager): Promise<number> {
  const { held: all = [] } = await locks.query();
  return all.reduce((max, { name }) => (name?.startsWith(MARK) ? Math.max(max, Number(name.slice(MARK.length)) || 0) : max), 0);
}

/** Wait for write number `rev` to reach this tab. */
function arrival(rev: number): Promise<boolean> {
  const fresh = () => revision() >= rev || cleared();
  if (fresh()) return Promise.resolve(true);
  return new Promise((resolve) => {
    const done = (ok: boolean) => {
      window.removeEventListener('storage', check);
      clearTimeout(timer);
      resolve(ok);
    };
    const check = () => {
      if (fresh()) done(true);
    };
    const timer = setTimeout(() => done(fresh()), FRESH_TIMEOUT_MS);
    window.addEventListener('storage', check);
  });
}

async function leaveMark(locks: LockManager, rev: number): Promise<void> {
  const previous = held;
  await new Promise<void>((granted, failed) => {
    locks
      .request(`${MARK}${rev}`, { mode: 'shared' }, () => new Promise<void>((release) => {
        held = { rev, release };
        granted();
      }))
      .catch(failed);
  });
  previous?.release();
}

/**
 * Run `task`, which reads and writes the record, while no other tab is doing so and after this tab has caught up.
 * Rejects without running the task if the signal aborts the wait for the lock, or this tab cannot catch up.
 */
export function withWriteLock<T>(locks: LockManager, task: () => T, signal?: AbortSignal): Promise<T> {
  return locks.request(WRITE_LOCK, signal ? { signal } : {}, async () => {
    let mark = 0;
    try {
      mark = await latestMark(locks);
    } catch {
      /* no way to ask: carry on with what this tab has */
    }
    if (mark && !(await arrival(mark))) throw new NotFresh();
    const before = read(STORAGE_KEY);
    const result = task();
    if (read(STORAGE_KEY) !== before) {
      try {
        const rev = Math.max(revision(), mark) + 1;
        localStorage.setItem(REVISION_KEY, String(rev));
        await leaveMark(locks, rev);
      } catch {
        /* the record is written; only the next writer loses the hint */
      }
    }
    return result;
  });
}
