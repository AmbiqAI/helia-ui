// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The suite's `test`, with one difference from Playwright's: `page.goto`
 * resolves once the page has hydrated, not at the load event.
 *
 * helia-ui's Astro site wires its controls from module scripts, which the load
 * event waits for, so a spec could click as soon as `goto` returned. A
 * SvelteKit page hydrates from dynamic imports the event does not wait for,
 * and a click that lands first is lost. The root layout marks `<html
 * data-hydrated>` when it mounts; waiting on it keeps the specs as they were
 * written instead of threading a wait through every one.
 */
import { test as base } from '@playwright/test';

export * from '@playwright/test';

export const test = base.extend({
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
