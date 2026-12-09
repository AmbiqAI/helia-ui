// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The element replacements of the markdown pages, mdsvex's `components`
 * option: each export named after an element renders that element. They
 * restore the markup Starlight's markdown pipeline gave the Astro site.
 */
import CodeFrame from './CodeFrame.svelte';
import Heading from './Heading.svelte';
import InlineCode from './InlineCode.svelte';

export {
  Heading as h1,
  Heading as h2,
  Heading as h3,
  Heading as h4,
  Heading as h5,
  Heading as h6,
  CodeFrame as pre,
  InlineCode as code,
};
export * as directives from './directives.ts';
