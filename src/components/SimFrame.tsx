import { Component, Suspense, useCallback, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { SIM_BY_ID } from '../sims/registry';
import { useProgress } from '../store/progress';
import { Skeleton } from './ui';

class SimErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error)
      return (
        <div className="flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger/5 p-5 text-sm">
          <AlertTriangle className="size-5 shrink-0 text-danger-text" aria-hidden />
          <div>
            <p className="font-semibold text-ink">This simulation hit an error.</p>
            <p className="mt-1 text-muted">{this.state.error.message}</p>
            <button type="button" onClick={() => this.setState({ error: null })} className="mt-3 rounded-lg border border-line px-3 py-1.5 font-medium text-ink hover:border-primary">
              Try again
            </button>
          </div>
        </div>
      );
    return this.props.children;
  }
}

export function SimSkeleton() {
  return (
    // As tall as the shortest labs, so what follows does not jump when the lab arrives.
    <div className="min-h-[38rem] space-y-3 rounded-2xl border border-line p-4" aria-busy="true" aria-label="Loading simulation">
      <Skeleton className="h-10 w-full" />
      <div className="grid gap-3 lg:grid-cols-[280px_1fr]">
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    </div>
  );
}

export function SimFrame({ simId }: { simId: string }) {
  const entry = SIM_BY_ID[simId];
  const markSolved = useProgress((s) => s.markSolved);
  const onSolve = useCallback(() => markSolved(simId), [markSolved, simId]);
  if (!entry) return <p className="text-sm text-danger-text">Unknown simulation: {simId}</p>;
  const Sim = entry.component;
  return (
    <SimErrorBoundary>
      <Suspense fallback={<SimSkeleton />}>
        <Sim onSolve={onSolve} />
      </Suspense>
    </SimErrorBoundary>
  );
}
