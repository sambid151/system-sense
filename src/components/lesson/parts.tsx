import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { RichText } from '../RichText';

export function Section({ id, icon: Icon, title, children }: { id?: string; icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-32 space-y-4 border-t border-line pt-6 sm:pt-8 lg:scroll-mt-24" aria-label={title}>
      <h2 className="flex items-start gap-2.5 text-heading text-ink sm:text-2xl">
        <Icon className="mt-0.5 size-5 shrink-0 text-primary sm:mt-1.5" aria-hidden /> {title}
      </h2>
      {children}
    </section>
  );
}

export function Bullets({ items, tone = 'primary' }: { items: string[]; tone?: 'primary' | 'accent' | 'danger' }) {
  const dot = { primary: 'bg-primary', accent: 'bg-accent', danger: 'bg-danger' }[tone];
  return (
    <ul className="space-y-2">
      {items.map((p) => (
        <li key={p} className="flex gap-2.5 text-[15px] leading-relaxed text-ink/90 sm:text-body">
          <span className={`mt-2.5 size-1.5 sm:mt-3 shrink-0 rounded-full ${dot}`} aria-hidden />
          <span className="max-w-[68ch]">
            <RichText text={p} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Panel({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-panel border border-line bg-surface p-4 sm:p-5 ${className}`}>
      {title && <h3 className="mb-3 font-semibold text-ink">{title}</h3>}
      {children}
    </div>
  );
}

/** A comparison table. On phones, where it could only scroll sideways, each row is shown as its own block instead. */
export function Table({ columns, rows }: { columns: string[]; rows: string[][] }) {
  return (
    <>
      <div className="overflow-x-auto rounded-panel border border-line max-sm:hidden">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-surface-2 text-meta text-muted">
            <tr>
              {columns.map((c) => (
                <th key={c} scope="col" className="px-4 py-3 font-semibold">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]} className="border-t border-line">
                <th scope="row" className="px-4 py-3 font-semibold text-ink">{row[0]}</th>
                {row.slice(1).map((cell, i) => (
                  <td key={`${columns[i + 1]}-${cell}`} className="px-4 py-3 text-ink/90">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 sm:hidden">
        {rows.map((row) => (
          <li key={row[0]} className="rounded-panel border border-line bg-surface p-4">
            <p className="font-semibold text-ink">{row[0]}</p>
            <dl className="mt-1.5 space-y-1 text-sm">
              {row.slice(1).map((cell, i) => (
                <div key={`${columns[i + 1]}-${cell}`}>
                  <dt className="inline font-semibold text-muted">{columns[i + 1]}: </dt>
                  <dd className="inline text-ink/90">{cell}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
