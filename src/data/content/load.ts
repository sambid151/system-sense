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

export function useModuleContent(moduleSlug: string | undefined) {
  const [, setVersion] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);
  const content = moduleSlug ? loaded.get(moduleSlug) : undefined;

  useEffect(() => {
    const loader = moduleSlug ? LOADERS[moduleSlug] : undefined;
    if (!moduleSlug || !loader || loaded.has(moduleSlug)) return;
    let active = true;
    setFailed(null);
    loader()
      .then((m) => {
        loaded.set(moduleSlug, m.default);
        if (active) setVersion((v) => v + 1);
      })
      .catch(() => {
        if (active) setFailed(moduleSlug);
      });
    return () => {
      active = false;
    };
  }, [moduleSlug]);

  return { content, failed: failed !== null && failed === moduleSlug };
}
