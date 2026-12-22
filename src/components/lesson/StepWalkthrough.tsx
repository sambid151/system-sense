import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { RichLesson, Scene } from '../../types';
import { SceneView } from '../SceneView';

const BUTTON = 'inline-flex min-h-10 min-w-9 items-center justify-center rounded-lg border px-2 sm:min-w-10 sm:px-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40';
const ON = 'border-primary bg-primary-fill text-on-primary';
const OFF = 'border-line bg-surface text-ink hover:border-primary';

/**
 * An architecture diagram you can walk through: picking a step lights up its arrows.
 * Works with any scene whose edges carry a `step` number.
 */
export function StepWalkthrough({ scene, steps, label }: { scene: Scene; steps: RichLesson['steps']; label: string }) {
  /** 0 shows everything. */
  const [active, setActive] = useState(0);

  return (
    <div className="space-y-3">
      <SceneView scene={scene} label={label} activeStep={active} swipeHint={false} />

      <p className="text-sm font-semibold text-primary sm:hidden">Swipe the diagram, or tap its expand button, to see all of it →</p>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2" role="group" aria-label="Walk through the steps">
        <button type="button" aria-pressed={active === 0} onClick={() => setActive(0)} className={`${BUTTON} ${active === 0 ? ON : OFF}`}>All</button>
        {steps.map((s, i) => (
          <button key={s.title} type="button" aria-pressed={active === i + 1} aria-label={`Step ${i + 1}: ${s.title}`} onClick={() => setActive(i + 1)} className={`${BUTTON} ${active === i + 1 ? ON : OFF}`}>
            {i + 1}
          </button>
        ))}
        <span className="ml-auto flex gap-1.5 sm:gap-2">
          <button type="button" onClick={() => setActive(active - 1)} disabled={active === 0} aria-label="Previous step" className={`${BUTTON} ${OFF}`}><ChevronLeft className="size-4" aria-hidden /></button>
          <button type="button" onClick={() => setActive(active + 1)} disabled={active === steps.length} aria-label="Next step" className={`${BUTTON} ${OFF}`}><ChevronRight className="size-4" aria-hidden /></button>
        </span>
      </div>

      {/* One step at a time keeps its text next to the diagram; "All" lists every step. */}
      <ol className="space-y-2" aria-live="polite">
        {steps.map((s, i) => {
          if (active !== 0 && active !== i + 1) return null;
          const on = active === i + 1;
          return (
            <li key={s.title}>
              <button type="button" aria-pressed={on} onClick={() => setActive(on ? 0 : i + 1)} className={`flex w-full gap-3 rounded-2xl border p-4 text-left transition ${on ? 'border-primary bg-primary-soft/60' : 'border-line bg-surface hover:border-primary/50'}`}>
                <span className={`flex size-7 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${on ? 'bg-primary-fill text-on-primary' : 'bg-primary-soft text-primary'}`}>{i + 1}</span>
                <span>
                  <span className="block font-semibold text-ink">{s.title}</span>
                  <span className="mt-0.5 block text-[15px] text-ink/80">{s.detail}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
