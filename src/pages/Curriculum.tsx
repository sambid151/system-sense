import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, Search } from 'lucide-react';
import { LessonMeter, meterSummary } from '../components/learning/LessonMeter';
import { LessonRow } from '../components/learning/LessonRow';
import { describeContinue } from '../components/progress/NextSteps';
import { EmptyState } from '../components/ui';
import { CONCEPTS, conceptsForModule } from '../data/catalog';
import { MODULES } from '../data/modules';
import { usePageTitle } from '../lib/pageTitle';
import { onRadioGroupKeyDown, radioTabIndex } from '../lib/radioGroup';
import {
  FILTER_LABEL,
  filterLessons,
  matchesFilter,
  moduleStatus,
  STATUS_FILTERS,
  STATUS_LABEL,
  statusOf,
  toStatusFilter,
  type StatusFilter,
} from '../store/curriculum';
import { continueLearning, type LearningState } from '../store/learning';
import { useLearning } from '../store/useLearning';

const TITLES: Record<string, string> = Object.fromEntries(MODULES.map((m) => [m.slug, m.title]));
const LAB_COUNT = CONCEPTS.filter((c) => c.simId).length;
const HOURS = Math.round(CONCEPTS.reduce((a, c) => a + c.minutes, 0) / 60);

/** Modules to open: every module with a result while filtering, otherwise the one the learner is in. */
function defaultOpen(state: LearningState, query: string, filter: StatusFilter): Set<string> {
  if (query.trim() || filter !== 'all') return new Set(filterLessons(state, CONCEPTS, TITLES, query, filter).map((c) => c.moduleSlug));
  return new Set([continueLearning(state, CONCEPTS).concept.moduleSlug]);
}

