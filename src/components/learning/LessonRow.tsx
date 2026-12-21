import { Link } from 'react-router-dom';
import { Check, Circle, CircleCheck, CircleDot, Star } from 'lucide-react';
import type { ConceptMeta } from '../../data/catalog';
import { lessonPath } from '../../lib/lessonPath';
import { learningStatus, STATUS_LABEL, type LearningStatus } from '../../store/curriculum';
import type { LearningState } from '../../store/learning';
import { conceptStatus } from '../../store/progressData';

const ICON: Record<LearningStatus, { icon: typeof Circle; tone: string }> = {
  'not-started': { icon: Circle, tone: 'text-muted' },
  'in-progress': { icon: CircleDot, tone: 'text-primary' },
  completed: { icon: CircleCheck, tone: 'text-accent-strong' },
  mastered: { icon: Star, tone: 'text-accent-strong fill-accent-soft' },
};

/** Always shown next to the status in words, so the icon itself is decorative. */
export function StatusIcon({ status, className = 'size-5' }: { status: LearningStatus; className?: string }) {
  const { icon: Icon, tone } = ICON[status];
  return <Icon className={`shrink-0 ${tone} ${className}`} aria-hidden />;
}

/** One activity of a lesson: says whether it is done and links straight to it. */
function Activity({ to, done, label, state, lesson, className }: { to: string; done: boolean; label: string; state: string; lesson: string; className: string }) {
  return (
    <li className={className}>
      <Link
        to={to}
        className={`inline-flex min-h-9 w-full items-center justify-center gap-1 rounded-control border px-2 text-meta font-medium whitespace-nowrap transition hover:border-primary hover:text-primary ${done ? 'border-transparent bg-accent-soft text-accent-strong' : 'border-line text-muted'}`}
      >
        {done && <Check className="size-3.5 shrink-0" aria-hidden />}
        {label}
        <span className="sr-only">, {state}, {lesson}</span>
      </Link>
    </li>
  );
}

interface Props {
  concept: ConceptMeta;
  state: LearningState;
  /** Marks the lesson the learner is currently on. */
  current?: boolean;
  /** Adds the summary and the everyday picture, for pages that have room. */
  detail?: boolean;
}

export function LessonRow({ concept, state, current, detail }: Props) {
  const s = conceptStatus(state, concept.slug, concept.simId);
  const status = learningStatus(s);
  const quiz = state.quiz[concept.slug];
  return (
    <li className={`flex flex-col gap-2 px-3 py-3 sm:px-4 lg:flex-row lg:items-center lg:gap-4 ${current ? 'bg-primary-soft/40' : ''}`}>
      <Link to={lessonPath(concept)} aria-current={current ? 'step' : undefined} className="group flex min-h-11 min-w-0 flex-1 items-start gap-3">
        <StatusIcon status={status} className="mt-0.5 size-5" />
        <span className="min-w-0">
          <span className="block font-semibold text-ink group-hover:text-primary">{concept.title}</span>
          <span className="flex flex-wrap gap-x-3 text-meta text-muted">
            <span>{STATUS_LABEL[status]}</span>
            <span>{concept.level}</span>
            <span>{concept.minutes} min</span>
            {current && <span className="font-semibold text-primary">You are here</span>}
          </span>
          {detail && (
            <>
              <span className="mt-1 block max-w-2xl text-sm text-muted">{concept.summary}</span>
              <span className="mt-1 block text-meta font-medium text-accent-strong">Picture it: {concept.analogy.title}</span>
            </>
          )}
        </span>
      </Link>
      <ul aria-label={`Activities in ${concept.title}`} className="flex shrink-0 gap-1.5 pl-8 lg:pl-0">
        <Activity className="w-18" to={lessonPath(concept)} done={s.read} label="Read" state={s.read ? 'done' : 'not done'} lesson={concept.title} />
        {s.hasSim ? (
          <Activity className="w-18" to={lessonPath(concept, 'simulation')} done={s.solved} label="Lab" state={s.solved ? 'solved' : 'not solved'} lesson={concept.title} />
        ) : (
          <li className="flex w-18 items-center justify-center text-meta whitespace-nowrap text-muted">No lab</li>
        )}
        <Activity
          className="w-24"
          to={lessonPath(concept, 'quiz')}
          done={s.quizAttempted}
          label={quiz ? `Quiz ${quiz.correct}/${quiz.total}` : 'Quiz'}
          state={s.quizPerfect ? 'full marks' : s.quizAttempted ? 'taken' : 'not taken'}
          lesson={concept.title}
        />
      </ul>
    </li>
  );
}
