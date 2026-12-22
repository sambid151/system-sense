import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { defaultZoom, stepZoom, zoomLabel, zoomWidth, type Zoom } from '../lib/diagramZoom';

/**
 * A full-screen viewer for one diagram, built on the native <dialog> element so the browser does the hard parts:
 * focus stays inside while it is open, the page behind is inert, and Escape closes it. On top of that this adds
 * what the dialog does not: zoom, drag to pan with a mouse, a text version of the diagram, scroll lock, and
 * putting focus back on the control that opened it.
 *
 * `children` draws the diagram at a given width in CSS pixels (undefined = fill the viewer).
 */
export function DiagramViewer({
  title,
  caption,
  textVersion,
  aside,
  returnFocusTo,
  onClose,
  children,
}: {
  title: string;
  caption?: string;
  /** Shown under the diagram in a "Text version" disclosure. */
  textVersion?: ReactNode;
  /** Extra controls for this diagram, shown beside it above the caption. */
  aside?: ReactNode;
  /** The control that opened the viewer; it gets focus back when the viewer closes. */
  returnFocusTo?: HTMLElement | null;
  onClose: () => void;
  children: (width: number | undefined) => ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [viewerWidth, setViewerWidth] = useState(0);
  const [zoom, setZoom] = useState<Zoom | null>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const closeRequest = useRef(onClose);
  closeRequest.current = onClose;
  const returnTo = useRef(returnFocusTo);
  returnTo.current = returnFocusTo;

  // Open as a modal, stop the page behind from scrolling, and give focus back when this goes away.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    closeRef.current?.focus();
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    const finished = () => closeRequest.current();
    dialog.addEventListener('close', finished);
    return () => {
      dialog.removeEventListener('close', finished);
      root.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
      const target = returnTo.current;
      if (target?.isConnected) target.focus();
    };
  }, []);

  // The viewer's own width decides the starting zoom and which levels exist.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const measure = () => setViewerWidth(el.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const level: Zoom = zoom ?? defaultZoom(viewerWidth);
  const atMin = stepZoom(level, -1, viewerWidth) === level;
  const atMax = stepZoom(level, 1, viewerWidth) === level;
  const change = useCallback((direction: 1 | -1) => setZoom((z) => stepZoom(z ?? defaultZoom(viewerWidth), direction, viewerWidth)), [viewerWidth]);

  // The native dialog keeps focus off the page behind it but lets Tab walk out into the browser's own controls.
  // Wrap at both ends so focus stays inside until the viewer is closed.
  const wrapTab = (e: KeyboardEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const stops = [...dialog.querySelectorAll<HTMLElement>('button:not([disabled]), summary, [tabindex="0"], a[href]')].filter((el) => el.getClientRects().length > 0);
    if (stops.length === 0) return false;
    const current = document.activeElement as HTMLElement | null;
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (e.shiftKey && (current === first || !current || !dialog.contains(current) || current === dialog)) last.focus();
    else if (!e.shiftKey && (current === last || !current || !dialog.contains(current) || current === dialog)) first.focus();
    else return false;
    return true;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (wrapTab(e)) e.preventDefault();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '+' || e.key === '=') change(1);
    else if (e.key === '-' || e.key === '_') change(-1);
    else if (e.key === '0') setZoom(null);
    else return;
    e.preventDefault();
  };

  // Mouse drag pans; touch keeps its native scrolling, so only mouse pointers are handled here.
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el || e.pointerType !== 'mouse' || e.button !== 0) return;
    if (el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight) return;
    drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop };
    el.setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!drag.current || !el) return;
    el.scrollLeft = drag.current.left - (e.clientX - drag.current.x);
    el.scrollTop = drag.current.top - (e.clientY - drag.current.y);
  };
  const endDrag = () => {
    drag.current = null;
    setDragging(false);
  };

  const titleId = 'diagram-viewer-title';
  const button =
    'inline-flex size-11 items-center justify-center rounded-control border border-line bg-surface text-ink hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:text-ink';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
      // Clicking the dimmed area (the dialog element itself, outside the panel) closes it.
      onClick={(e) => e.target === e.currentTarget && dialogRef.current?.close()}
      className="m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-transparent p-0 text-ink backdrop:bg-black/70 sm:p-5"
    >
      <div className="flex h-full flex-col overflow-hidden bg-surface sm:rounded-panel sm:border sm:border-line">
        <div className="flex items-center gap-2 border-b border-line px-3 py-2 sm:px-4">
          <h2 id={titleId} className="min-w-0 flex-1 truncate text-base font-semibold text-ink">
            {title}
          </h2>
          <div role="group" aria-label="Zoom" className="flex items-center gap-1">
            <button type="button" className={button} onClick={() => change(-1)} disabled={atMin} aria-label="Zoom out">
              <Minus className="size-4" aria-hidden />
            </button>
            <span className="min-w-12 text-center text-sm font-medium text-ink tabular-nums" role="status" aria-live="polite">
              <span className="sr-only">Zoom </span>
              {zoomLabel(level)}
            </span>
            <button type="button" className={button} onClick={() => change(1)} disabled={atMax} aria-label="Zoom in">
              <Plus className="size-4" aria-hidden />
            </button>
          </div>
          <button ref={closeRef} type="button" onClick={() => dialogRef.current?.close()} className={`${button} w-auto gap-1.5 px-3 text-sm font-medium`}>
            <X className="size-4" aria-hidden /> Close
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div
            ref={scrollerRef}
            tabIndex={0}
            role="region"
            aria-label={`${title}. Use the arrow keys or drag to move around; plus and minus change the zoom.`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className={`min-h-[40%] flex-1 overflow-auto bg-surface-2 ${dragging ? 'cursor-grabbing select-none' : 'cursor-grab'}`}
            style={{ outlineOffset: -2 }}
          >
            <div className="mx-auto" style={{ width: zoomWidth(level) ?? '100%' }}>
              {children(zoomWidth(level))}
            </div>
          </div>
          {(caption || textVersion || aside) && (
            <div className="max-h-[40%] shrink-0 overflow-auto border-t border-line px-4 py-3 text-sm text-muted lg:max-h-none lg:w-80 lg:border-t-0 lg:border-l">
              {aside && <div className="mb-2">{aside}</div>}
              {caption && <p>{caption}</p>}
              {textVersion && (
                <details className="mt-2">
                  <summary className="inline-flex min-h-8 cursor-pointer items-center font-medium text-primary">Text version of this diagram</summary>
                  <div className="mt-2 text-ink">{textVersion}</div>
                </details>
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
