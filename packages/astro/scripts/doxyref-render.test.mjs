// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * What the C and C++ references look like once this package's MDX renderer
 * has had them: the page set, the anchors, the rows and the routes. Which
 * Doxygen compound lands in which model field is core's extraction test.
 */

import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

import {
  extractModel,
  readDoxygenXml,
} from '@ambiqai/helia-ui-core/reference/doxyref-extract';
import { renderReference } from './lib/reference-render.mjs';
import { validateReferenceModel } from '../reference-model.ts';

/* The fixtures are core's, beside the extraction tests that own them. */
const FIXTURES = join(
  dirname(
    fileURLToPath(import.meta.resolve('@ambiqai/helia-ui-core/package.json')),
  ),
  'tests/fixtures',
);

const FIXTURE = join(FIXTURES, 'doxygen/xml');
const { model } = extractModel(
  await readDoxygenXml(FIXTURE),
  {},
  {
    schema: 'urn:test:schema',
  },
);

/* -------------------------------------------------------------------------
 * Through the shared renderer
 * ---------------------------------------------------------------------- */

const options = { base: '/helia-sdk/', routePrefix: 'reference/api' };
const rendered = renderReference(model, options);

test('the C reference renders the same page set the Python one does', () => {
  assert.deepEqual(
    rendered.pages.map((page) => page.path),
    ['helia-sample/index.mdx', 'helia-sample/helia_sample/index.mdx'],
  );
  assert.deepEqual(
    rendered.artifacts.map((artifact) => artifact.path),
    [
      'reference/api/reference.json',
      'reference/api/helia-sample.json',
      'reference/api/helia-sample/helia_sample.json',
      'reference/api/llms.txt',
      'reference/api/llms-full.txt',
    ],
  );
  assert.deepEqual(rendered.warnings, []);
});

test('a symbol page carries the anchors a link is written against', () => {
  const page = rendered.pages[1];
  assert.equal(
    page.route,
    '/helia-sdk/reference/api/helia-sample/helia_sample/',
  );
  assert.deepEqual(page.anchors, [
    'helia_config_t',
    'helia_config_t::arena',
    'helia_config_t::arena_bytes',
    'helia_config_t::name',
    'HELIA_MAX_NAME',
    'helia_model_t',
    'helia_status_t',
    'HELIA_OK',
    'HELIA_ERR_ARG',
    'HELIA_ERR_MEMORY',
    'helia_model_load',
    'helia_model_run',
  ]);
});

test('C parameter rows show direction without implying pointer nullability', () => {
  const { mdx } = rendered.pages[1];
  assert.match(
    mdx,
    /import RefParams from '@ambiqai\/helia-ui\/astro\/RefParams';/,
  );
  assert.match(mdx, /language=\{"c"\}/);
  assert.match(mdx, /defaultLabel=\{"Direction"\}/);
  assert.doesNotMatch(mdx, /Required/);
  assert.match(mdx, /kind=\{"macro"\}/);
  assert.match(mdx, /"name":"output","type":"float \*","default":"out"/);
  assert.match(mdx, /"name":"scratch","type":"size_t \*","default":"in, out"/);
  assert.match(mdx, /deprecated=\{"Use helia_model_invoke\(\)/);
});

test('llms-full.txt is the C reference as Markdown, signatures and all', () => {
  const full = rendered.artifacts.find((artifact) =>
    artifact.path.endsWith('llms-full.txt'),
  ).contents;
  assert.match(full, /```c\nenum helia_status_t\n```/);
  assert.match(full, /`macro` · `c`/);
  assert.match(full, /Available since 0\.2\./);
  assert.match(full, /\*\*Deprecated\.\*\* Use helia_model_invoke\(\)/);
});

/* -------------------------------------------------------------------------
 * Grouped headers, whose module names are the author's own spelling
 * ---------------------------------------------------------------------- */

const GROUPS = join(FIXTURES, 'doxygen-groups/xml');

const grouped = renderReference(
  extractModel(await readDoxygenXml(GROUPS), {}, { schema: 'urn:test:schema' })
    .model,
  { base: '/helia-core/', routePrefix: 'reference/api' },
);

/** Every slug the sidebar fragment carries, at any depth. */
const sidebarSlugs = (entry) =>
  entry.items
    ? entry.items.flatMap(sidebarSlugs)
    : entry.slug
      ? [entry.slug]
      : [];

/** Every site URL an artifact points at. */
const linkedUrls = (contents) =>
  [...contents.matchAll(/\]\((\/[^)\s]+)\)/g)].map((match) => match[1]);

