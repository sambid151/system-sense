/**
 * How lessons and modules are classified, filtered and ordered for the Home, Curriculum and Module pages.
 * Pure functions over saved progress and the catalog: nothing here is stored.
 */
import { revisionTopics, type LearningState, type LessonRef } from './learning';
import { conceptStatus, type ConceptStatus } from './progressData';
import type { ProgressSnapshot } from './summary';

export type LearningStatus = 'not-started' | 'in-progress' | 'completed' | 'mastered';

export const STATUS_LABEL: Record<LearningStatus, string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  completed: 'Completed',
  mastered: 'Mastered',
};

export function learningStatus(s: ConceptStatus): LearningStatus {
  if (s.mastered) return 'mastered';
  if (s.done) return 'completed';
  return s.started ? 'in-progress' : 'not-started';
}

export const statusOf = (state: ProgressSnapshot, c: LessonRef): LearningStatus => learningStatus(conceptStatus(state, c.slug, c.simId));

/** A module is only as far along as its least finished lesson allows. */
export function moduleStatus(statuses: LearningStatus[]): LearningStatus {
  if (statuses.length && statuses.every((s) => s === 'mastered')) return 'mastered';
  if (statuses.length && statuses.every((s) => s === 'mastered' || s === 'completed')) return 'completed';
  return statuses.some((s) => s !== 'not-started') ? 'in-progress' : 'not-started';
}

export const STATUS_FILTERS = ['all', 'in-progress', 'not-started', 'completed'] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

export const FILTER_LABEL: Record<StatusFilter, string> = {
  all: 'All',
  'in-progress': 'In progress',
  'not-started': 'Not started',
  completed: 'Completed',
};

export const toStatusFilter = (value: string | null): StatusFilter => STATUS_FILTERS.find((f) => f === value) ?? 'all';

/** "Completed" includes mastered lessons: mastery is a completed lesson with full marks. */
export function matchesFilter(status: LearningStatus, filter: StatusFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'completed') return status === 'completed' || status === 'mastered';
  return status === filter;
}

export interface SearchableLesson extends LessonRef {
  analogy?: { title: string };
}

/** Every word of the query must appear in the lesson's title, summary, analogy or module title. */
export function matchesQuery(c: SearchableLesson, moduleTitle: string, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = `${c.title} ${c.summary ?? ''} ${c.analogy?.title ?? ''} ${moduleTitle}`.toLowerCase();
  return words.every((w) => text.includes(w));
}

export function filterLessons<C extends SearchableLesson>(state: ProgressSnapshot, concepts: C[], moduleTitles: Record<string, string>, query: string, filter: StatusFilter): C[] {
  return concepts.filter((c) => matchesFilter(statusOf(state, c), filter) && matchesQuery(c, moduleTitles[c.moduleSlug] ?? '', query));
}

export type ModuleActionKind = 'resume' | 'continue' | 'start' | 'revise';

export interface ModuleAction<C extends LessonRef> {
  kind: ModuleActionKind;
  concept: C;
  section: string | null;
}

/**
 * The one thing to do next inside a module: go back to the unfinished lesson last open, else finish a lesson
 * already started, else start a new one, else retake the weakest quiz. Null once every lesson is mastered.
 */
export function moduleNextAction<C extends LessonRef>(state: LearningState, concepts: C[]): ModuleAction<C> | null {
  const status = (c: C) => conceptStatus(state, c.slug, c.simId);
  const last = concepts.find((c) => c.slug === state.lastVisit?.slug);
  if (last && !status(last).done) return { kind: 'resume', concept: last, section: state.lastVisit?.section ?? null };

  const open = concepts.find((c) => status(c).started && !status(c).done);
  if (open) {
    const s = status(open);
    const section = !s.read ? null : s.hasSim && !s.solved ? 'simulation' : 'quiz';
    return { kind: 'continue', concept: open, section };
  }

  const fresh = concepts.find((c) => !status(c).started);
  if (fresh) return { kind: 'start', concept: fresh, section: null };

  const weakest = revisionTopics(state, concepts)[0];
  return weakest ? { kind: 'revise', concept: weakest.concept, section: 'quiz' } : null;
}
