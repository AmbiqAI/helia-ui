// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Server-render parity: each Astro part and its Svelte counterpart, each React
 * component and its Svelte counterpart, rendered from one props fixture on the
 * server and compared. Astro's own Vite config compiles the `.astro` parts for
 * its container API; the Svelte plugin is the gallery's, with its compiler
 * options, so a part renders here as it does on a page.
 */
/// <reference types="vitest/config" />
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  plugins: [
    svelte({
      configFile: false,
      compilerOptions: {
        experimental: { async: true },
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes('node_modules') ? undefined : true,
      },
    }),
  ],
  test: {
    include: ['render/**/*.test.ts'],
    environment: 'node',
    testTimeout: 30_000,
    /* Svelte libraries ship `.svelte` source, which only the Svelte plugin
       compiles, so they are bundled rather than loaded by Node. */
    server: {
      deps: {
        inline: [/bits-ui/, /svelte-toolbelt/, /runed/, /@lucide\/svelte/],
      },
    },
  },
});