export function Curriculum() {
  usePageTitle('Curriculum');
  const state = useLearning();
  const location = useLocation();
  const [params] = useSearchParams();
  const fromAddress = () => ({ query: params.get('q') ?? '', filter: toStatusFilter(params.get('status')) });
  const [{ query, filter }, setView] = useState(fromAddress);
  const [open, setOpen] = useState(() => defaultOpen(state, query, filter));

  // Arriving again while this page is already showing (the header link, Back) re-reads the address.
  const [seenKey, setSeenKey] = useState(location.key);
  if (location.key !== seenKey) {
    const next = fromAddress();
    setSeenKey(location.key);
    setView(next);
    setOpen(defaultOpen(state, next.query, next.filter));
  }

  const apply = (nextQuery: string, nextFilter: StatusFilter) => {
    setView({ query: nextQuery, filter: nextFilter });
    setOpen(defaultOpen(state, nextQuery, nextFilter));
    // The address only records the view, so Back from a lesson returns to the same list. It is written directly
    // because a router navigation is applied late, which made the search box lose keystrokes and move the cursor.
    const next = new URLSearchParams();
    if (nextQuery) next.set('q', nextQuery);
    if (nextFilter !== 'all') next.set('status', nextFilter);
    const search = next.toString();
    window.history.replaceState(window.history.state, '', `#/curriculum${search ? `?${search}` : ''}`);
  };

  const target = continueLearning(state, CONCEPTS);
  const go = describeContinue(target);
  const started = target.kind !== 'start';
  const currentModule = target.kind === 'complete' ? null : target.concept.moduleSlug;
  const matches = filterLessons(state, CONCEPTS, TITLES, query, filter);
  const filtering = query.trim() !== '' || filter !== 'all';
  const shownModules = MODULES.filter((m) => matches.some((c) => c.moduleSlug === m.slug));
  const allStatuses = CONCEPTS.map((c) => statusOf(state, c));

  const toggle = (slug: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(slug)) next.add(slug);
      return next;
    });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <header>
        <h1 className="text-title text-ink sm:text-display">Every concept, in learning order</h1>
        <p className="mt-2 max-w-2xl text-muted">
          {MODULES.length} modules and {CONCEPTS.length} concepts, about {HOURS} hours in all. {LAB_COUNT} of them have a hands-on lab. Nothing is locked, so start anywhere.
        </p>
        {started && (
          <p className="mt-4">
            <Link to={go.to} className="inline-flex min-h-11 items-center gap-2 rounded-control bg-primary-fill px-4 text-sm font-semibold text-on-primary transition hover:bg-primary-fill-hover">
              {go.action}: {target.concept.title} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </p>
        )}
      </header>

      <div className="mt-8 space-y-3">
        <label className="relative block">
          <span className="sr-only">Search lessons</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => apply(e.target.value, filter)}
            placeholder="Search by topic or everyday picture"
            className="min-h-11 w-full rounded-control border border-line bg-surface pr-3 pl-10 text-ink placeholder:text-muted focus:border-primary"
          />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="radiogroup" aria-label="Filter lessons by progress" onKeyDown={onRadioGroupKeyDown} className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((f, i) => {
              const count = allStatuses.filter((s) => matchesFilter(s, f)).length;
              return (
                <button
                  key={f}
                  type="button"
                  role="radio"
                  aria-checked={filter === f}
                  tabIndex={radioTabIndex(i, STATUS_FILTERS.indexOf(filter))}
                  onClick={() => apply(query, f)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-control border px-3 text-sm font-medium transition sm:min-h-9 ${filter === f ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted hover:border-primary hover:text-primary'}`}
                >
                  {FILTER_LABEL[f]} <span className="text-meta">{count}</span>
                </button>
              );
            })}
          </div>
          <div className="flex gap-1">
            <button type="button" onClick={() => setOpen(new Set(shownModules.map((m) => m.slug)))} className="min-h-11 rounded-control px-3 text-sm font-medium text-primary hover:bg-primary-soft sm:min-h-9">Expand all</button>
            <button type="button" onClick={() => setOpen(new Set())} className="min-h-11 rounded-control px-3 text-sm font-medium text-primary hover:bg-primary-soft sm:min-h-9">Collapse all</button>
          </div>
        </div>
        <p role="status" className="text-meta text-muted">
          {filtering ? `Showing ${matches.length} of ${CONCEPTS.length} lessons.` : `${meterSummary(allStatuses).text}.`}
        </p>
      </div>

      {shownModules.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No lessons match"
            action={<button type="button" onClick={() => apply('', 'all')} className="min-h-11 rounded-control border border-line bg-surface px-4 text-sm font-semibold text-ink hover:border-primary">Show all lessons</button>}
          >
            Try a different word, or clear the progress filter.
          </EmptyState>
        </div>
      ) : (
        <>
          {filtering && (
            <p className="mt-2">
              <button type="button" onClick={() => apply('', 'all')} className="min-h-9 text-sm font-medium text-primary hover:underline">Clear search and filter</button>
            </p>
          )}
          <ol className="mt-6">
            {shownModules.map((m, i) => {
              const concepts = conceptsForModule(m.slug);
              const statuses = concepts.map((c) => statusOf(state, c));
              const status = moduleStatus(statuses);
              const here = started && currentModule === m.slug;
              const expanded = open.has(m.slug);
              const rows = concepts.filter((c) => matches.includes(c));
              const finished = status === 'completed' || status === 'mastered';
              const node = here
                ? 'border-primary bg-primary-fill text-on-primary ring-4 ring-primary-soft'
                : finished
                  ? 'border-accent-fill bg-accent-fill text-on-primary'
                  : status === 'in-progress'
                    ? 'border-primary bg-surface text-primary'
                    : 'border-line bg-surface text-muted';
              return (
                <li key={m.slug} className="relative flex gap-3 pb-6 sm:gap-5">
                  {i < shownModules.length - 1 && <span aria-hidden className={`absolute top-10 bottom-0 left-4 w-0.5 ${finished ? 'bg-accent-fill' : 'bg-line'}`} />}
                  <span aria-hidden className={`relative mt-1 flex size-8.5 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${node}`}>
                    {finished && !here ? <Check className="size-4" /> : m.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={`panel-${m.slug}`}
                        onClick={() => toggle(m.slug)}
                        className="group flex min-h-11 w-full items-start justify-between gap-3 text-left"
                      >
                        <span className="min-w-0">
                          <span className="block text-heading text-ink group-hover:text-primary">{m.title}</span>
                          <span className="flex flex-wrap gap-x-3 text-meta font-normal tracking-normal text-muted">
                            <span className="font-semibold">{STATUS_LABEL[status]}</span>
                            <span>{meterSummary(statuses).text}</span>
                            {here && <span className="font-semibold text-primary">You are here</span>}
                          </span>
                        </span>
                        <ChevronDown className={`mt-1 size-5 shrink-0 text-muted transition-transform ${expanded ? 'rotate-180' : ''}`} aria-hidden />
                      </button>
                    </h2>
                    <LessonMeter statuses={statuses} label={m.title} className="mt-1.5 max-w-md" />
                    <div id={`panel-${m.slug}`} hidden={!expanded} className={`mt-3 overflow-hidden rounded-panel border bg-surface ${here ? 'border-primary/60' : 'border-line'}`}>
                      <p className="flex flex-wrap items-center justify-between gap-x-4 border-b border-line bg-surface-2 px-3 py-2 text-sm text-muted sm:px-4">
                        <span>{m.blurb}</span>
                        <Link to={`/learn/${m.slug}`} className="inline-flex min-h-8 items-center gap-1 font-semibold text-primary hover:underline">
                          Module overview<span className="sr-only">: {m.title}</span>
                        </Link>
                      </p>
                      <ul className="divide-y divide-line">
                        {rows.map((c) => (
                          <LessonRow key={c.slug} concept={c} state={state} current={here && c.slug === target.concept.slug} />
                        ))}
                      </ul>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}
