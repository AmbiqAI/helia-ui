// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/* A static site, like the Astro one: every page is prerendered, and URLs end
   in a slash so they match the Starlight site's one for one. */
export const prerender = true;
export const trailingSlash = 'always';
