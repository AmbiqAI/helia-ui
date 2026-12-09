// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import { expect, test } from '@playwright/test';
import type { SidebarItemConfig } from '@ambiqai/helia-ui-svelte/shell';

import { shellConfig } from '../src/site/shell-config.ts';
import { base } from '../src/site/site.ts';

/*
 * Every page the sidebar names. The sidebar is the contract a reader
 * navigates by, so it is read here rather than transcribed: an entry that
 * gained no page fails as a test instead of silently 404ing after a deploy.
 */
function routes(): string[] {
  const hrefs: string[] = [];
  const walk = (items: SidebarItemConfig[]): void => {
    for (const item of items) {
      if ('items' in item) walk(item.items);
      else if (item.href.startsWith(`${base}/`)) hrefs.push(item.href);
    }
  };
  walk(shellConfig.sidebar);
  return [...new Set(hrefs)].sort();
}

const ROUTES = routes();

test('the sidebar names at least one route', () => {
  expect(ROUTES.length).toBeGreaterThan(0);
});

for (const route of ROUTES) {
  test(`sidebar route ${route} is served`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status(), `${route} did not return 200`).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
  });
}

test('an unknown path gets the not-found page', async ({ page }) => {
  const response = await page.goto(`${base}/no-such-page/`);
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('404');
});
