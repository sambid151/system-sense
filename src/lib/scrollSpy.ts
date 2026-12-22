import { useEffect, useState } from 'react';

/**
 * Index of the section the reader is in: the last one whose top has passed `offset`, or -1 while the reader
 * is still above the first. At the very bottom of the page the last section wins, because a short final
 * section can never scroll up to the offset.
 */
export function pickActive(tops: number[], offset: number, atBottom: boolean): number {
  if (tops.length === 0) return -1;
  if (atBottom) return tops.length - 1;
  let active = -1;
  for (let i = 0; i < tops.length; i++) if (tops[i] <= offset) active = i;
  return active;
}

/** Sticky chrome that sections must clear when scrolled to: the site header, plus the section bar below the lg breakpoint. */
const HEADER_CLEARANCE_DESKTOP = 104;
const HEADER_CLEARANCE_MOBILE = 136;

const clearance = () => (window.matchMedia('(min-width: 1024px)').matches ? HEADER_CLEARANCE_DESKTOP : HEADER_CLEARANCE_MOBILE);

/** Id of the section currently being read, updated as the page scrolls. `null` above the first section. */
/** `scope` identifies the page (a lesson slug), so the answer is re-measured when the page changes even if its section ids do not. */
export function useActiveSection(ids: string[], scope = ''): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join('|');
  const scopeKey = `${scope}#${key}`;

  useEffect(() => {
    const list = key ? key.split('|') : [];
    if (list.length === 0) {
      setActive(null);
      return;
    }
    let frame = 0;
    const measure = () => {
      frame = 0;
      const found = list.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const i = pickActive(found.map((el) => el.getBoundingClientRect().top), clearance(), atBottom);
      setActive(i < 0 ? null : found[i].id);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [scopeKey]);

  return active;
}

/**
 * Smooth scrolling is a courtesy for short hops. Over a long lesson it drags for seconds past content the reader
 * did not ask for, so far jumps are instant. Readers who prefer reduced motion always get an instant jump.
 */
export function scrollBehaviorFor(distance: number, viewportHeight: number, reducedMotion: boolean): ScrollBehavior {
  return reducedMotion || Math.abs(distance) > viewportHeight * 3 ? 'auto' : 'smooth';
}

/**
 * Jump to a section, and move focus there for keyboard and screen-reader users.
 * `instant` skips smooth scrolling: used when restoring a reading position, which should just be there.
 */
export function scrollToSection(id: string, opts: { instant?: boolean } = {}): void {
  const el = document.getElementById(id);
  if (!el) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: opts.instant ? 'auto' : scrollBehaviorFor(el.getBoundingClientRect().top, window.innerHeight, reduced), block: 'start' });
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}
