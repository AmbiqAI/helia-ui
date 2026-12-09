#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Turns a TypeDoc JSON dump into a published TypeScript API reference: MDX
 * pages that compose the package's `Ref*` parts, the model as JSON, and the
 * text artifacts an agent reads instead of the pages.
 *
 *   npx typedoc --json build/api.json src/index.ts
 *   helia-ui-tsref --json build/api.json --out src/content/docs/reference/api \
 *                  --public public --base /helia-sdk/ \
 *                  --sidebar src/generated/api-sidebar.json
 *
 * Two steps, not one. core's `tsref-extract.js` maps the reflections onto the
 * reference model and is the only file here that knows TypeScript;
 * core's `render.js` turns a model into pages and artifacts and is the
 * same renderer the Python and C references go through. The model is the
 * source of truth and the pages are a view of it, which is why the JSON is
 * published rather than kept in a build directory.
 *
 * `--check` renders in memory and compares against what is on disk, which is
 * the CI gate against a reference that has drifted from the source it
 * documents.
 *
 * The command line itself is core's (`reference/cli.js`), shared with the
 * Svelte package's `helia-ui-svelte-tsref`; this bin names the MDX dialect.
 */

import { runReferenceCli } from '@ambiqai/helia-ui-core/reference/cli';

import { MDX } from './lib/reference-render.mjs';

await runReferenceCli('tsref', {
  prefix: 'helia-ui',
  sidebar: 'Starlight',
  dialect: MDX,
});
