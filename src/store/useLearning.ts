import { useShallow } from 'zustand/react/shallow';
import { SCENARIOS } from '../lib/buildScenarios';
import { SIM_BY_ID } from '../sims/registry';
import type { LabResolver, LearningState } from './learning';
import { useProgress } from './progress';

/** Everything the learning selectors need, re-rendering only when progress changes. */
export function useLearning(): LearningState {
  return useProgress(useShallow((s) => ({ read: s.read, solved: s.solved, quiz: s.quiz, bookmarks: s.bookmarks, lastVisit: s.lastVisit })));
}

/** Names and links for solved labs and build scenarios. Unknown ids (removed from the catalog) resolve to null. */
export const resolveLab: LabResolver = (id) => {
  if (id.startsWith('build:')) {
    const scenario = SCENARIOS.find((s) => `build:${s.id}` === id);
    return scenario ? { title: scenario.title, to: '/build', build: true } : null;
  }
  const sim = SIM_BY_ID[id];
  return sim ? { title: sim.title, to: `/playground/${id}` } : null;
};
