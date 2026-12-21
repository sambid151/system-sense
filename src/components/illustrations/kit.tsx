import { useState, type ReactNode } from 'react';
import { ScrollableDiagram } from '../ScrollableDiagram';

/** Shared frame and figures for the lesson illustrations. Canvas is 800 wide. */

export type Label = (everyday: string, system: string) => string;

export function IllustrationFrame({ label, caption, height = 460, children }: { label: string; caption: string; height?: number; children: (t: Label) => ReactNode }) {
  const [technical, setTechnical] = useState(false);
  const t: Label = (everyday, system) => (technical ? system : everyday);
  return (
    <figure className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex justify-end border-b border-line bg-surface-2 p-2">
        <div className="flex gap-1" role="group" aria-label="Labels">
          {[false, true].map((v) => (
            <button key={String(v)} type="button" aria-pressed={technical === v} onClick={() => setTechnical(v)} className={`rounded-lg border px-3 py-1 text-xs font-semibold ${technical === v ? 'border-primary bg-primary-fill text-on-primary' : 'border-line bg-surface text-ink'}`}>
              {v ? 'System labels' : 'Everyday labels'}
            </button>
          ))}
        </div>
      </div>
      <ScrollableDiagram label={label} hint="Scrolls sideways to see all of the picture.">
        <svg viewBox={`0 0 800 ${height}`} className="block w-full min-w-[820px]" role="img" aria-label={label}>
          <rect width="800" height={height} fill="var(--surface)" />
          {Array.from({ length: Math.ceil(height / 100) }, (_, i) => (
            <path key={i} d={`M0 ${i * 100 + 50} H800`} stroke="var(--border)" />
          ))}
          {children(t)}
        </svg>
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
      <circle cx={x} cy={y} r="15" fill="var(--primary)" stroke="var(--surface)" strokeWidth="3" />
      <text x={x} y={y + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff">{n}</text>
    </g>
  );
}

export function Caption({ x, y, children, color = 'var(--text)', size = 15 }: { x: number; y: number; children: ReactNode; color?: string; size?: number }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="700" fill={color}>{children}</text>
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
