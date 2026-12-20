export type Level = 'Beginner' | 'Intermediate' | 'Advanced';

export interface QuizQuestion {
  question: string;
  options: string[];
  /** Index into options of the correct answer. */
  answer: number;
  explanation: string;
  /** Question style, shown as a small label. */
  kind?: 'Multiple choice' | 'Scenario' | 'Predict the outcome';
  /** Optional per-option reason, shown for the option the learner picked. */
  feedback?: string[];
}

export interface ComparisonTable {
  title: string;
  columns: string[];
  rows: string[][];
}

/** One phase of a practical scenario. */
export interface ScenarioStage {
  stage: string;
  happens: string;
  response: string;
}

/** The parts of a lesson beyond its core text: the staged scenario, more tables and the lab note. */
export interface GuidedExtras {
  scenario: ScenarioStage[];
  /** Comparison tables shown after the lesson's main one. */
  moreTables: ComparisonTable[];
  /** What the simulation leaves out, so it is not mistaken for a real system. */
  simNote?: string;
}

/** Extra content for lessons built with the full visual template (see data/lessons). */
export interface RichLesson {
  everyday: {
    /** Bullet points telling the real-life story. */
    scenario: string[];
    /** Rows of [real life, system design, number on the illustration]. */
    mapping: [string, string, number][];
    why: string;
    differs: string[];
  };
  whatIsIt: string[];
  whyNeed: { before: string[]; atScale: string[]; benefits: string[] };
  /** Steps numbered to match the arrows in the architecture diagram. */
  steps: { title: string; detail: string }[];
  architecture: Scene;
  components: { name: string; role: string }[];
  advantages: string[];
  tradeoffPoints: string[];
  whenToUse: string[];
  whenNot: string[];
  comparison: { columns: string[]; rows: string[][] };
  example: { title: string };
  takeaways: string[];
  related: { slug: string; why: string }[];
  /** Suggested experiments shown above the simulation. */
  tryThis: string[];
  comparisonTitle: string;
  /** Kind and per-option reasons for the concept's quiz questions, in the same order. */
  quizNotes?: { kind: NonNullable<QuizQuestion['kind']>; feedback: string[] }[];
  guided: GuidedExtras;
  /** Extra questions added after the concept's own. */
  extraQuiz?: QuizQuestion[];
}

export interface Analogy {
  /** Short name of the real-life scene, e.g. "Supermarket checkout lanes". */
  title: string;
  story: string;
  /** Pairs of [real-life thing, system-design thing]. */
  mapping: [string, string][];
  /** Where the analogy stops being accurate. */
  breaksDown: string;
}

export type SceneTone = 'primary' | 'accent' | 'warn' | 'danger' | 'muted';

export interface SceneNode {
  id: string;
  /** Centre position in a 1000-unit-wide canvas. */
  x: number;
  y: number;
  /** An emoji, or a diagram icon name such as "server" or "database". */
  icon: string;
  label: string;
  sub?: string;
  tone?: SceneTone;
  size?: 'sm' | 'md' | 'lg';
  /** Small tags drawn under the node: queued items, keys, tokens, versions. */
  chips?: string[];
}

export interface SceneEdge {
  from: string;
  to: string;
  label?: string;
  /** Animate dots moving along the edge. */
  flow?: boolean;
  tone?: SceneTone;
  dashed?: boolean;
  /** The step (starting at 1) this arrow belongs to, so a walkthrough can highlight it. */
  step?: number;
  /** Curve the edge sideways by this many units. */
  bend?: number;
}

export interface SceneZone {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  tone?: SceneTone;
}

export interface Scene {
  caption: string;
  nodes: SceneNode[];
  edges?: SceneEdge[];
  zones?: SceneZone[];
  /** Canvas height (width is always 1000). */
  height?: number;
}

export interface NoteSection {
  heading: string;
  /** Bullet points. Text wrapped in **double asterisks** is shown in bold. */
  points: string[];
}

export interface ConceptNotes {
  explanation: NoteSection[];
  analogyScene: Scene;
  conceptScene: Scene;
}

export interface Concept extends ConceptNotes {
  slug: string;
  moduleSlug: string;
  title: string;
  level: Level;
  minutes: number;
  summary: string;
  analogy: Analogy;
  keyPoints: string[];
  tradeoffs: { option: string; pros: string; cons: string }[];
  realWorld: string[];
  /** Absent for concepts where diagrams explain enough. */
  simId?: string;
  quiz: QuizQuestion[];
}

/** A concept as authored in data/concepts; notes and pictures are merged in from data/notes. */
export type ConceptBase = Omit<Concept, keyof ConceptNotes>;

export interface Module {
  slug: string;
  number: number;
  title: string;
  blurb: string;
  icon: string;
}

export interface GlossaryTerm {
  term: string;
  definition: string;
  analogy?: string;
  concept?: string;
}

export interface SimProps {
  /** Called once when the user meets the simulation's challenge. */
  onSolve: () => void;
}
