// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * What a site compiling this package's components needs from the compiler,
 * for an Astro site's `@astrojs/svelte` integration as well as for Vite with
 * SvelteKit. The gallery's own config reads it from here, so a site and the
 * gallery compile the components the same way.
 *
 *   import svelte from '@astrojs/svelte';
 *   import { heliaSvelteOptions, zeroWeightScope } from '@ambiqai/helia-ui-svelte/astro';
 *
 *   integrations: [svelte(heliaSvelteOptions())],
 *   vite: { plugins: [zeroWeightScope()] },
 */
import type { Plugin } from 'vite';

const PACKAGE = '@ambiqai/helia-ui-svelte';

const inDependency = (filename: string) =>
  filename.split(/[/\\]/).includes('node_modules');

/** The Svelte compiler options the package's components are written for. */
export function heliaSvelteOptions() {
  return {
    compilerOptions: {
      /* Server-rendered parts (code, charts) await their highlighter during
         SSR; async components let them do it inline. */
      experimental: { async: true },
      /* Runes for the site's own components; a dependency keeps the mode it
         declares, which for this package is runes. Can go in Svelte 6. */
      runes: ({ filename }: { filename: string }) =>
        inDependency(filename) ? undefined : true,
    },
  };
}

/**
 * Svelte scopes a component's rule by adding its class to the selector, which
 * raises the rule's weight by one class. Astro, which the HELIA parts were
 * written for, scopes with `:where(.astro-…)` and adds no weight, so the parts'
 * sheets lean on a page rule of equal weight winning: `.helia-band__inner >
 * :first-child` zeroing a `SectionHeader`'s margin, `.gallery-grid` turning a
 * `Reveal` into a grid. Wrapping every scoping class in `:where()` restores
 * that weight. Svelte already wraps the repeats; this wraps the first one.
 *
 * Only for this package's components and the site's own: another library's
 * sheets (LayerChart) were written for Svelte's weights.
 */
export function zeroWeightScope(): Plugin {
  return {
    name: 'helia:zero-weight-scope',
    enforce: 'pre',
    transform(code, id) {
      if (!/[?&]svelte&type=style/.test(id)) return;
      if (inDependency(id) && !id.includes(`/${PACKAGE}/`)) return;
      return {
        code: code.replace(/(?<!:where\()\.svelte-[a-z0-9]+/g, ':where($&)'),
        map: null,
      };
    },
  };
}
