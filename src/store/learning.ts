/**
 * What to show a learner next, and how they are doing, worked out only from their saved progress and the
 * catalog. Pure functions: nothing here is stored, invented or hardcoded, and every total comes from the
 * list of concepts it is given.
 */
import { conceptStatus, type LastVisit } from './progressData';
import { nextLesson, summarizeProgress, type ProgressSnapshot } from './summary';

export interface LessonRef {
  slug: string;
  moduleSlug: string;
  title: string;
  simId?: string;
  /** Shown on the "continue" card when the catalog provides them. */
  summary?: string;
  minutes?: number;
  level?: string;
}

export interface LearningState extends ProgressSnapshot {
  bookmarks: Record<string, number>;
  lastVisit: LastVisit | null;
}

const isDone = (s: LearningState, c: LessonRef) => conceptStatus(s, c.slug, c.simId).done;
const hasAnyProgress = (s: LearningState) =>
  s.lastVisit !== null || Object.keys(s.read).length + Object.keys(s.solved).length + Object.keys(s.quiz).length > 0;

export type ContinueKind = 'resume' | 'next' | 'start' | 'complete';

export interface ContinueTarget<C extends LessonRef> {
  concept: C;
  /** Section to open within the lesson, when the learner left part-way through one. */
  section: string | null;
  kind: ContinueKind;
}

/**
 * Where "Continue learning" should go.
 *  - the lesson last open, at the section last reached, while it is unfinished
 *  - once that lesson is finished: the next unfinished lesson after it in curriculum order
 *  - no last visit recorded (progress saved before it existed): the most recently read unfinished lesson
 *  - nothing yet: the first lesson
 *  - everything finished: the last lesson visited
 */
export function continueLearning<C extends LessonRef>(state: LearningState, concepts: C[]): ContinueTarget<C> {
  const last = state.lastVisit ? concepts.find((c) => c.slug === state.lastVisit?.slug) : undefined;
  if (concepts.every((c) => isDone(state, c))) return { concept: last ?? concepts[0], section: null, kind: 'complete' };
  if (last && !isDone(state, last)) return { concept: last, section: state.lastVisit?.section ?? null, kind: 'resume' };
  if (last) {
    const after = concepts.slice(concepts.indexOf(last) + 1).find((c) => !isDone(state, c));
    return { concept: after ?? concepts.find((c) => !isDone(state, c)) ?? last, section: null, kind: 'next' };
  }
  if (!hasAnyProgress(state)) return { concept: concepts[0], section: null, kind: 'start' };
  return { concept: nextLesson(state, concepts), section: null, kind: 'resume' };
}

export type RecommendationKind = 'revise' | 'lab' | 'quiz' | 'next';

export interface Recommendation<C extends LessonRef> {
  concept: C;
  kind: RecommendationKind;
  section: string | null;
  /** Why this is suggested, stated from the learner's own results. */
  reason: string;
}

const ratio = (q: { correct: number; total: number }) => q.correct / q.total;

/** Lessons whose best quiz score was not perfect, weakest first. */
export function revisionTopics<C extends LessonRef>(state: LearningState, concepts: C[]) {
  return concepts
    .filter((c) => state.quiz[c.slug] && state.quiz[c.slug].correct < state.quiz[c.slug].total)
    .map((c) => ({ concept: c, correct: state.quiz[c.slug].correct, total: state.quiz[c.slug].total }))
    .sort((a, b) => a.correct / a.total - b.correct / b.total || (state.quiz[b.concept.slug].at ?? 0) - (state.quiz[a.concept.slug].at ?? 0));
}

/**
 * Suggestions drawn only from unfinished work the learner has actually started: quizzes they did not ace,
 * labs for lessons they have read, quizzes still to take, then the next lesson in a module they are in.
 * Empty for someone with no history. `exclude` keeps the "continue" lesson from being listed twice.
 */
