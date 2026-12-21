import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, Pause, Play, RotateCcw, Target } from 'lucide-react';
import { onRadioGroupKeyDown, radioTabIndex } from '../lib/radioGroup';

/** Runs `fn` every `ms` while `running` is true. Always calls the latest `fn`. */
export function useTicker(fn: () => void, ms: number, running: boolean) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => ref.current(), ms);
    return () => window.clearInterval(id);
  }, [ms, running]);
}

/** Calls onSolve once, the first time `met` becomes true. Returns whether it has been met. */
export function useChallenge(met: boolean, onSolve: () => void) {
  const [solved, setSolved] = useState(false);
  useEffect(() => {
    if (met && !solved) {
      setSolved(true);
      onSolve();
    }
  }, [met, solved, onSolve]);
  return solved;
}

/** Counts how many consecutive ticks a condition has held. */
export function useHeld(condition: boolean, tick: number) {
  const [held, setHeld] = useState(0);
  const last = useRef(tick);
  useEffect(() => {
    if (tick === last.current) return;
    last.current = tick;
    setHeld((h) => (condition ? h + 1 : 0));
  }, [tick, condition]);
  useEffect(() => {
    if (tick === 0) setHeld(0);
  }, [tick]);
  return held;
}

export type Tone = 'good' | 'bad' | 'warn' | 'neutral';

export interface MetricItem {
  label: string;
  value: ReactNode;
  tone?: Tone;
}

const toneClass: Record<Tone, string> = {
  good: 'text-accent-strong',
  bad: 'text-danger-text',
  warn: 'text-warn-text',
  neutral: 'text-ink',
};

interface SimShellProps {
  challenge: string;
  solved: boolean;
  controls?: ReactNode;
  metrics?: MetricItem[];
  children: ReactNode;
  running?: boolean;
  onToggle?: () => void;
  onReset?: () => void;
  hint?: ReactNode;
  status?: ReactNode;
}

