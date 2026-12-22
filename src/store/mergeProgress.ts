/**
 * Combine two records that were both made from the same `base` without seeing each other, as happens when two tabs
 * write at the same moment. `mine` is the one now in storage. Pure and deterministic.
 */
import { isEmptyProgress, type ProgressData, type QuizRecord } from './progressData';

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Entry by entry: a side that did not change gives way to the one that did; `both` settles the rest. */
function mergeMap<T>(base: Record<string, T>, theirs: Record<string, T>, mine: Record<string, T>, both: (theirs: T, mine: T) => T): Record<string, T> {
  const out: Record<string, T> = {};
  for (const key of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
    const [b, t, m] = [base[key], theirs[key], mine[key]];
    const value = same(t, b) ? m : same(m, b) ? t : t !== undefined && m !== undefined ? both(t, m) : (m ?? t);
    if (value !== undefined) out[key] = value;
  }
  return out;
}

const earliest = (t: number, m: number) => Math.min(t, m);
const best = (t: QuizRecord, m: QuizRecord) => (t.correct > m.correct ? t : m);

export function mergeProgress(base: ProgressData, theirs: ProgressData, mine: ProgressData): ProgressData {
  // The other tab deleted everything: a change made at the same moment must not undo that.
  if (isEmptyProgress(theirs) && !isEmptyProgress(base)) return theirs;
  const visits = [theirs.lastVisit, mine.lastVisit];
  return {
    read: mergeMap(base.read, theirs.read, mine.read, earliest),
    solved: mergeMap(base.solved, theirs.solved, mine.solved, earliest),
    quiz: mergeMap(base.quiz, theirs.quiz, mine.quiz, best),
    bookmarks: mergeMap(base.bookmarks, theirs.bookmarks, mine.bookmarks, (_, m) => m),
    lastVisit: same(theirs.lastVisit, base.lastVisit) ? mine.lastVisit : same(mine.lastVisit, base.lastVisit) ? theirs.lastVisit : (visits[0]?.at ?? 0) > (visits[1]?.at ?? 0) ? visits[0] : visits[1],
  };
}
