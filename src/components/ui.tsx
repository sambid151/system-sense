import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Level } from '../types';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-panel border border-line bg-surface shadow-card ${className}`}>{children}</div>;
}

export function Badge({ children, tone = 'primary' }: { children: ReactNode; tone?: 'primary' | 'accent' | 'muted' | 'warn' }) {
  const styles = {
    primary: 'bg-primary-soft text-primary',
    accent: 'bg-accent-soft text-accent-strong',
    muted: 'bg-surface-2 text-muted',
    warn: 'bg-warn/15 text-warn-text',
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-meta font-medium ${styles}`}>{children}</span>;
}

export function LevelBadge({ level }: { level: Level }) {
  return <Badge tone={level === 'Beginner' ? 'accent' : level === 'Intermediate' ? 'primary' : 'warn'}>{level}</Badge>;
}

export function ButtonLink({ to, children, variant = 'primary' }: { to: string; children: ReactNode; variant?: 'primary' | 'secondary' }) {
  const styles =
    variant === 'primary'
      ? 'bg-primary-fill text-on-primary shadow-sm hover:bg-primary-fill-hover'
      : 'border border-line bg-surface text-ink hover:border-primary hover:text-primary';
  return (
    <Link to={to} className={`inline-flex items-center gap-2 rounded-control px-4 py-2.5 text-sm font-semibold transition ${styles}`}>
      {children}
    </Link>
  );
}

export function ProgressRing({ value, size = 44, label }: { value: number; size?: number; label?: string }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? `${Math.round(pct * 100)}% complete`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={5} />
      {pct > 0 && <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={5}
        strokeLinecap="round"
        strokeDasharray={`${pct * c} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className="transition-all duration-500"
      />}
      <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle" className="fill-[var(--text)] text-xs font-semibold">
        {Math.round(pct * 100)}%
      </text>
    </svg>
  );
}

export function SectionHeading({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      {eyebrow && <p className="mb-1 text-xs font-semibold tracking-widest text-primary uppercase">{eyebrow}</p>}
      <h2 className="text-title text-ink">{title}</h2>
      {children && <p className="mt-2 max-w-2xl text-muted">{children}</p>}
    </div>
  );
}

export function EmptyState({ title, children, action, as: Title = 'p' }: { title: string; children?: ReactNode; action?: ReactNode; as?: 'p' | 'h1' }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-panel border border-dashed border-line bg-surface-2 px-6 py-12 text-center">
      <Title className="font-semibold text-ink">{title}</Title>
      {children && <p className="mt-1 max-w-md text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-control bg-surface-2 ${className}`} />;
}
