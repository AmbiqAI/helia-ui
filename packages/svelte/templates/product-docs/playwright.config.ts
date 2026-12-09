// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import { defineConfig } from '@playwright/test';
import { base } from './src/site/site.ts';

const port = 4325;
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
        /* The headless shell is the browser these tests need: no UI, and the
         * only Playwright download a docs CI has to pay for. The mermaid
         * diagrams are drawn in the same browser at build time. */
        channel: 'chromium-headless-shell',
        /* A machine with a system Chromium and no Playwright download (a CI
           image, a sandbox) points the suite at it. */
        launchOptions: process.env.CHROMIUM_PATH
          ? { executablePath: process.env.CHROMIUM_PATH }
          : {},
      },
    },
  ],
  /*
   * Serves the build rather than running `vite preview`, which treats its
   * port as a hint (scripts/serve-build.mjs says more). `pnpm run build` is a
   * separate step: see the README.
   */
  webServer: {
    command: `node scripts/serve-build.mjs --port ${port} --base ${base || '/'}`,
    url: `${origin}${base}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
