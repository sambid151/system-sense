import { lazy, Suspense, useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import type { Scene } from '../types';
import { ScrollableDiagram } from './ScrollableDiagram';
import { SceneSvg } from './SceneSvg';

const loadViewer = () => import('./SceneViewer');
const SceneViewer = lazy(loadViewer);
const preload = () => void loadViewer();

/** `activeStep` fades everything that does not belong to that step of a walkthrough. */
/** `swipeHint` shows the "scrolls sideways" line when the picture is wider than its box; a caller that explains scrolling itself turns it off. */
export function SceneView({ scene, label, expandable = true, activeStep, swipeHint = true }: { scene: Scene; label?: string; expandable?: boolean; activeStep?: number; swipeHint?: boolean }) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const openFrom = (e: { currentTarget: HTMLElement }) => {
    opener.current = e.currentTarget;
    setOpen(true);
  };

  return (
    <figure className="relative overflow-hidden rounded-panel border border-line bg-surface">
      {expandable && (
        <button type="button" onClick={openFrom} onPointerEnter={preload} onFocus={preload} aria-label={`Expand ${label ?? 'diagram'}`} title="Expand and zoom" className="absolute top-2 right-2 z-10 rounded-control border border-line bg-surface/90 p-1.5 text-muted hover:border-primary hover:text-primary max-sm:hidden">
          <Maximize2 className="size-4" aria-hidden />
        </button>
      )}
      {open && (
        <Suspense fallback={null}>
          <SceneViewer scene={scene} label={label} activeStep={activeStep} returnFocusTo={opener.current} onClose={() => setOpen(false)} />
        </Suspense>
      )}
      <ScrollableDiagram label={label ?? 'Diagram'} hint={swipeHint ? (expandable ? 'Scrolls sideways. Expand to zoom.' : 'Scrolls sideways.') : undefined}>
        <SceneSvg scene={scene} label={label} activeStep={activeStep} />
      </ScrollableDiagram>
      <figcaption className="border-t border-line bg-surface-2 px-4 py-2.5 text-sm text-muted">
        {scene.caption}
        {expandable && (
          // On phones the expand control sits here, not over the corner of the diagram where it hid content.
          <button type="button" onClick={openFrom} onFocus={preload} onTouchStart={preload} className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-control border border-line bg-surface px-3 text-sm font-medium text-ink hover:border-primary sm:hidden">
            <Maximize2 className="size-4" aria-hidden /> Expand and zoom {label ?? 'diagram'}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
