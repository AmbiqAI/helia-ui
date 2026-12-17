// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * svelte-package rewrites each .svelte file as it copies it to dist/: it
 * strips a `type` or `lang` attribute from anything that reads as a
 * `<script` or `<style` opening tag, string literals included. A shell that
 * built `<script type="application/ld+json">` from a template string lost the
 * type that way, in the packaged file only, and every page of a consuming
 * site then ran its structured data as JavaScript. The gallery compiles the
 * source and never saw it. So each source file is put through the same
 * rewrite here and has to come out unchanged.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { render } from 'svelte/server';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import Head from '../lib/shell/Head.svelte';

/* SvelteKit's module, which only a SvelteKit build provides. */
vi.mock('$app/env', () => ({ browser: false }));

const root = join(import.meta.dirname, '..', '..');
const lib = join(root, 'src', 'lib');

function svelteFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return svelteFiles(full);
    return entry.name.endsWith('.svelte') ? [full] : [];
  });
}

let stripLangTags: (content: string) => string;

beforeAll(async () => {
  /* Not in the package's exports; the file svelte-package itself runs. */
  const manifest = createRequire(import.meta.url).resolve(
    '@sveltejs/package/package.json',
  );
  const utils = await import(
    pathToFileURL(join(dirname(manifest), 'src', 'utils.js')).href
  );
  stripLangTags = utils.strip_lang_tags;
});

describe('svelte-package leaves every component as written', () => {
  test.each(svelteFiles(lib).map((file) => relative(lib, file)))(
    '%s',
    (file) => {
      const source = readFileSync(join(lib, file), 'utf8');
      expect(stripLangTags(source)).toBe(source);
    },
  );
});

test('the head writes its structured data as application/ld+json', async () => {
  const { head } = await render(Head, {
    props: {
      title: 'Page',
      siteTitle: 'Site',
      description: 'A page.',
      pathname: '/docs/page/',
      base: '/docs',
      site: 'https://example.com',
      sidebar: [],
    },
  });
  expect(head).toMatch(/<script type="application\/ld\+json">\{/);
});
