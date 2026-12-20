import { describe, expect, it } from 'vitest';
import { CONCEPTS, LESSON_DATA } from './all';
import { CONCEPTS as CATALOG } from './catalog';
import { toMeta } from './catalogMeta';
import { MODULES } from './modules';
import { GLOSSARY } from './glossary';

// The registry imports React.lazy only, so it is safe to load in a node test environment.
import { SIM_BY_ID, SIMS } from '../sims/registry';

describe('content integrity', () => {
  it('has unique concept slugs and every module has concepts', () => {
    expect(new Set(CONCEPTS.map((c) => c.slug)).size).toBe(CONCEPTS.length);
    for (const m of MODULES) expect(CONCEPTS.some((c) => c.moduleSlug === m.slug)).toBe(true);
  });

  it.each(CONCEPTS.map((c) => [c.slug, c] as const))('%s is complete', (_slug, c) => {
    expect(MODULES.some((m) => m.slug === c.moduleSlug)).toBe(true);
    expect(c.analogy.story.length).toBeGreaterThan(100);
    expect(c.analogy.mapping.length).toBeGreaterThanOrEqual(4);
    expect(c.analogy.breaksDown.length).toBeGreaterThan(20);
    expect(c.explanation.length).toBeGreaterThanOrEqual(3);
    for (const section of c.explanation) {
      expect(section.heading.length).toBeGreaterThan(3);
      expect(section.points.length).toBeGreaterThanOrEqual(2);
      for (const p of section.points) expect((p.match(/\*\*/g) ?? []).length % 2, `unbalanced bold in: ${p}`).toBe(0);
    }
    for (const scene of [c.analogyScene, c.conceptScene]) {
      expect(scene.caption.length).toBeGreaterThan(20);
      expect(scene.nodes.length).toBeGreaterThanOrEqual(3);
      const ids = scene.nodes.map((node) => node.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const edge of scene.edges ?? []) {
        expect(ids, `edge ${edge.from} → ${edge.to}`).toContain(edge.from);
        expect(ids, `edge ${edge.from} → ${edge.to}`).toContain(edge.to);
      }
      const h = scene.height ?? 520;
      for (const node of scene.nodes) {
        expect(node.x, `${node.id} x`).toBeGreaterThanOrEqual(60);
        expect(node.x, `${node.id} x`).toBeLessThanOrEqual(940);
        expect(node.y, `${node.id} y`).toBeGreaterThanOrEqual(50);
        expect(node.y, `${node.id} y`).toBeLessThanOrEqual(h - 40);
      }
    }
    // The two pictures share a layout so each real-life item sits where its system counterpart does.
    expect(c.analogyScene.nodes.length, 'same number of items in both pictures').toBe(c.conceptScene.nodes.length);
    expect(c.keyPoints.length).toBeGreaterThanOrEqual(4);
    expect(c.tradeoffs.length).toBeGreaterThanOrEqual(3);
    if (c.simId) expect(SIM_BY_ID[c.simId], `simulation ${c.simId}`).toBeDefined();
    expect(c.quiz.length).toBeGreaterThanOrEqual(3);
    for (const q of c.quiz) {
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(q.options.length);
      expect(new Set(q.options).size).toBe(q.options.length);
    }
  });

  it('generated catalog matches the content (run `npm run catalog` if this fails)', () => {
    expect(CATALOG).toEqual(CONCEPTS.map(toMeta));
  });

  it('every concept has a lesson with a five-stage scenario and at least three questions', () => {
    expect(Object.keys(LESSON_DATA)).toHaveLength(CONCEPTS.length);
    for (const c of CONCEPTS) {
      expect(LESSON_DATA[c.slug].guided.scenario, c.slug).toHaveLength(5);
      expect(c.quiz.length, c.slug).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(Object.entries(LESSON_DATA))('rich lesson %s is consistent', (slug, lesson) => {
    const concept = CONCEPTS.find((c) => c.slug === slug)!;
    expect(concept).toBeDefined();
    const edges = lesson.architecture.edges ?? [];
    const tagged = edges.filter((edge) => edge.step !== undefined);
    if (tagged.length) {
      // Step-through diagrams: a step may own several arrows, but every step needs one and no arrow may point past the list.
      expect([...new Set(tagged.map((edge) => edge.step))].sort(), 'every step has an arrow').toEqual(lesson.steps.map((_, i) => i + 1));
    } else expect(lesson.steps.length, 'one step per arrow').toBe(edges.length);
    expect(lesson.everyday.mapping.map(([, , num]) => num)).toEqual([1, 2, 3, 4, 5]);
    for (const r of lesson.related) expect(CONCEPTS.some((c) => c.slug === r.slug), r.slug).toBe(true);
    for (const row of lesson.comparison.rows) expect(row.length).toBe(lesson.comparison.columns.length);
    for (const q of concept.quiz) {
      expect(q.feedback?.length, q.question).toBe(q.options.length);
      expect(q.kind, q.question).toBeDefined();
      // The reason shown for the correct option must be the one that says it is right.
      expect(q.feedback![q.answer], q.question).toMatch(/^Right/);
      expect(q.feedback!.filter((f) => f.startsWith('Right')).length, q.question).toBe(1);
    }
  });

  it('gives every concept the full lesson template', () => {
    expect(Object.keys(LESSON_DATA).sort()).toEqual(CONCEPTS.map((c) => c.slug).sort());
  });

  it('uses every simulation exactly once', () => {
    const used = CONCEPTS.flatMap((c) => c.simId ?? []).sort();
    expect(used).toEqual(SIMS.map((s) => s.id).sort());
  });

  it('glossary terms are unique and link to real concepts', () => {
    expect(new Set(GLOSSARY.map((g) => g.term)).size).toBe(GLOSSARY.length);
    const slugs = new Set(CONCEPTS.map((c) => c.slug));
    for (const g of GLOSSARY) if (g.concept) expect(slugs.has(g.concept), g.term).toBe(true);
  });
});
