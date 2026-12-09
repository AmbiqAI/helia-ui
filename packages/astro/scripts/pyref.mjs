#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Turns a griffe JSON dump into a published Python API reference: MDX pages
 * that compose the package's `Ref*` parts, the model as JSON, and the text
 * artifacts an agent reads instead of the pages.
 *
 *   griffe dump helia_aot --docstyle google -f > griffe.json
 *   helia-ui-pyref --input griffe.json --out src/content/docs/reference/api \
 *                  --public public --base /helia-aot/ \
 *                  --sidebar src/generated/api-sidebar.json
 *
 * Two steps, not one. core's `pyref-extract.js` maps the dump onto the reference
 * model and is the only file here that knows Python; `reference-render.mjs`
 * turns a model into pages and artifacts and would do the same for a C or
 * TypeScript extractor. The model is the source of truth and the pages are a
 * view of it, which is why the JSON is published rather than kept in a build
 * directory.
 *
 * Developed against griffe 1.7.3. The dump is not a versioned format, so the
 * reader pins the shape it understands and refuses anything else rather than
 * emitting plausible-looking pages from a tree it misread.
 *
 * `--check` renders in memory and compares against what is on disk, which is
 * the CI gate against a reference that has drifted from the source it
 * documents.
 *
 * The command line itself is core's (`reference/cli.js`), shared with the
 * Svelte package's `helia-ui-svelte-pyref`; this bin names the MDX dialect.
 */

import { runReferenceCli } from '@ambiqai/helia-ui-core/reference/cli';

import { MDX } from './lib/reference-render.mjs';

await runReferenceCli('pyref', {
  prefix: 'helia-ui',
  sidebar: 'Starlight',
  dialect: MDX,
});
