import { useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { QuizQuestion } from '../types';
import { useProgress } from '../store/progress';
import { onRadioGroupKeyDown, radioTabIndex } from '../lib/radioGroup';

/** Knowledge check: pick an option, submit, then see why. Each question can be retried. */
export function Quiz({ slug, questions }: { slug: string; questions: QuizQuestion[] }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [submitted, setSubmitted] = useState<boolean[]>(() => questions.map(() => false));
  const recordQuiz = useProgress((s) => s.recordQuiz);
  const best = useProgress((s) => s.quiz[slug]);
  const correct = questions.filter((q, i) => submitted[i] && picked[i] === q.answer).length;
  const finished = submitted.every(Boolean);

  const submit = (qi: number) => {
    const next = submitted.map((s, i) => (i === qi ? true : s));
    setSubmitted(next);
    if (next.every(Boolean)) recordQuiz(slug, questions.filter((q, i) => picked[i] === q.answer).length, questions.length);
  };

  const retry = (qi: number) => {
    setSubmitted((s) => s.map((v, i) => (i === qi ? false : v)));
    setPicked((p) => p.map((v, i) => (i === qi ? null : v)));
  };

  const retakeAll = () => {
    setSubmitted(questions.map(() => false));
    setPicked(questions.map(() => null));
  };

  return (
    <section aria-labelledby="quiz-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="quiz-title" className="text-xl font-bold text-ink">Check your understanding</h2>
          <p className="text-sm text-muted">Pick an answer, then submit to see why it is right or wrong.</p>
        </div>
        {best && (
          <p className="text-sm text-muted">
            Best score: <b className="text-ink">{best.correct}/{best.total}</b>
          </p>
        )}
      </div>

      {questions.map((q, qi) => {
        const chosen = picked[qi];
        const done = submitted[qi];
        const right = chosen === q.answer;
        return (
          <fieldset key={q.question} className="rounded-2xl border border-line bg-surface p-5">
            <legend className="sr-only">Question {qi + 1}</legend>
            {q.kind && <p className="mb-1 text-xs font-semibold tracking-wide text-accent-strong uppercase">{q.kind}</p>}
            <p className="font-medium text-ink">
              <span className="mr-2 text-primary">Q{qi + 1}.</span>
              {q.question}
            </p>
            <div className="mt-3 grid gap-2" role="radiogroup" aria-label={`Answers for question ${qi + 1}`} onKeyDown={onRadioGroupKeyDown}>
              {q.options.map((option, oi) => {
                const selected = chosen === oi;
                // The correct answer is only revealed once the learner has answered correctly.
                const showRight = done && right && oi === q.answer;
                const showWrong = done && selected && !right;
                const style = showRight
                  ? 'border-accent bg-accent-soft'
                  : showWrong
                    ? 'border-danger/50 bg-danger/10'
                    : selected
                      ? 'border-primary bg-primary-soft'
                      : 'border-line hover:border-primary';
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={radioTabIndex(oi, chosen ?? -1)}
                    disabled={done}
                    onClick={() => setPicked((p) => p.map((v, i) => (i === qi ? oi : v)))}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm text-ink transition max-sm:min-h-11 ${style} ${done && !selected && !showRight ? 'opacity-60' : ''}`}
                  >
                    {showRight && <CheckCircle2 className="size-4 shrink-0 text-accent-strong" aria-label="Correct" />}
                    {showWrong && <XCircle className="size-4 shrink-0 text-danger-text" aria-label="Incorrect" />}
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>

            {!done ? (
              <button type="button" disabled={chosen === null} onClick={() => submit(qi)} className="mt-3 rounded-lg bg-primary-fill px-4 py-1.5 max-sm:min-h-11 text-sm font-semibold text-on-primary transition hover:bg-primary-fill-hover disabled:cursor-not-allowed disabled:opacity-40">
                Submit answer
              </button>
            ) : (
              <div className={`mt-3 animate-fade-up rounded-xl p-3 text-sm text-ink ${right ? 'bg-accent-soft' : 'bg-surface-2'}`}>
                <p>
                  <b>{right ? 'Correct. ' : 'Not quite. '}</b>
                  {q.feedback?.[chosen!] ?? (right ? q.explanation : 'That option does not solve the problem described. Think about which part is actually under strain.')}
                </p>
                {right && q.feedback && <p className="mt-1.5">{q.explanation}</p>}
                {!right && (
                  <button type="button" onClick={() => retry(qi)} className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:border-primary max-sm:min-h-11">
                    <RotateCcw className="size-4" /> Try again
                  </button>
                )}
              </div>
            )}
          </fieldset>
        );
      })}

      {finished && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary-soft p-4">
          <p className="font-semibold text-ink">
            You scored {correct}/{questions.length}. {correct === questions.length ? 'Perfect.' : 'Retry the ones you missed.'}
          </p>
          <button type="button" onClick={retakeAll} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:border-primary">
            <RotateCcw className="size-4" /> Retake all
          </button>
        </div>
      )}
    </section>
  );
}
