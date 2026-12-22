/** Coverage 6: expanding, zooming, panning and returning focus. */
import { openLesson } from './support/actions';
import { bySlug } from './support/data';
import { axeViolations, expect, test } from './support/fixtures';

const lb = bySlug('load-balancing');

test('an analogy picture expands, switches labels, zooms and gives focus back', { tag: '@smoke' }, async ({ page }) => {
  await openLesson(page, lb);
  const opener = page.getByRole('button', { name: 'Expand picture: Supermarket checkout lanes' });
  await opener.focus();
  await opener.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
  await dialog.getByRole('button', { name: 'System labels' }).click();
  await expect(dialog.getByRole('img')).toContainText('Load balancer');
  const zoom = dialog.getByRole('status').first();
  const before = await zoom.textContent();
  await dialog.getByRole('button', { name: 'Zoom in' }).click();
  await expect(zoom).not.toHaveText(before!);
  await page.keyboard.press('-');
  await expect(zoom).toHaveText(before!);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('a zoomed diagram can be dragged, and has a text version', async ({ page }) => {
  await openLesson(page, lb);
  await page.getByRole('button', { name: /^Expand Load balancing architecture/ }).click();
  const dialog = page.getByRole('dialog');
  for (let i = 0; i < 4; i++) {
    const zoomIn = dialog.getByRole('button', { name: 'Zoom in' });
    if (await zoomIn.isEnabled()) await zoomIn.click();
  }
  const scroller = dialog.getByRole('region');
  const box = (await scroller.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 40, box.y + 40, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => scroller.evaluate((el) => el.scrollLeft + el.scrollTop)).toBeGreaterThan(0);
  await dialog.getByText('Text version of this diagram').click();
  await expect(dialog.getByText('How it connects')).toBeVisible();
  expect(await axeViolations(page, 'dialog')).toEqual([]);
});

test('every lesson section picture has an expand control', { tag: '@chromium-only' }, async ({ page }) => {
  await openLesson(page, lb);
  await expect(page.locator('#everyday').getByRole('button', { name: /^Expand picture/ })).toBeVisible();
  await expect(page.locator('#architecture').getByRole('button', { name: /^Expand/ }).first()).toBeVisible();
});
