import { EmptyState, Skeleton } from '../ui';

export function LessonSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading lesson">
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-80 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

export function LoadFailed() {
  return (
    <EmptyState
      title="This content did not load"
      action={
        <button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-primary-fill px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-fill-hover">
          Reload the page
        </button>
      }
    >
      Check your connection and try again. Your progress is safe.
    </EmptyState>
  );
}
