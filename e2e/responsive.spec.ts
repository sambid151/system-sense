/** Coverage 13: nothing overflows sideways. Layout is measured in one engine, at the widths the design targets. */
import { bySlug, lesson, PARTIAL } from './support/data';
import { expect, horizontalOverflow, open, test } from './support/fixtures';

const ROUTES = ['/', '/curriculum', '/learn/scaling', lesson(bySlug('load-balancing')), '/playground', '/playground/load-balancing', '/playground/raft', '/build', '/progress', '/glossary', '/about'];

for (const width of [320, 390, 768, 1024, 1440]) {
  test.describe(`${width} px`, { tag: '@chromium-only' }, () => {
    test.use({ viewport: { width, height: 900 } });
    for (const who of ['first visit', 'returning'] as const) {
      test(`no sideways overflow, ${who}`, async ({ page, seed }) => {
        if (who === 'returning') await seed(PARTIAL);
        const wide: string[] = [];
        for (const route of ROUTES) {
          await open(page, route);
          const over = await horizontalOverflow(page);
          if (over > 0) wide.push(`${route} +${over}`);
        }
        expect(wide).toEqual([]);
      });
    }
  });
}
