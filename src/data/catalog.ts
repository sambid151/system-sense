import { CATALOG } from './catalog.generated';
import { MODULES } from './modules';
import type { ConceptMeta } from './catalogMeta';

export type { ConceptMeta };
export const CONCEPTS: ConceptMeta[] = CATALOG;

export const CONCEPT_BY_SLUG: Record<string, ConceptMeta> = Object.fromEntries(CONCEPTS.map((c) => [c.slug, c]));

export function conceptsForModule(moduleSlug: string) {
  return CONCEPTS.filter((c) => c.moduleSlug === moduleSlug);
}

export function conceptForSim(simId: string) {
  return CONCEPTS.find((c) => c.simId === simId);
}

/** Previous and next concepts in curriculum order. */
export function neighbours(slug: string) {
  const ordered = MODULES.flatMap((m) => conceptsForModule(m.slug));
  const i = ordered.findIndex((c) => c.slug === slug);
  return { prev: i > 0 ? ordered[i - 1] : undefined, next: i >= 0 && i < ordered.length - 1 ? ordered[i + 1] : undefined };
}
