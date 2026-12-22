/** Route for a lesson. With `section`, the lesson opens scrolled to that section: used only by explicit "continue" links. */
export function lessonPath(c: { moduleSlug: string; slug: string }, section?: string | null): string {
  const base = `/learn/${c.moduleSlug}/${c.slug}`;
  return section ? `${base}?resume=${encodeURIComponent(section)}` : base;
}
