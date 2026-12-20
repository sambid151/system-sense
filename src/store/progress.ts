import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface QuizRecord {
  correct: number;
  total: number;
}

interface ProgressState {
  read: Record<string, number>;
  solved: Record<string, number>;
  quiz: Record<string, QuizRecord>;
  bookmarks: Record<string, number>;
  toggleBookmark: (slug: string) => void;
  markRead: (slug: string) => void;
  markSolved: (simId: string) => void;
  recordQuiz: (slug: string, correct: number, total: number) => void;
  reset: () => void;
}

/** Learner progress, kept in this browser's localStorage only. */
export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      read: {},
      solved: {},
      quiz: {},
      bookmarks: {},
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
          return { quiz: { ...s.quiz, [slug]: { correct, total } } };
        }),
      reset: () => set({ read: {}, solved: {}, quiz: {}, bookmarks: {} }),
    }),
    { name: 'systemsense:progress', version: 1 },
  ),
);

export function conceptStatus(
  state: Pick<ProgressState, 'read' | 'solved' | 'quiz'>,
  slug: string,
  simId?: string,
): { read: boolean; solved: boolean; quizPerfect: boolean; done: boolean; hasSim: boolean } {
  const read = Boolean(state.read[slug]);
  const hasSim = Boolean(simId);
  const solved = Boolean(simId && state.solved[simId]);
  const q = state.quiz[slug];
  const quizPerfect = Boolean(q && q.correct === q.total);
  return { read, solved, quizPerfect, hasSim, done: read && (solved || !hasSim) && quizPerfect };
}
