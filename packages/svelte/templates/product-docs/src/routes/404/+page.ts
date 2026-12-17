// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The not-found page, prerendered to `404.html` at the site root so a static
 * host serves it for any path it has no file for. `trailingSlash: 'never'` is
 * what makes the file `404.html` rather than `404/index.html`.
 */
import type { PageMeta } from '@ambiqai/helia-ui-svelte/shell';
import type { PageLoad } from './$types';

export const trailingSlash = 'never';

export const load: PageLoad = () => ({
  meta: {
    title: '404',
    template: 'splash',
    hero: {
      title: '404',
      tagline: 'Page not found. Check the URL or try using the search bar.',
    },
    prev: false,
    next: false,
    pagefind: false,
    notFound: true,
  } satisfies PageMeta,
});
