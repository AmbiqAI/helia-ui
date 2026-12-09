// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The docs collection: every page under src/content/docs, compiled by mdsvex
 * with `heliaMarkdown()`, keyed by its slug (`index` is the root, `foo/index`
 * is `foo`). A page's path is its URL.
 */
import type { Component } from 'svelte';
import {
  PLUGIN_NAME,
  type MarkdownHeading,
} from '@ambiqai/helia-ui-svelte/markdown/data';
import type { PageMeta } from '@ambiqai/helia-ui-svelte/shell';

interface DocModule {
  default: Component;
  /** The frontmatter. */
  metadata: Omit<PageMeta, 'headings' | 'sourcePath'>;
  /** What the markdown plugins collected, the headings among it. */
  plugin_data?: Record<string, { headings?: MarkdownHeading[] }>;
}

const modules = import.meta.glob<DocModule>('/src/content/docs/**/*.md');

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
  return {
    component: module.default,
    meta: {
      ...module.metadata,
      headings: module.plugin_data?.[PLUGIN_NAME]?.headings ?? [],
      sourcePath: entry.path,
    } satisfies PageMeta,
  };
}
