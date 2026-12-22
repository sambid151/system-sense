import { useEffect, useState } from 'react';
import type { ModuleContent } from './assemble';

/** One chunk per module, fetched the first time one of its lessons or labs is opened. */
const LOADERS: Record<string, () => Promise<{ default: ModuleContent }>> = {
  scaling: () => import('./scaling'),
  databases: () => import('./databases'),
  queues: () => import('./queues'),
  resilience: () => import('./resilience'),
  coordination: () => import('./coordination'),
  observability: () => import('./observability'),
  storage: () => import('./storage'),
  transactions: () => import('./transactions'),
  edge: () => import('./edge'),
  walkthroughs: () => import('./walkthroughs'),
};

const loaded = new Map<string, ModuleContent>();
const pending = new Map<string, Promise<ModuleContent>>();

/**
 * Starts fetching one module's content, or joins a fetch already under way. Opening a lesson and hovering a link to
 * it share the same request. A failed fetch is forgotten so the next attempt can try again.
 */
export function loadModuleContent(moduleSlug: string): Promise<ModuleContent> {
  const have = loaded.get(moduleSlug);
  if (have) return Promise.resolve(have);
  const running = pending.get(moduleSlug);
  if (running) return running;
  const loader = LOADERS[moduleSlug];
  if (!loader) return Promise.reject(new Error(`Unknown module "${moduleSlug}"`));
  const request = loader()
    .then((m) => {
      loaded.set(moduleSlug, m.default);
      pending.delete(moduleSlug);
      return m.default;
    })
    .catch((error: unknown) => {
      pending.delete(moduleSlug);
      throw error;
    });
  pending.set(moduleSlug, request);
  return request;
}

export function useModuleContent(moduleSlug: string | undefined) {
  const [, setVersion] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);
  const content = moduleSlug ? loaded.get(moduleSlug) : undefined;
  // Whether this render already had the content. A download started elsewhere (a link pointed at, or the route
  // preload) can finish after this render but before the effect below runs; the effect must then still ask for
  // another render, or the page would wait on content that is already there.
  const hadContent = content !== undefined;

  useEffect(() => {
    if (!moduleSlug || !LOADERS[moduleSlug] || hadContent) return;
    let active = true;
    setFailed(null);
    loadModuleContent(moduleSlug)
      .then(() => {
        if (active) setVersion((v) => v + 1);
      })
      .catch(() => {
        if (active) setFailed(moduleSlug);
      });
    return () => {
      active = false;
    };
    // hadContent is the render's snapshot of a module-level cache, and only matters when the module changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleSlug]);

  return { content, failed: failed !== null && failed === moduleSlug };
}
