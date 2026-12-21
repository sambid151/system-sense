import { conceptStatus, type QuizRecord } from './progressData';

export interface ProgressSnapshot {
  read: Record<string, number>;
  solved: Record<string, number>;
  quiz: Record<string, QuizRecord>;
}

interface ConceptRef {
  slug: string;
  simId?: string;
}

/** Counts for a list of concepts. `fraction` is finished concepts only, so 0 done is always 0%. */
export function summarizeProgress<C extends ConceptRef>(state: ProgressSnapshot, concepts: C[]) {
  const statuses = concepts.map((c) => ({ concept: c, ...conceptStatus(state, c.slug, c.simId) }));
  const total = concepts.length;
  const done = statuses.filter((s) => s.done).length;
  const readCount = statuses.filter((s) => s.read).length;
  const solvedCount = statuses.filter((s) => s.solved).length;
  const quizCount = statuses.filter((s) => s.quizPerfect).length;
  const attemptedCount = statuses.filter((s) => s.quizAttempted).length;
  const masteredCount = statuses.filter((s) => s.mastered).length;
  const inProgressCount = statuses.filter((s) => s.started && !s.done).length;
  const labTotal = statuses.filter((s) => s.hasSim).length;
  const fraction = total ? done / total : 0;
  const started = statuses.some((s) => s.started);
  return { statuses, total, done, readCount, solvedCount, quizCount, attemptedCount, masteredCount, inProgressCount, labTotal, fraction, started };
}

/** Labs solved out of every lab in the playground, counted apart from concepts. */
export function labProgress(solved: Record<string, number>, simIds: string[]) {
  const done = simIds.filter((id) => solved[id]).length;
  return { done, total: simIds.length, fraction: simIds.length ? done / simIds.length : 0 };
}

/**
 * The lesson to resume: the most recently opened lesson that is not finished yet,
 * otherwise the first unfinished lesson in curriculum order, otherwise the first lesson.
 */
export function nextLesson<C extends ConceptRef>(state: ProgressSnapshot, concepts: C[]): C {
  const unfinished = concepts.filter((c) => !conceptStatus(state, c.slug, c.simId).done);
  const inProgress = unfinished
    .filter((c) => state.read[c.slug])
    .sort((a, b) => state.read[b.slug] - state.read[a.slug]);
  return inProgress[0] ?? unfinished[0] ?? concepts[0];
}
