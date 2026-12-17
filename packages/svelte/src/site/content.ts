// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The docs collection: every page under src/content/docs, compiled by mdsvex
 * with the options in src/lib/markdown/plugin.ts, keyed by its slug (`index`
 * is the root, `foo/index` is `foo`).
 */
import type { Component } from 'svelte';
import { modules as docModules } from 'virtual:helia-docs';
import { PLUGIN_NAME, type MarkdownHeading } from '#lib/markdown/data.ts';
import type { PageMeta } from '#lib/shell/config.ts';
import { isPublished } from '#lib/shell/drafts.ts';

interface DocModule {
  default: Component;
  /** The frontmatter. */
  metadata: Omit<PageMeta, 'headings' | 'sourcePath'>;
  /** What the markdown plugins collected, the headings among it. */
  plugin_data?: Record<string, { headings?: MarkdownHeading[] }>;
}

/* `heliaDocs()` in the Vite config: the glob of every page, less the drafts
   in a production build, so a draft ships no chunk. */
const modules = docModules as Record<string, () => Promise<DocModule>>;

const slugOf = (path: string) =>
  path
    .replace(/^\/src\/content\/docs\//, '')
    .replace(/\.md$/, '')
    .replace(/(^|\/)index$/, '');

export const docs = new Map(
  Object.entries(modules).map(([path, load]) => [
    slugOf(path),
    { path: path.replace(/^\/src\/content\/docs\//, ''), load },
  ]),
);

export async function loadDoc(slug: string) {
  const entry = docs.get(slug);
  if (!entry) return undefined;
  const module = await entry.load();
  /* A draft is served by the dev server and left out of a production build,
     as Starlight does. */
  if (!isPublished(module.metadata)) return undefined;
  return {
    component: module.default,
    meta: {
      ...module.metadata,
      headings: module.plugin_data?.[PLUGIN_NAME]?.headings ?? [],
      sourcePath: entry.path,
    } satisfies PageMeta,
  };
}

/** The slugs a build prerenders: every page, less the drafts in production. */
export async function publishedSlugs() {
  const slugs: string[] = [];
  for (const [slug, { load }] of docs)
    if (isPublished((await load()).metadata)) slugs.push(slug);
  return slugs;
}
