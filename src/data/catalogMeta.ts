import type { Concept } from '../types';

/** The small part of a concept that lists, cards and search need. */
export type ConceptMeta = Pick<Concept, 'slug' | 'moduleSlug' | 'title' | 'level' | 'minutes' | 'summary' | 'simId' | 'analogy'>;

export function toMeta({ slug, moduleSlug, title, level, minutes, summary, simId, analogy }: Concept): ConceptMeta {
  return { slug, moduleSlug, title, level, minutes, summary, ...(simId ? { simId } : {}), analogy };
}
