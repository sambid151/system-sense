/** Coverage 12: axe scans of representative pages and open states. */
import { openLesson } from './support/actions';
import { bySlug, lesson, PARTIAL, record } from './support/data';
import { axeViolations, expect, open, test } from './support/fixtures';

const lb = bySlug('load-balancing');
const ROUTES = ['/', '/curriculum', '/learn/scaling', lesson(lb), '/playground', '/playground/load-balancing', '/build', '/progress', '/glossary', '/about', '/no-such-page'];

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} theme`, { tag: scheme === 'dark' ? ['@a11y', '@chromium-only'] : '@a11y' }, () => {
    test.use({ colorScheme: scheme });
    for (const route of ROUTES) {
      test(`no violations on ${route}`, async ({ page, seed }) => {
        await seed(PARTIAL);
        await open(page, route);
        expect(await axeViolations(page)).toEqual([]);
      });
    }
  });
}

test.describe('open states', { tag: '@a11y' }, () => {
  test('first visit, on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/');
    expect(await axeViolations(page)).toEqual([]);
  });

  test('search dialog', async ({ page }) => {
    await open(page, '/about');
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox').fill('cache');
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
  });

  test('diagram viewer', async ({ page }) => {
    await openLesson(page, lb);
    await page.getByRole('button', { name: /^Expand picture/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await axeViolations(page, 'dialog')).toEqual([]);
  });

  test('section list on a phone, and the storage warning', async ({ page, seed }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seed(record(PARTIAL, 3));
    await openLesson(page, lb);
    await page.getByRole('button', { name: /^Jump to section/ }).click();
    await expect(page.getByRole('alert')).toContainText('newer version');
    expect(await axeViolations(page)).toEqual([]);
  });
});

test.describe('the open menu on a short screen', () => {
  // 200% zoom on a 1280x800 laptop is 640x400; a phone held sideways is 844x390. The header stays pinned to the top,
  // so a menu taller than the screen would leave its last links out of reach.
  for (const [width, height] of [[640, 400], [844, 390], [667, 375]]) {
    test(`every link can be reached at ${width}x${height}`, { tag: '@a11y' }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, '/');
      await page.getByRole('button', { name: 'Menu' }).click();
      const nav = page.getByRole('navigation', { name: 'Mobile' });
      expect(await axeViolations(page)).toEqual([]);
      const last = nav.getByRole('link', { name: 'About' });
      // Reached by scrolling the menu itself, never by scrolling the page behind it.
      await last.scrollIntoViewIfNeeded();
      const box = await last.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.y + box!.height).toBeLessThanOrEqual(height);
      await last.click();
      await expect(page.getByRole('heading', { level: 1, name: 'How this site works' })).toBeVisible();
    });
  }
});

test.describe('colours that carry words', () => {
  // The tone colours (amber, red, green) are for lines and fills: as text on white they measure 2.2, 3.8 and 2.5 to 1.
  const RAW_TONES = ['rgb(245, 158, 11)', 'rgb(239, 68, 68)', 'rgb(16, 185, 129)'];

  for (const route of ['/learn/scaling/load-balancing', '/learn/databases/replication-lag', '/playground/load-balancing']) {
    test(`diagram words on ${route} use the text shades in light theme`, { tag: '@a11y' }, async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'light' });
      await open(page, route);
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
      const offenders = await page.evaluate(
        (raw) => [...document.querySelectorAll('svg text')].filter((t) => raw.includes(getComputedStyle(t).fill) && t.textContent?.trim()).map((t) => t.textContent!.trim().slice(0, 30)),
        RAW_TONES,
      );
      expect(offenders).toEqual([]);
    });
  }

  test('numbered badges keep white words on a fill that holds them in the dark theme', { tag: '@a11y' }, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await open(page, '/learn/scaling/load-balancing');
    const light = await page.evaluate(() => {
      const lum = (rgb: string) => {
        const [r, g, b] = (rgb.match(/\d+/g) ?? []).slice(0, 3).map((v) => { const c = Number(v) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return [...document.querySelectorAll('svg text')]
        .filter((t) => getComputedStyle(t).fill === 'rgb(255, 255, 255)' && /^\d$/.test(t.textContent?.trim() ?? ''))
        .map((t) => {
          const circle = t.previousElementSibling as SVGElement | null;
          return 1.05 / (lum(circle ? getComputedStyle(circle).fill : 'rgb(255,255,255)') + 0.05);
        });
    });
    expect(light.length).toBeGreaterThan(0);
    for (const ratio of light) expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  test('the headline gradient ends in a colour dark enough for large text in light theme', { tag: '@a11y' }, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await open(page, '/');
    const image = await page.locator('.text-gradient').first().evaluate((e) => getComputedStyle(e).backgroundImage);
    // The end colour must reach 3:1 on white (large text): #047857 does at 5.5:1, the old #10b981 only 2.5:1.
    expect(image).toContain('rgb(4, 120, 87)');
  });
});
