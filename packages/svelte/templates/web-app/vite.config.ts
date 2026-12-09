// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/// <reference types="node" />
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';

/*
 * GitHub Pages serves a project site from `/<repo>`, a custom domain from the
 * root. The deploy workflow is the only place that knows which, so it passes
 * the prefix in (`/my-demo`, no trailing slash) rather than the config
 * guessing from CI variables.
 */
const base = `${(process.env.BASE_PATH ?? '').replace(/\/+$/, '')}/`;

/*
 * `404.html` is the same shell as `index.html`, so a deep link a static host
 * does not know still boots the page. Asset URLs carry the full base, so the
 * copy works at any depth.
 */
function notFoundShell(): Plugin {
  return {
    name: 'web-app:404-shell',
    apply: 'build',
    generateBundle: {
      /* After Vite's own HTML plugin has written index.html into the bundle. */
      order: 'post',
      handler(_options, bundle) {
        const index = bundle['index.html'];
        if (index?.type !== 'asset')
          this.error('index.html is missing from the bundle');
        this.emitFile({
          type: 'asset',
          fileName: '404.html',
          source: index.source,
        });
      },
    },
  };
}

export default defineConfig({
  base,
  /* Kept from the SvelteKit layout: static files in `static/`, the site in `build/`. */
  publicDir: 'static',
  build: {
    outDir: 'build',
    emptyOutDir: true,
    // The streaming worker and the chart are the two heavy chunks. Keeping the
    // warning at Vite's default would hide a regression in either.
    chunkSizeWarningLimit: 700,
  },
  plugins: [tailwindcss(), svelte(), notFoundShell()],
});
