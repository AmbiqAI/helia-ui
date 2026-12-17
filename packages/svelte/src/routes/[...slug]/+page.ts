// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import { error } from '@sveltejs/kit';
import { loadDoc, publishedSlugs } from '#site/content.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = async () =>
  (await publishedSlugs()).map((slug) => ({ slug }));

export const load: PageLoad = async ({ params }) => {
  /* The rest parameter keeps the trailing slash that `trailingSlash:
     'always'` adds; doc slugs are stored without it. */
  const doc = await loadDoc(params.slug.replace(/\/$/, ''));
  if (!doc) error(404, 'Not found');
  return doc;
};