export function recommendations<C extends LessonRef>(state: LearningState, concepts: C[], opts: { limit?: number; exclude?: string[] } = {}): Recommendation<C>[] {
  const { limit = 4, exclude = [] } = opts;
  const out: Recommendation<C>[] = [];
  const taken = new Set(exclude);
  const add = (r: Recommendation<C>) => {
    if (out.length < limit && !taken.has(r.concept.slug)) {
      taken.add(r.concept.slug);
      out.push(r);
    }
  };
  const readAt = (c: LessonRef) => state.read[c.slug] ?? 0;

  for (const t of revisionTopics(state, concepts)) {
    add({ concept: t.concept, kind: 'revise', section: 'quiz', reason: `Your best quiz score was ${t.correct}/${t.total}. Review the lesson, then try again.` });
  }
  const recentFirst = [...concepts].sort((a, b) => readAt(b) - readAt(a));
  for (const c of recentFirst) {
    const s = conceptStatus(state, c.slug, c.simId);
    if (s.read && s.hasSim && !s.solved) add({ concept: c, kind: 'lab', section: 'simulation', reason: 'You have read this lesson, but its lab is not solved yet.' });
  }
  for (const c of recentFirst) {
    const s = conceptStatus(state, c.slug, c.simId);
    if (s.read && (s.solved || !s.hasSim) && !state.quiz[c.slug]) add({ concept: c, kind: 'quiz', section: 'quiz', reason: s.hasSim ? 'Lesson read and lab solved. The quiz is what is left.' : 'Lesson read. The quiz is what is left.' });
  }
  // Next lesson in each module the learner has started, most recently active module first.
  const touched = (c: LessonRef) => Boolean(state.read[c.slug] || state.quiz[c.slug] || (c.simId && state.solved[c.simId]));
  const modules = [...new Set(concepts.filter(touched).map((c) => c.moduleSlug))];
  modules.sort((a, b) => Math.max(...concepts.filter((c) => c.moduleSlug === b).map(readAt)) - Math.max(...concepts.filter((c) => c.moduleSlug === a).map(readAt)));
  for (const m of modules) {
    const next = concepts.find((c) => c.moduleSlug === m && !touched(c));
    if (next) add({ concept: next, kind: 'next', section: null, reason: 'The next lesson in a module you have started.' });
  }
  return out;
}

export type ActivityKind = 'read' | 'lab' | 'build' | 'quiz' | 'bookmark';

export interface Activity {
  id: string;
  kind: ActivityKind;
  title: string;
  to: string;
  at: number;
}

/** A lab or build scenario's display name and link, or null if it is not in the current catalog. */
export type LabResolver = (id: string) => { title: string; to: string; build?: boolean } | null;

/** Newest first. Built from the timestamps already stored with progress; nothing is estimated. */
export function recentActivity<C extends LessonRef>(state: LearningState, concepts: C[], resolveLab: LabResolver, limit = 8): Activity[] {
  const lesson = (c: C) => `/learn/${c.moduleSlug}/${c.slug}`;
  const bySlug = new Map(concepts.map((c) => [c.slug, c]));
  const out: Activity[] = [];
  for (const [slug, at] of Object.entries(state.read)) {
    const c = bySlug.get(slug);
    if (c) out.push({ id: `read:${slug}`, kind: 'read', title: c.title, to: lesson(c), at });
  }
  for (const [id, at] of Object.entries(state.solved)) {
    const lab = resolveLab(id);
    if (lab) out.push({ id: `lab:${id}`, kind: lab.build ? 'build' : 'lab', title: lab.title, to: lab.to, at });
  }
  for (const [slug, q] of Object.entries(state.quiz)) {
    const c = bySlug.get(slug);
    if (c && q.at) out.push({ id: `quiz:${slug}`, kind: 'quiz', title: `${c.title} (${q.correct}/${q.total})`, to: lesson(c), at: q.at });
  }
  for (const [slug, at] of Object.entries(state.bookmarks)) {
    const c = bySlug.get(slug);
    if (c) out.push({ id: `bookmark:${slug}`, kind: 'bookmark', title: c.title, to: lesson(c), at });
  }
  return out.sort((a, b) => b.at - a.at).slice(0, limit);
}

/** Per-module counts, in the order of `moduleSlugs`. */
export function moduleProgress<C extends LessonRef>(state: ProgressSnapshot, concepts: C[], moduleSlugs: string[]) {
  return moduleSlugs.map((slug) => {
    const list = concepts.filter((c) => c.moduleSlug === slug);
    const s = summarizeProgress(state, list);
    return { moduleSlug: slug, total: s.total, done: s.done, fraction: s.fraction, readCount: s.readCount, labTotal: s.labTotal, solvedCount: s.solvedCount, quizCount: s.quizCount, attempted: list.filter((c) => state.quiz[c.slug]).length };
  });
}

/** Quiz results across the curriculum. `averagePercent` is over best scores of quizzes actually taken. */
export function quizStats<C extends LessonRef>(state: ProgressSnapshot, concepts: C[]) {
  const taken = concepts.filter((c) => state.quiz[c.slug]);
  const perfect = taken.filter((c) => state.quiz[c.slug].correct === state.quiz[c.slug].total).length;
  const average = taken.length ? Math.round((taken.reduce((a, c) => a + ratio(state.quiz[c.slug]), 0) / taken.length) * 100) : null;
  return { total: concepts.length, attempted: taken.length, perfect, averagePercent: average };
}

const dayStart = (t: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** "Today", "Yesterday", "3 days ago", or a short date. */
export function formatWhen(at: number, now: number = Date.now()): string {
  const days = Math.round((dayStart(now) - dayStart(at)) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  const sameYear = new Date(at).getFullYear() === new Date(now).getFullYear();
  return new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) });
}
