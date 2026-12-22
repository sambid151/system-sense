/** Ranking and grouping for the search dialog. Kept apart from the dialog so it can be tested. */

export type ResultKind = 'Lesson' | 'Lab' | 'Term';

export interface SearchResult {
  kind: ResultKind;
  title: string;
  /** Module the result belongs to; glossary terms without a lesson have none. */
  module?: string;
  sub: string;
  /** Extra text that can match but is not shown. */
  also?: string;
  to: string;
}

export const GROUP_LABEL: Record<ResultKind, string> = { Lesson: 'Lessons', Lab: 'Labs', Term: 'Glossary' };

/**
 * The results for a query, best first, with each kind kept together. Title matches rank above matches in the
 * description, and the group holding the best result comes first. An empty query suggests the first lessons.
 */
export function searchResults(index: SearchResult[], query: string, limit = 12, suggested = 8): SearchResult[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return index.filter((r) => r.kind === 'Lesson').slice(0, suggested);
  const inTitle = (r: SearchResult) => Number(r.title.toLowerCase().includes(needle));
  const ranked = index
    .filter((r) => `${r.title} ${r.also ?? ''} ${r.sub}`.toLowerCase().includes(needle))
    .sort((a, b) => inTitle(b) - inTitle(a))
    .slice(0, limit);
  return groupResults(ranked).flatMap((g) => g.items.map((i) => i.result));
}

/** Splits results into groups by kind, in order of first appearance. `index` is the position in the returned order. */
export function groupResults(results: SearchResult[]) {
  const kinds = [...new Set(results.map((r) => r.kind))];
  let index = 0;
  return kinds.map((kind) => ({ kind, items: results.filter((r) => r.kind === kind).map((result) => ({ result, index: index++ })) }));
}
