// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/*
 * Read by the Vite plugin, svelte-check and eslint-plugin-svelte alike, so the
 * three agree on how a component compiles.
 *
 * @type {import('@sveltejs/vite-plugin-svelte').SvelteConfig}
 */
export default {
  preprocess: vitePreprocess(),
  compilerOptions: {
    /* Runes for this app's components; libraries in node_modules keep their own mode. */
    runes: (/** @type {{ filename: string }} */ { filename }) =>
      filename.split(/[/\\]/).includes('node_modules') ? undefined : true,
  },
};
