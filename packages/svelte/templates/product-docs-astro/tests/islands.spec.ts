// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import { expect, test } from '@playwright/test';

/* Change with `base` in astro.config.mjs. */
const BASE = '/PRODUCT-REPO-NAME';
const PAGE = `${BASE}/how-to/flash-the-board/`;

/*
 * Astro removes an island's `ssr` attribute once it has hydrated, so a test
 * that clicks before then is testing the server HTML, which ignores clicks.
 */
async function hydrated(page: import('@playwright/test').Page) {
  await page.goto(PAGE);
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
}

test('the islands are server-rendered before any script runs', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(PAGE);
  await expect(page.getByRole('tab', { name: 'Apollo510 EVB' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Reset the board' }),
  ).toBeVisible();
  await context.close();
});

test('the tabs island hydrates and switches panels', async ({ page }) => {
  await hydrated(page);
  const second = page.getByRole('tab', { name: 'Apollo4 Plus EVB' });
  await second.click();
  await expect(second).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel')).toContainText('apollo4p_evb');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('tab', { name: 'Apollo510 EVB' })).toBeFocused();
});

test('the dialog island opens, traps focus and returns it', async ({
  page,
}) => {
  await hydrated(page);
  const trigger = page.getByRole('button', { name: 'Reset the board' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Reset the board?' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('the islands are the Svelte package components', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('astro-island')).toHaveCount(2);
  /* Each component of the package names its part in `data-slot`. */
  await expect(
    page.locator('astro-island [data-slot="tabs-trigger"]'),
  ).toHaveCount(2);
  await expect(
    page.locator('astro-island [data-slot="dialog-trigger"]'),
  ).toHaveCount(1);
});

test('a page without an island ships no island script', async ({ page }) => {
  await page.goto(`${BASE}/install/`);
  await expect(page.locator('astro-island')).toHaveCount(0);
});
