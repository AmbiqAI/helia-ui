// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Starlight builds a `draft: true` page in dev and leaves it out of a
 * production build: no route, no sidebar link, no search entry. A SvelteKit
 * site lists its own routes, so it asks this which pages a build serves.
 */

/** Whether a page with this frontmatter is served by the current build. */
export function isPublished(
  meta: { draft?: unknown } | undefined,
  production: boolean = import.meta.env.PROD,
): boolean {
  return !(production && meta?.draft === true);
}

/**
 * Whether the page's body goes into the Pagefind index. A draft that is
 * served, by the dev server or a preview, stays out of search as it stays out
 * of the production build.
 */
export function isSearchable(meta: {
  pagefind?: boolean;
  draft?: unknown;
}): boolean {
  return meta.pagefind !== false && meta.draft !== true;
}
