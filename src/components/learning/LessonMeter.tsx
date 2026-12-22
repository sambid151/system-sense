import type { LearningStatus } from '../../store/curriculum';

/** In-progress segments are half filled, so the three states differ by shape as well as colour. */
const SEGMENT: Record<LearningStatus, string> = {
  'not-started': 'bg-line',
  'in-progress': 'bg-[linear-gradient(to_top,var(--primary-fill)_55%,var(--border)_55%)]',
  completed: 'bg-accent-fill',
  mastered: 'bg-accent-fill',
};

export function meterSummary(statuses: LearningStatus[]) {
  const completed = statuses.filter((s) => s === 'completed' || s === 'mastered').length;
  const mastered = statuses.filter((s) => s === 'mastered').length;
  const inProgress = statuses.filter((s) => s === 'in-progress').length;
  const text = [
    `${completed} of ${statuses.length} completed`,
    mastered ? `${mastered} mastered` : '',
    inProgress ? `${inProgress} in progress` : '',
  ].filter(Boolean).join(', ');
  return { completed, mastered, inProgress, text };
}

/** One segment per lesson, in lesson order. */
export function LessonMeter({ statuses, label, className = '' }: { statuses: LearningStatus[]; label?: string; className?: string }) {
  return (
    <span role="img" aria-label={`${label ? `${label}: ` : ''}${meterSummary(statuses).text}`} className={`flex gap-0.5 ${className}`}>
      {statuses.map((s, i) => (
        <span key={i} className={`h-2 min-w-0 flex-1 rounded-[2px] ${SEGMENT[s]}`} />
      ))}
    </span>
  );
}
