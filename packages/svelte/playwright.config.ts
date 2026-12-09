// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import { defineConfig, devices } from '@playwright/test';

/* Change with `BASE_PATH` in vite.config.ts. */
const base = '/helia-ui/svelte';
/* One past the Astro gallery's 4327, so both can be served at once for the
   parity suite. */
const port = 4328;
const origin = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['html', { open: 'never' }], ['list']] : 'list',
  use: {
    baseURL: origin,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        /* A machine with a system Chromium and no Playwright download (a CI
           image, a sandbox) points the suite at it. */
        launchOptions: process.env.CHROMIUM_PATH
          ? { executablePath: process.env.CHROMIUM_PATH }
          : {},
      },
    },
  ],
  /*
   * Serves the build (scripts/serve-build.mjs says why not `vite preview`).
   * `npm run build` stays a separate step, the order CI runs.
   */
  webServer: {
    command: `node scripts/serve-build.mjs --dist build --base ${base} --port ${port}`,
    url: `${origin}${base}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
