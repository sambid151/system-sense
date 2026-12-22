/**
 * Representative saved data, used by the migration, import and store tests. The v1 shapes are exactly what
 * the app wrote to localStorage before schema v2, so these are the "existing user" cases migration must keep.
 */
import type { ProgressData } from './progressData';

/** localStorage envelope written by zustand's persist middleware. */
export const envelope = (state: unknown, version: number) => JSON.stringify({ state, version });

/** A learner part-way through: several lessons read, some labs solved, a mix of quiz scores, two bookmarks. */
export const V1_PARTIAL = {
  read: { 'load-balancing': 1_766_300_000_000, caching: 1_766_400_000_000, 'consistent-hashing': 1_766_500_000_000 },
  solved: { 'load-balancing': 1_766_310_000_000, 'cache-eviction': 1_766_410_000_000, 'build:photo-app': 1_766_900_000_000 },
  quiz: { 'load-balancing': { correct: 3, total: 3 }, caching: { correct: 2, total: 3 } },
  bookmarks: { 'consistent-hashing': 1_766_600_000_000, quorums: 1_766_700_000_000 },
};

/** A learner who has opened the site but done nothing. */
export const V1_EMPTY = { read: {}, solved: {}, quiz: {}, bookmarks: {} };

/** A heavy user: many entries of every kind. */
export const V1_FULL = (() => {
  const slugs = ['load-balancing', 'caching', 'consistent-hashing', 'vertical-vs-horizontal', 'reverse-proxy', 'autoscaling', 'stateless-services', 'write-policies', 'cache-invalidation', 'replication-lag', 'quorums', 'partitioning'];
  const read: Record<string, number> = {};
  const solved: Record<string, number> = {};
  const quiz: Record<string, { correct: number; total: number }> = {};
  const bookmarks: Record<string, number> = {};
  slugs.forEach((s, i) => {
    read[s] = 1_766_000_000_000 + i * 86_400_000;
    solved[s] = 1_766_000_100_000 + i * 86_400_000;
    quiz[s] = { correct: i % 4 === 0 ? 2 : 3, total: 3 };
    if (i % 3 === 0) bookmarks[s] = 1_766_000_200_000 + i;
  });
  return { read, solved, quiz, bookmarks };
})();

/** Values the app itself would never write, but a hand-edited or damaged store might contain. */
export const V1_WITH_JUNK = {
  read: { 'load-balancing': 1_766_300_000_000, caching: 'yesterday', quorums: -5, raft: null, 'bad key!': 1_766_300_000_000, '__proto__': 1_766_300_000_000, constructor: 1_766_300_000_000 },
  solved: [1, 2, 3],
  quiz: {
    'load-balancing': { correct: 3, total: 3 },
    caching: { correct: 5, total: 3 },
    raft: { correct: 'two', total: 3 },
    quorums: 'perfect',
    sagas: { correct: 1.5, total: 3 },
  },
  bookmarks: { quorums: 1_766_700_000_000, 'consistent-hashing': Number.NaN },
  somethingNew: { keepNothingHere: true },
};

/** What `V1_WITH_JUNK` should become: every valid entry kept, every invalid one left out. */
export const V1_WITH_JUNK_CLEANED: ProgressData = {
  read: { 'load-balancing': 1_766_300_000_000 },
  solved: {},
  quiz: { 'load-balancing': { correct: 3, total: 3 } },
  bookmarks: { quorums: 1_766_700_000_000 },
  lastVisit: null,
};

/** A v2 record with a last visit and a timestamped quiz result. */
export const V2_FULL: ProgressData = {
  read: { 'load-balancing': 1_766_300_000_000 },
  solved: { 'load-balancing': 1_766_310_000_000 },
  quiz: { 'load-balancing': { correct: 3, total: 3, at: 1_766_320_000_000 }, caching: { correct: 1, total: 3, at: 1_766_330_000_000 } },
  bookmarks: { caching: 1_766_340_000_000 },
  lastVisit: { slug: 'caching', section: 'simulation', at: 1_766_350_000_000 },
};
