import { useShallow } from 'zustand/react/shallow';
import { CONCEPTS } from '../data/catalog';
import { useProgress } from './progress';
import { summarizeProgress } from './summary';

/** Aggregate progress across every concept (or the given slugs), recomputed only when progress changes. */
export function useOverallProgress(slugs?: string[]) {
  const state = useProgress(useShallow((s) => ({ read: s.read, solved: s.solved, quiz: s.quiz })));
  const list = slugs ? CONCEPTS.filter((c) => slugs.includes(c.slug)) : CONCEPTS;
  return summarizeProgress(state, list);
}
