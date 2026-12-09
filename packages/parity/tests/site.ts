// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The two galleries as the specs see them. Every gallery spec is written once,
 * as a suite that takes a `Site`, and runs against each gallery: the Astro one
 * on port 4327 under /helia-ui, the Svelte one on 4328 under /helia-ui/svelte.
 *
 * A suite names pages by their Astro path; `path` maps it to the same page in
 * the target gallery, where three sections are named for their renderer.
 */
import {
  test as playwright,
  expect,
  type Locator,
  type Page,
} from '@playwright/test';

export type Target = 'astro' | 'svelte';

/* Astro path prefix -> Svelte path prefix, longest first. */
const ROUTES: readonly (readonly [string, string])[] = [
  ['/reference/astro-parts/', '/reference/svelte-parts/'],
  ['/starlight-plugin/', '/mdsvex-plugin/'],
  ['/react/', '/components/'],
];

/** The Svelte gallery's path for an Astro gallery path under the base. */
export function svelteRoute(path: string): string {
  for (const [astro, svelte] of ROUTES) {
    if (path === astro.slice(0, -1) || path.startsWith(astro))
      return svelte.slice(0, -1) + path.slice(astro.length - 1);
  }
  return path;
}

/**
 * `goto` resolves once the page can take input, not at the load event.
 *
 * A SvelteKit page hydrates from dynamic imports the load event does not
 * wait for, so a click that lands first is lost; the gallery's root layout
 * marks `<html data-hydrated>` when it mounts. An Astro page's own scripts
 * run before the load event, but a React island hydrates after it and drops
 * the `ssr` attribute when it has; the eager ones (`client:load`,
 * `client:idle`) are waited for, while one that hydrates on sight is the
 * spec's to wait for with `hydrated`.
 */
const astroTest = playwright.extend({
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, options) => {
      const response = await goto(url, options);
      if (
        response?.ok() &&
        (response.headers()['content-type'] ?? '').includes('text/html')
      )
        await page.waitForFunction(
          () =>
            !document.querySelector(
              'astro-island[ssr][client="load"], astro-island[ssr][client="idle"]',
            ),
        );
      return response;
    };
    await use(page);
  },
});

const svelteTest = playwright.extend({
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, options) => {
      const response = await goto(url, options);
      /* A 404 or a non-HTML response has no layout to mark. */
      if (
        response?.ok() &&
        (response.headers()['content-type'] ?? '').includes('text/html')
      )
        await page.waitForSelector('html[data-hydrated]', {
          state: 'attached',
        });
      return response;
    };
    await use(page);
  },
});

export interface Site {
  name: Target;
  /** The base path, no trailing slash. */
  base: string;
  /** The deployed origin and base, as the discoverability files write it. */
  deployed: string;
  /** The page at `path` (an Astro gallery path under the base) in this gallery. */
  path(path: string): string;
  /** One value per gallery, for what the two name differently. */
  pick<T>(astro: T, svelte: T): T;
  /**
   * Resolves once an island holding `locator` has hydrated. A React island's
   * server HTML is in the page before its handlers are; a Svelte page is
   * hydrated by the time `goto` returns.
   */
  hydrated(page: Page, locator: string | Locator): Promise<void>;
  test: typeof playwright;
  expect: typeof expect;
}

export const ASTRO: Site = {
  name: 'astro',
  base: '/helia-ui',
  deployed: 'https://ambiqai.github.io/helia-ui',
  path: (path) => `/helia-ui${path}`,
  pick: (astro) => astro,
  hydrated: async (page, locator) => {
    const inner = typeof locator === 'string' ? page.locator(locator) : locator;
    await expect(
      page.locator('astro-island').filter({ has: inner }),
    ).not.toHaveAttribute('ssr', '');
  },
  test: astroTest,
  expect,
};

export const SVELTE: Site = {
  name: 'svelte',
  base: '/helia-ui/svelte',
  deployed: 'https://ambiqai.github.io/helia-ui/svelte',
  path: (path) => `/helia-ui/svelte${svelteRoute(path)}`,
  pick: (_astro, svelte) => svelte,
  hydrated: async () => {},
  test: svelteTest,
  expect,
};
