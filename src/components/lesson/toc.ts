/** The lesson's sections, in order. Kept apart from the lesson body so a page that only needs a section's name (Home, Progress) does not pull in the whole lesson renderer. */

export interface TocEntry {
  id: string;
  label: string;
  /** What has to happen for the entry to be ticked. */
  kind: 'read' | 'sim' | 'quiz';
}

const entry = (id: string, label: string, kind: TocEntry['kind'] = 'read'): TocEntry => ({ id, label, kind });

const TOC = [
  entry('what', 'What is it?'),
  entry('why', 'Why we need it'),
  entry('everyday', 'Everyday analogy'),
  entry('architecture', 'How it works'),
  entry('trade-offs', 'Pros and cons'),
  entry('when', 'When to use it'),
  entry('simulation', 'Simulation challenge', 'sim'),
  entry('example', 'Practical scenario'),
  entry('quiz', 'Knowledge check', 'quiz'),
  entry('takeaways', 'Key takeaways'),
];

/** Display name of a lesson section id, or null for an id this version does not have. */
export function sectionLabel(id: string | null): string | null {
  return TOC.find((t) => t.id === id)?.label ?? null;
}

export function tocFor(simId?: string): TocEntry[] {
  return TOC.filter((t) => t.kind !== 'sim' || simId);
}
