// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

import { expect, RETURNING, seed, test } from './fixtures';

test('first run: pick a place, skip the rest, and Today gives a verdict', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Where are you?' })).toBeVisible();
  await page.getByRole('searchbox').fill('London');
  await page.getByRole('button', { name: /London/ }).click();
  await expect(page.getByRole('heading', { name: 'How do you feel the cold?' })).toBeVisible();
  await page.getByRole('button', { name: 'Skip setup' }).click();

  await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible();
  // Answer first: the verdict is the page's heading, then the outfit figure, then the reason.
  // Feels-like leads (the science engine's UTCI), the air temperature is secondary, and
  // "Why this?" opens with that same feels-like number.
  const verdict = page.getByRole('heading', { level: 1 });
  await expect(verdict).toHaveText(/\w/);
  // One comfort line: feels-like, then what makes it, then the air.
  await expect(page.locator('.answer .feels')).toHaveText(/^Feels -?\d+°/);
  await expect(page.locator('.answer .comfort-line')).toContainText(/Air -?\d+°/);
  await expect(page.locator('main')).toContainText(/coat|jacket|jumper/i);
  const figure = page.getByRole('button', { name: /^Outfit: .+Why this\?$/ });
  await expect(figure).toBeVisible();
  const feels = (await page.locator('.answer .feels').textContent())!.match(/-?\d+°/)![0];
  await figure.click();
  await expect(page.locator('.why-lead')).toContainText(`it will feel like ${feels}`);
});

test('the verdict, garments, comfort line and timeline start above the fold', async ({ page }) => {
  await seed(page, RETURNING);
  await page.goto('/');
  const fold = page.viewportSize()!.height;
  for (const sel of ['.answer .verdict', '.figure-btn', '.comfort-line', '.garments']) {
    const box = (await page.locator(sel).first().boundingBox())!;
    expect(box.y + box.height, sel).toBeLessThanOrEqual(fold);
  }
  // The Leave → Return curve begins on the first screen.
  expect((await page.locator('.curve-card').boundingBox())!.y).toBeLessThan(fold);
});

