// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { fileURLToPath } from 'node:url';
import { expect, RETURNING, seed, test } from './fixtures';

// Run with `SCREENSHOTS=1 npm run test:e2e` to refresh the images in the README.
const out = (name: string) => fileURLToPath(new URL(`../../docs/images/${name}.png`, import.meta.url));

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'light' });

test.describe('README screenshots @screenshots', () => {
  test.beforeEach(async ({ page }) => {
    await seed(page, RETURNING);
  });

  test('Today', async ({ page }) => {
    await page.goto('/#/today');
    await expect(page.locator('.answer .feels')).toHaveText(/^Feels -?\d+°/);
    await page.screenshot({ path: out('today'), animations: 'disabled' });
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`Today, Atmospheric, ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      // Runs after the seed above, so the concept lands on top of the returning user's settings.
      await page.addInitScript(() => localStorage.setItem('layered:v1:settings', JSON.stringify({ placeId: 'p1', concept: 'atmospheric' })));
      await page.goto('/#/today');
      await expect(page.locator('.ribbon')).toBeVisible();
      await page.screenshot({ path: out(scheme === 'light' ? 'today-atmospheric' : 'today-atmospheric-dark'), animations: 'disabled' });
    });
  }

  test('Today, Editorial, dark', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/#/today');
    await expect(page.locator('.curve')).toBeVisible();
    await page.screenshot({ path: out('today-dark'), animations: 'disabled' });
  });

  test('Week', async ({ page }) => {
    await page.goto('/#/week');
    await expect(page.getByRole('heading', { name: 'What to wear, day by day' })).toBeVisible();
    await page.screenshot({ path: out('week'), animations: 'disabled' });
  });

  test('Wardrobe', async ({ page }) => {
    await page.goto('/#/wardrobe');
    await expect(page.getByRole('region', { name: 'Wardrobe completeness' })).toBeVisible();
    await page.screenshot({ path: out('wardrobe'), animations: 'disabled' });
  });
});
