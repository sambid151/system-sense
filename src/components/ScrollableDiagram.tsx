import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Diagrams are drawn on a wide canvas and scroll sideways when their box is narrower than the canvas, because
 * shrinking them to fit would make the text unreadable. This wrapper makes that scrolling discoverable and operable:
 * - a soft fade on each edge that has more content beyond it,
 * - keyboard focus plus a name and role, but only while the region really scrolls (so wide screens get no extra tab stop),
 * - a line under the picture saying it scrolls, shown only while it does (`hint` is the wording).
 */
export function ScrollableDiagram({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);
  const [edge, setEdge] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setScrollable(el.scrollWidth > el.clientWidth + 1);
    setEdge({ start: el.scrollLeft <= 1, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 });
  }, []);

  useEffect(() => {
    measure();
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  const fade = scrollable
    ? `linear-gradient(to right, ${edge.start ? '#000' : 'transparent'} 0, #000 28px, #000 calc(100% - 28px), ${edge.end ? '#000' : 'transparent'} 100%)`
    : undefined;

  return (
    <>
      <div
        ref={ref}
        onScroll={measure}
        {...(scrollable ? { tabIndex: 0, role: 'region', 'aria-label': `${label}, scrolls sideways` } : {})}
        className="overflow-x-auto"
        // The global :focus-visible ring is kept, but drawn inside so the figure's rounded edge does not clip it.
        style={{ outlineOffset: -2, ...(fade ? { maskImage: fade, WebkitMaskImage: fade } : {}) }}
      >
        {children}
      </div>
      {hint && scrollable && <p className="border-t border-line bg-surface px-4 py-1.5 text-sm font-medium text-primary">{hint}</p>}
    </>
  );
}
