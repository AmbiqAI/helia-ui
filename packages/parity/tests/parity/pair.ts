// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * One page of each gallery side by side: the Astro page and the same page in
 * the Svelte gallery, each loaded until it can take input, in the same
 * viewport and theme.
 */
import type { Browser, Page } from '@playwright/test';
import { ASTRO, SVELTE, type Site } from '../site';

export const ORIGIN = {
  astro: 'http://127.0.0.1:4327',
  svelte: 'http://127.0.0.1:4328',
} as const;

export const VIEWPORTS = {
  desktop: { width: 1280, height: 800 },
  mobile: { width: 390, height: 844 },
} as const;

export type Theme = 'light' | 'dark';
export type Viewport = keyof typeof VIEWPORTS;

/* The pages both galleries carry, by their Astro path. */
export const PAGES = [
  '/',
  '/foundations/',
  '/primitives/',
  '/cards/',
  '/code/',
  '/media/',
  '/layout/',
  '/timeline/',
  '/landing/',
  '/gallery/',
  '/react/inputs/',
  '/react/overlays/',
  '/react/navigation/',
  '/react/feedback/',
  '/react/data-display/',
] as const;

async function open(
  browser: Browser,
  site: Site,
  path: string,
  theme: Theme,
  viewport: Viewport,
): Promise<Page> {
  const context = await browser.newContext({
    viewport: VIEWPORTS[viewport],
    colorScheme: theme,
    reducedMotion: 'reduce',
  });
  /* Both shells read the stored preference before first paint. */
  await context.addInitScript((value) => {
    localStorage.setItem('starlight-theme', value);
  }, theme);
  const page = await context.newPage();
  const response = await page.goto(ORIGIN[site.name] + site.path(path));
  if (!response?.ok())
    throw new Error(`${site.name} ${path}: ${response?.status()}`);
  if (site.name === 'svelte')
    await page.waitForSelector('html[data-hydrated]', { state: 'attached' });
  else
    await page.waitForFunction(
      () =>
        !document.querySelector(
          'astro-island[ssr][client="load"], astro-island[ssr][client="idle"]',
        ),
    );
  await page.evaluate((value) => {
    document.documentElement.dataset.theme = value;
  }, theme);
  return page;
}

export async function pair(
  browser: Browser,
  path: string,
  theme: Theme = 'light',
  viewport: Viewport = 'desktop',
): Promise<{ astro: Page; svelte: Page; close(): Promise<void> }> {
  const [astro, svelte] = await Promise.all([
    open(browser, ASTRO, path, theme, viewport),
    open(browser, SVELTE, path, theme, viewport),
  ]);
  return {
    astro,
    svelte,
    close: async () => {
      await astro.context().close();
      await svelte.context().close();
    },
  };
}

export { ASTRO, SVELTE };
