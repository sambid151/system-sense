import type { ScenarioStage } from '../../types';
import { RichText } from '../RichText';

/** A practical scenario told in phases: what happens, then what the design does about it. */
export function ScenarioTimeline({ stages }: { stages: ScenarioStage[] }) {
  return (
    <ol className="space-y-3">
      {stages.map((s, i) => (
        <li key={s.stage} className="rounded-2xl border border-line bg-surface p-4">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <span className="flex size-6 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">{i + 1}</span>
            {s.stage}
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {([['What happens', s.happens, 'bg-surface-2'], ['What the design does', s.response, 'bg-accent-soft']] as const).map(([title, text, tone]) => (
              <div key={title} className={`rounded-xl p-3 ${tone}`}>
                <p className="text-xs font-semibold tracking-wide text-muted uppercase">{title}</p>
                <p className="mt-1 text-[15px] leading-relaxed text-ink/90"><RichText text={text} /></p>
              </div>
            ))}
          </div>
        </li>
      ))}
    </ol>
  );
}