test('a mixed-case group is routed the way Starlight slugs it', () => {
  const page = grouped.pages.find((entry) => entry.route.includes('/nnconv/'));
  assert.equal(page.path, 'helia-groups/nnconv/index.mdx');
  assert.equal(page.route, '/helia-core/reference/api/helia-groups/nnconv/');
  assert.equal(page.artifact, 'reference/api/helia-groups/nnconv.json');
  /* The name the author wrote is still the module's identity; only the route
   * is slugged. */
  assert.equal(
    grouped.pages.some((entry) => entry.path.includes('NNConv')),
    false,
  );
});

test('every emitted URL and path is lowercase', () => {
  const emitted = [
    ...grouped.pages.flatMap((page) => [page.path, page.route, page.artifact]),
    ...grouped.artifacts.map((artifact) => artifact.path),
    ...grouped.artifacts
      .filter((artifact) => artifact.path.endsWith('.txt'))
      .flatMap((artifact) => linkedUrls(artifact.contents)),
    ...grouped.nav.flatMap(function hrefs(item) {
      return [item.href, ...(item.items ?? []).flatMap(hrefs)];
    }),
    ...sidebarSlugs(grouped.sidebar),
  ];
  for (const value of emitted) assert.equal(value, value.toLowerCase(), value);
});

test('a page URL is the page the generator wrote, on a case-sensitive host', () => {
  for (const page of grouped.pages) {
    const onDisk = page.path.replace(/index\.mdx$/, '');
    assert.equal(page.route, `/helia-core/reference/api/${onDisk}`);
  }
  const llms = grouped.artifacts.find((artifact) =>
    artifact.path.endsWith('llms.txt'),
  ).contents;
  const served = new Set(grouped.pages.map((page) => page.route));
  for (const url of linkedUrls(llms)) {
    if (url.endsWith('/')) assert.equal(served.has(url), true, url);
  }
});

test('a group with no brief still carries a description frontmatter', () => {
  for (const page of grouped.pages) {
    assert.match(page.mdx, /^description: "\S[^\n]*"$/m, page.path);
  }
  const gather = grouped.pages.find((page) => page.path.includes('gather'));
  assert.match(
    gather.mdx,
    /^description: "Functions, types and macros in Gather\."$/m,
  );
  /* The group that does brief itself keeps its own words. */
  const conv = grouped.pages.find((page) => page.path.includes('nnconv'));
  assert.match(conv.mdx, /^description: "Convolution kernels\."$/m);
});

const cppDump = await readDoxygenXml(join(FIXTURES, 'doxygen-cpp/xml'));
const cpp = extractModel(cppDump, {
  sourceUrl: 'https://example.test/blob/abc123/{path}#L{line}',
});
const resolver = cpp.model.modules[0].submodules[0].symbols.find(
  (symbol) => symbol.name === 'Resolver',
);

test('C++ rendered overload anchors retain ownership contracts and exact source links', () => {
  assert.deepEqual(validateReferenceModel(cpp.model), cpp.model);
  const result = renderReference(cpp.model, options);
  const page = result.pages.find((page) =>
    page.mdx.includes('Fixed-capacity resolver'),
  );
  assert.ok(page);
  for (const symbol of resolver.members) {
    assert.ok(page.mdx.includes(symbol.id), symbol.id);
    assert.ok(page.mdx.includes(symbol.source.url), symbol.source.url);
  }
  assert.match(page.mdx, /caller retains ownership of the borrowed arena/);
  assert.match(page.mdx, /caller retains ownership of the allocator/);
});
