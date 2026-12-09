// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * What the TypeScript reference looks like once this package's MDX renderer
 * has had it. Which TypeDoc reflection lands in which model field is core's
 * extraction test.
 */

import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

import {
  extractModel,
  readTypedocJson,
} from '@ambiqai/helia-ui-core/reference/tsref-extract';
import { renderReference } from './lib/reference-render.mjs';

/* The fixtures are core's, beside the extraction tests that own them. */
const FIXTURES = join(
  dirname(
    fileURLToPath(import.meta.resolve('@ambiqai/helia-ui-core/package.json')),
  ),
  'tests/fixtures',
);

const { model } = extractModel(
  await readTypedocJson(join(FIXTURES, 'typedoc/api.json')),
  {},
  { schema: 'urn:test:schema' },
);

/* -------------------------------------------------------------------------
 * Through the shared renderer
 * ---------------------------------------------------------------------- */

const options = { base: '/helia-sdk/', routePrefix: 'reference/api' };
const rendered = renderReference(model, options);

test('the TypeScript reference renders the page set the other two do', () => {
  assert.deepEqual(
    rendered.pages.map((page) => page.path),
    [
      'ambiqai-helia-sample/index.mdx',
      'ambiqai-helia-sample/tensors/index.mdx',
    ],
  );
  assert.deepEqual(
    rendered.artifacts.map((artifact) => artifact.path),
    [
      'reference/api/reference.json',
      'reference/api/ambiqai-helia-sample.json',
      'reference/api/ambiqai-helia-sample/tensors.json',
      'reference/api/llms.txt',
      'reference/api/llms-full.txt',
    ],
  );
  assert.deepEqual(rendered.warnings, []);
});

test('a symbol page carries the anchors a link is written against', () => {
  const page = rendered.pages[0];
  assert.equal(page.route, '/helia-sdk/reference/api/ambiqai-helia-sample/');
  assert.deepEqual(page.anchors.slice(0, 5), [
    '@ambiqai/helia-sample.Status',
    '@ambiqai/helia-sample.Status.Ok',
    '@ambiqai/helia-sample.Status.BadArgument',
    '@ambiqai/helia-sample.Status.OutOfMemory',
    '@ambiqai/helia-sample.ModelRunner',
  ]);
  assert.match(page.mdx, /language=\{"typescript"\}/);
  assert.match(page.mdx, /kind=\{"class"\}/);
  assert.match(page.mdx, /"name":"config","type":"ModelConfig"/);
  assert.match(page.mdx, /deprecated=\{"Use the `Status` enum directly/);
});

test('llms-full.txt is the reference as Markdown, signatures and all', () => {
  const full = rendered.artifacts.find((artifact) =>
    artifact.path.endsWith('llms-full.txt'),
  ).contents;
  assert.match(full, /```typescript\nenum Status\n```/);
  assert.match(full, /`constant` · `typescript`/);
  assert.match(full, /Available since 0\.3\./);
  assert.match(full, /\*\*Deprecated\.\*\* Use the `Status` enum directly/);
});
