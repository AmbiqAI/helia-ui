// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Both galleries, served from their builds at once: the Astro gallery on 4327
 * and the Svelte gallery on 4328, each at the base path it deploys at.
 *
 * - `astro` and `svelte` run the gallery specs, written once, against each
 *   gallery. They are each gallery's browser suite, so they gate CI.
 * - `parity` compares the two galleries with each other. It is advisory in CI
 *   while the known differences are worked through.
 *
 * Build both galleries first (`pnpm run build` at the root); the servers
 * serve what is on disk.
 */
import { defineConfig, devices } from '@playwright/test';

const ASTRO_PORT = 4327;
const SVELTE_PORT = 4328;
const only = process.env.PARITY_SERVE;

const desktop = { ...devices['Desktop Chrome'] };

export default defineConfig({
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['html', { open: 'never' }], ['list']] : 'list',
  use: { trace: 'retain-on-failure' },
  projects: [
    {
      name: 'astro',
      testDir: './tests/gallery/astro',
      use: { ...desktop, baseURL: `http://127.0.0.1:${ASTRO_PORT}` },
    },
    {
      name: 'svelte',
      testDir: './tests/gallery/svelte',
      use: { ...desktop, baseURL: `http://127.0.0.1:${SVELTE_PORT}` },
    },
    {
      name: 'parity',
      testDir: './tests/parity',
      use: desktop,
    },
  ],
  /* Each serves the build rather than a preview server, which treats its port
     as a hint and moves when it is busy. `PARITY_SERVE=astro` or `svelte`
     starts one, for a run of that project alone. */
  webServer: [
    ...(only === 'svelte'
      ? []
      : [
          {
            command: `node ../astro/scripts/serve-dist.mjs --dist ../astro/docs/dist --base /helia-ui --port ${ASTRO_PORT}`,
            url: `http://127.0.0.1:${ASTRO_PORT}/helia-ui/`,
            reuseExistingServer: !process.env.CI,
            timeout: 120_000,
          },
        ]),
    ...(only === 'astro'
      ? []
      : [
          {
            command: `node ../svelte/scripts/serve-build.mjs --dist ../svelte/build --base /helia-ui/svelte --port ${SVELTE_PORT}`,
            url: `http://127.0.0.1:${SVELTE_PORT}/helia-ui/svelte/`,
            reuseExistingServer: !process.env.CI,
            timeout: 120_000,
          },
        ]),
  ],
});
