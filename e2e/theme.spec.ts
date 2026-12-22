/** Coverage 4: light, dark and following the system. */
import { expect, open, test } from './support/fixtures';

for (const scheme of ['light', 'dark'] as const) {
  test(`starts in the ${scheme} system theme when nothing is saved`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page, '/');
    if (scheme === 'dark') await expect(page.locator('html')).toHaveClass(/dark/);
    else await expect(page.locator('html')).not.toHaveClass(/dark/);
  });
}

test('follows the system while open, then keeps the learner’s choice', { tag: '@smoke' }, async ({ page }) => {
  const html = page.locator('html');
  await page.emulateMedia({ colorScheme: 'light' });
  await open(page, '/');
  await expect(html).not.toHaveClass(/dark/);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(html).toHaveClass(/dark/);
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(html).not.toHaveClass(/dark/);
  await page.reload();
  await expect(html).not.toHaveClass(/dark/);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(html).not.toHaveClass(/dark/);
});
