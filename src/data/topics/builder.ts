import type { ConceptBase, ConceptNotes, Level, QuizQuestion, Scene } from '../../types';
import { e, n } from '../notes/dsl';

/**
 * One compact description of a topic, expanded into the concept record, the bullet notes and
 * both pictures. Its lesson and drawing are written separately (see data/lessons/core).
 */
export interface TopicSpec {
  slug: string;
  module: string;
  title: string;
  level: Level;
  summary: string;
  simId?: string;
  analogy: string;
  story: string[];
  /** Five [emoji, everyday name, system name, diagram icon]. */
  items: [string, string, string, string][];
  differs: string[];
  what: string[];
  /** [title, detail] for each step. */
  steps: [string, string][];
  costs: string[];
  takeaways: string[];
  rows: [string, string, string][];
  realWorld: string[];
  /** [kind, question, [right option, reason], [wrong option, reason] x3] */
  quiz: [NonNullable<QuizQuestion['kind']>, string, [string, string], [string, string], [string, string], [string, string]][];
}

export interface Topic {
  concept: ConceptBase;
  notes: ConceptNotes;
}

const plain = (s: string) => s.replace(/\*\*/g, '');

const SPOTS = [
  [115, 280],
  [470, 280],
  [850, 85],
  [850, 280],
  [850, 475],
] as const;

function picture(caption: string, items: TopicSpec['items'], side: 1 | 2): Scene {
  return {
    caption,
    height: 560,
    nodes: items.map((item, i) => n(`n${i}`, SPOTS[i][0], SPOTS[i][1], side === 1 ? item[0] : item[3], item[side], { tone: i === 1 ? 'primary' : undefined })),
    edges: [1, 2, 3, 4].map((i) => e(i === 1 ? 'n0' : 'n1', `n${i}`, undefined, { flow: true })),
  };
}

/** Deterministic position for the correct option, so it is not always first. */
function place(question: string, right: [string, string], wrong: [string, string][]) {
  const at = [...question].reduce((a, c) => a + c.charCodeAt(0), 0) % 4;
  const all: [string, string][] = [...wrong];
  all.splice(at, 0, [right[0], `Right: ${right[1]}`]);
  return { options: all.map((o) => o[0]), feedback: all.map((o) => o[1]), answer: at };
}

export function topic(s: TopicSpec): Topic {
  const story = s.story.map(plain).join(' ');
  const quiz: QuizQuestion[] = s.quiz.map(([kind, question, right, ...wrong]) => ({ kind, question, ...place(question, right, wrong), explanation: right[1] }));
  return {
    concept: {
      slug: s.slug,
      moduleSlug: s.module,
      title: s.title,
      level: s.level,
      minutes: 10,
      summary: s.summary,
      simId: s.simId,
      analogy: { title: s.analogy, story, mapping: s.items.map(([, everyday, system]) => [everyday, system]), breaksDown: s.differs.map(plain).join(' ') },
      keyPoints: s.takeaways,
      tradeoffs: s.rows.map(([option, pros, cons]) => ({ option, pros, cons })),
      realWorld: s.realWorld,
      quiz,
    },
    notes: {
      explanation: [
        { heading: 'What it is', points: s.what },
        { heading: 'How it works', points: s.steps.map(([title, detail]) => `**${title}**: ${detail}`) },
        { heading: 'Trade-offs', points: s.costs },
      ],
      analogyScene: picture(`${s.analogy}: the everyday version.`, s.items, 1),
      conceptScene: picture(`${s.title}: the same shape in a system.`, s.items, 2),
    },
  };
}