test('the Atmospheric design swaps in the activity pill and hourly ribbon', async ({ page }) => {
  await seed(page, RETURNING);
  await page.goto('/#/settings');
  await page.getByRole('radio', { name: 'Atmospheric' }).check({ force: true });
  await expect(page.locator('html')).toHaveAttribute('data-concept', 'atmospheric');
  await page.goto('/#/today');
  const fold = page.viewportSize()!.height;
  const pill = page.getByRole('group', { name: 'Activity' }).first();
  await expect(pill.getByRole('button', { name: 'Commute' })).toBeVisible();
  const ribbon = page.locator('.ribbon');
  const box = (await ribbon.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(fold);
  // Leave and Return carry the accent border and say so in words.
  await expect(ribbon.locator('.tile.edge')).toHaveCount(2);
  await expect(ribbon).toContainText('Leave');
  await expect(page.locator('.curve')).toHaveCount(0);
  await pill.getByRole('button', { name: 'Office' }).click();
  await expect(pill.getByRole('button', { name: 'Office' })).toHaveAttribute('aria-pressed', 'true');
  // The choice survives a reload, before first paint.
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-concept', 'atmospheric');
});

test('simple bands lead with feels-like too', async ({ page }) => {
  await seed(page, { ...RETURNING, settings: { placeId: 'p1', engine: 'bands' } });
  await page.goto('/');
  await expect(page.locator('.answer .feels')).toHaveText(/^Feels -?\d+°/);
  await expect(page.locator('.hourly .a')).toHaveCount(0);
});

test('the learned card resets temperature learning and keeps garment marks', async ({ page }) => {
  const mark = [{ category: 'jumper', thickness: 'medium', verdict: 'too-warm' }];
  const vote = (date: string, extra = {}) => ({ date, rating: -1, effective: 6, activity: 'walking', ...extra });
  await seed(page, {
    ...RETURNING,
    ratings: [vote('2026-11-20'), vote('2026-11-21', { corrections: mark }), vote('2026-11-22', { corrections: mark }), vote('2026-11-23'), vote('2026-11-24')],
  });
  await page.goto('/#/settings');
  const card = page.locator('.learned-card');
  await expect(card).toContainText('You feel the cold');
  await expect(card).toContainText('from 5 ratings');
  // The bands' °C row is not shown next to the card under the thermal model.
  await expect(page.getByText('Learned from your feedback')).toHaveCount(0);
  const garmentReset = page.locator('li.learned-row').getByRole('button', { name: /^Reset / });
  await expect(garmentReset).toBeVisible();

  await page.getByRole('button', { name: 'Reset temperature learning' }).click();
  await expect(card).toContainText('From your comfort settings');
  await expect(page.getByRole('button', { name: 'Reset temperature learning' })).toBeDisabled();
  await expect(garmentReset).toBeVisible();
});

test.describe('returning user', () => {
  test.beforeEach(async ({ page }) => {
    await seed(page, RETURNING);
  });

  test('Week opens a day', async ({ page }) => {
    await page.goto('/#/week');
    await expect(page.getByRole('heading', { name: 'What to wear, day by day' })).toBeVisible();
    // A 7-day garment forecast; the rest of the forecast is one tap away.
    await expect(page.locator('a.day-row')).toHaveCount(7);
    await page.getByRole('button', { name: /^Show all \d+ days$/ }).click();
    await expect(page.locator('a.day-row')).not.toHaveCount(7);
    await page.locator('a.day-row').nth(2).click();
    await expect(page).toHaveURL(/#\/week\/2026-11-28$/);
    await expect(page.getByRole('button', { name: 'All days' })).toBeVisible();
    await expect(page.getByText('Sat 28 Nov', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('region', { name: 'Sat 28 Nov' }).getByRole('heading', { level: 2 }).first()).toBeVisible();
  });

  test('Trip with one stop shows a packing list', async ({ page }) => {
    // Four tabs; Trip lives in the place switcher.
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Sections' }).getByRole('link')).toHaveCount(4);
    await page.getByRole('button', { name: /^Place: / }).click();
    await page.getByRole('link', { name: /Trip mode/ }).click();
    await expect(page).toHaveURL(/#\/trip$/);
    await page.getByRole('button', { name: 'Plan a trip' }).click();
    const sheet = page.getByRole('dialog');
    await sheet.getByRole('searchbox').fill('Lisbon');
    await sheet.getByRole('button', { name: /Lisbon/ }).click();
    await expect(sheet.getByRole('button', { name: 'Remove Lisbon' })).toBeVisible();
    await sheet.getByRole('button', { name: 'Save' }).click();

    await expect(page).toHaveURL(/#\/trip\/.+/);
    await expect(page.getByRole('heading', { name: 'Packing list' })).toBeVisible();
    await expect(page.getByRole('checkbox').first()).toBeVisible();
  });

  test('Wardrobe sets a category', async ({ page }) => {
    await page.goto('/#/wardrobe');
    const row = page.getByRole('button', { name: /^Fleeces/ });
    await expect(row).toContainText('Not set');
    await row.click();
    await page.getByRole('button', { name: 'More medium fleeces' }).click();
    await expect(row).not.toContainText('Not set');

    await page.reload();
    await expect(page.getByRole('button', { name: /^Fleeces/ })).not.toContainText('Not set');
  });

  test('Settings switches the theme', async ({ page }) => {
    await page.goto('/#/settings');
    const theme = page.getByRole('group', { name: 'Theme' });
    await theme.getByRole('radio', { name: 'Dark' }).check();
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark');
    await theme.getByRole('radio', { name: 'Light' }).check();
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'light');
  });
});

test('the EN | 한 toggle switches the whole app to Korean and back', async ({ page }) => {
  await seed(page, RETURNING);
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Sections' })).toContainText('Wardrobe');
  await page.getByRole('button', { name: '한국어' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
  await expect(page.getByRole('navigation', { name: '섹션' })).toContainText('옷장');
  await expect(page.locator('.answer .feels')).toHaveText(/^체감 -?\d+°/);
  // Remembered across a reload.
  await page.reload();
  await expect(page.getByRole('navigation', { name: '섹션' })).toContainText('설정');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('navigation', { name: 'Sections' })).toContainText('Settings');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
});