export function SimShell({ challenge, solved, controls, metrics, children, running, onToggle, onReset, hint, status }: SimShellProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <div
        className={`flex flex-wrap items-start gap-3 border-b border-line px-4 py-3 transition-colors ${
          solved ? 'bg-accent-soft' : 'bg-surface-2'
        }`}
      >
        {solved ? (
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-accent-strong" aria-hidden />
        ) : (
          <Target className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        )}
        <div className="min-w-0 flex-1">
          <p className={`text-meta font-semibold ${solved ? 'text-accent-strong' : 'text-primary'}`}>{solved ? 'Challenge solved' : 'Your challenge'}</p>
          <p className="text-sm font-medium text-ink">{challenge}</p>
          {status && <div className="mt-1 text-xs text-muted">{status}</div>}
        </div>
        <div className="flex gap-2">
          {onToggle && (
            <button
              type="button"
              onClick={onToggle}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-fill px-3 py-1.5 max-sm:min-h-11 text-sm font-medium text-on-primary transition hover:bg-primary-fill-hover"
            >
              {running ? <Pause className="size-4" /> : <Play className="size-4" />}
              {running ? 'Pause' : 'Run'}
            </button>
          )}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 max-sm:min-h-11 text-sm font-medium text-ink transition hover:border-primary"
            >
              <RotateCcw className="size-4" /> Reset
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-0 lg:grid-cols-[280px_1fr]">
        {controls && <div className="space-y-4 border-b border-line p-4 lg:border-r lg:border-b-0">{controls}</div>}
        <div className="min-w-0 p-4">
          {children}
          {metrics && metrics.length > 0 && (
            <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {metrics.map((m) => (
                <div key={m.label} className="rounded-xl border border-line bg-surface-2 px-3 py-2">
                  <dt className="text-meta text-muted">{m.label}</dt>
                  <dd className={`font-mono text-lg font-semibold tabular-nums ${toneClass[m.tone ?? 'neutral']}`}>{m.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {hint && <p className="mt-3 text-xs text-muted">{hint}</p>}
        </div>
      </div>
    </div>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}

export function Slider({ label, value, min, max, step = 1, onChange, format }: SliderProps) {
  return (
    <label className="block">
      <span className="flex items-center justify-between text-sm">
        <span className="font-medium text-ink">{label}</span>
        <span className="font-mono text-xs text-primary tabular-nums">{format ? format(value) : value}</span>
      </span>
      <input
        type="range"
        className="mt-1.5 w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}

export function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-ink">{label}</p>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label} onKeyDown={onRadioGroupKeyDown}>
        {options.map((o, i) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            tabIndex={radioTabIndex(i, options.findIndex((x) => x.value === value))}
            onClick={() => onChange(o.value)}
            className={`min-h-8 rounded-lg border px-3 py-1 text-xs font-medium transition max-sm:min-h-11 ${
              value === o.value
                ? 'border-primary bg-primary-fill text-on-primary'
                : 'border-line bg-surface text-ink hover:border-primary'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  description?: string;
}

export function Toggle({ label, checked, onChange, description }: ToggleProps) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-accent-fill' : 'bg-line'}`}
      >
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="block text-xs text-muted">{description}</span>}
      </span>
    </label>
  );
}

/**
 * Labels along a chart's time axis, as HTML so they keep their size however narrow the chart is drawn. `at` runs from
 * 0 to 1. `stagger` puts every other label on a second line, for labels that would otherwise run into each other.
 */
export function AxisLabels({ labels, stagger = false }: { labels: { at: number; text: string }[]; stagger?: boolean }) {
  return (
    <div className={`relative mt-1 text-meta text-muted ${stagger ? 'h-10' : 'h-5'}`}>
      {labels.map((l, i) => (
        <span key={l.text} className={`absolute whitespace-nowrap ${stagger && i % 2 ? 'top-5' : 'top-0'}`} style={{ left: `${l.at * 100}%`, transform: `translateX(-${l.at * 100}%)` }}>
          {l.text}
        </span>
      ))}
    </div>
  );
}

/** Plain-language reading of what the simulation is showing. */
export function Outcome({ children }: { children: ReactNode }) {
  return (
    <p className="mt-3 rounded-xl border border-accent/30 bg-accent-soft p-3 text-sm text-ink" role="status">
      <b>What is happening: </b>
      {children}
    </p>
  );
}

export function ActionButton({ children, onClick, disabled, variant = 'primary' }: { children: ReactNode; onClick: () => void; disabled?: boolean; variant?: 'primary' | 'secondary' | 'danger' }) {
  const styles = {
    primary: 'bg-primary-fill text-on-primary hover:bg-primary-fill-hover',
    secondary: 'border border-line bg-surface text-ink hover:border-primary',
    danger: 'border border-danger/40 bg-danger/10 text-danger-text hover:bg-danger/20',
  }[variant];
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition max-sm:min-h-11 disabled:cursor-not-allowed disabled:opacity-40 ${styles}`}
    >
      {children}
    </button>
  );
}

/** Horizontal bar with a label, used by many sims for queues and loads. */
export function Bar({ label, value, max, tone = 'primary', suffix }: { label: string; value: number; max: number; tone?: 'primary' | 'accent' | 'danger' | 'warn'; suffix?: string }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(max, 1e-9)) * 100));
  const color = { primary: 'bg-primary', accent: 'bg-accent', danger: 'bg-danger', warn: 'bg-warn' }[tone];
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-20 shrink-0 truncate font-medium text-muted">{label}</span>
      <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface-2">
        <div className={`h-full rounded-full ${color} transition-all duration-200`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-14 shrink-0 text-right font-mono tabular-nums text-ink">
        {Number.isInteger(value) ? value : value.toFixed(1)}
        {suffix}
      </span>
    </div>
  );
}

export function LogList({ items, empty = 'Nothing yet.' }: { items: { id: number | string; text: ReactNode; tone?: Tone }[]; empty?: string }) {
  return (
    <ol className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-line bg-surface-2 p-2 font-mono text-xs">
      {items.length === 0 && <li className="text-muted">{empty}</li>}
      {items.map((i) => (
        <li key={i.id} className={toneClass[i.tone ?? 'neutral']}>
          {i.text}
        </li>
      ))}
    </ol>
  );
}
