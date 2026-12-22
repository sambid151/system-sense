import { lazy, Suspense, useRef, useState, type ReactNode } from 'react';
import { Maximize2 } from 'lucide-react';
import { ScrollableDiagram } from '../ScrollableDiagram';

/** Shared frame and figures for the lesson illustrations. Canvas is 800 wide. */

export type Label = (everyday: string, system: string) => string;

// The full-screen viewer is loaded on demand: most readers never open it.
const loadViewer = () => import('../DiagramViewer');
const DiagramViewer = lazy(() => loadViewer().then((m) => ({ default: m.DiagramViewer })));
const preload = () => void loadViewer();

function LabelToggle({ technical, onChange }: { technical: boolean; onChange: (technical: boolean) => void }) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label="Labels">
      {[false, true].map((v) => (
        <button key={String(v)} type="button" aria-pressed={technical === v} onClick={() => onChange(v)} className={`min-h-8 rounded-control border px-3 py-1 text-xs font-semibold max-sm:min-h-11 ${technical === v ? 'border-primary bg-primary-fill text-on-primary' : 'border-line bg-surface text-ink hover:border-primary'}`}>
          {v ? 'System labels' : 'Everyday labels'}
        </button>
      ))}
    </div>
  );
}

interface FrameProps {
  label: string;
  caption: string;
  height?: number;
  /** Accessible name of the drawing, when it says more than the short label. */
  description?: string;
  children: (t: Label) => ReactNode;
}

export function IllustrationFrame({ label, caption, height = 460, description, children }: FrameProps) {
  const [technical, setTechnical] = useState(false);
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const t: Label = (everyday, system) => (technical ? system : everyday);
  // In the page the drawing is never narrower than 820 px, which keeps its smallest text at 12 px or more.
  const drawing = (width?: number) => (
    <svg viewBox={`0 0 800 ${height}`} className="block" style={width ? { width, minWidth: width } : { width: '100%', minWidth: 820 }} role="img" aria-label={description ?? label}>
      <rect width="800" height={height} fill="var(--surface)" />
      {Array.from({ length: Math.ceil(height / 100) }, (_, i) => (
        <path key={i} d={`M0 ${i * 100 + 50} H800`} stroke="var(--border)" />
      ))}
      {children(t)}
    </svg>
  );
  return (
    <figure className="overflow-hidden rounded-panel border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2 p-2">
        <LabelToggle technical={technical} onChange={setTechnical} />
        <button ref={opener} type="button" onClick={() => setOpen(true)} onPointerEnter={preload} onFocus={preload} onTouchStart={preload} aria-label={`Expand picture: ${label}`} className="inline-flex min-h-8 items-center gap-1.5 rounded-control border border-line bg-surface px-3 text-xs font-semibold text-ink hover:border-primary hover:text-primary max-sm:min-h-11">
          <Maximize2 className="size-3.5" aria-hidden /> Expand
        </button>
      </div>
      {open && (
        <Suspense fallback={null}>
          <DiagramViewer title={label} caption={caption} aside={<LabelToggle technical={technical} onChange={setTechnical} />} returnFocusTo={opener.current} onClose={() => setOpen(false)}>
            {drawing}
          </DiagramViewer>
        </Suspense>
      )}
      <ScrollableDiagram label={label} hint="Scrolls sideways. Expand to zoom.">
        {drawing()}
      </ScrollableDiagram>
      <figcaption className="border-t border-line bg-surface-2 px-4 py-2.5 text-sm text-muted">
        {caption}
      </figcaption>
    </figure>
  );
}

export function Person({ x, y, color, scale = 1 }: { x: number; y: number; color: string; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="26" rx="12" ry="4" fill="var(--text)" opacity="0.1" />
      <path d="M-10 26 V6 Q-10 -4 0 -4 Q10 -4 10 6 V26 Z" fill={color} />
      <circle cx="0" cy="-13" r="8" fill="#f2c9a0" />
      <path d="M-8 -15 Q-6 -24 2 -21 Q9 -20 8 -13 Q2 -18 -8 -15 Z" fill="#4a3426" />
    </g>
  );
}

export function Badge({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="15" fill="var(--primary-fill)" stroke="var(--surface)" strokeWidth="3" />
      <text x={x} y={y + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff">{n}</text>
    </g>
  );
}

/** The tone colours are for lines and fills. Words in them need the darker shade, or amber and green fall below 4.5:1 on white. */
const TEXT_SHADE: Record<string, string> = { 'var(--warn)': 'var(--warn-text)', 'var(--danger)': 'var(--danger-text)', 'var(--accent)': 'var(--accent-strong)' };

export function Caption({ x, y, children, color = 'var(--text)', size = 15 }: { x: number; y: number; children: ReactNode; color?: string; size?: number }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="700" fill={TEXT_SHADE[color] ?? color}>{children}</text>
  );
}

export function Arrow({ d, color = 'var(--primary)', dashed }: { d: string; color?: string; dashed?: boolean }) {
  const id = `ar-${color.replace(/\W/g, '')}`;
  return (
    <>
      <defs>
        <marker id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0 L10 5 L0 10 z" fill={color} />
        </marker>
      </defs>
      <path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '7 6' : undefined} markerEnd={`url(#${id})`} />
    </>
  );
}
