#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Generates the gallery's sample API references from core's extractor
 * fixtures, so the Python, C, C++ and TypeScript reference pages can show
 * what the generators write instead of describing it.
 *
 * Run before `dev` and `build`. The output is not committed: the pages carry
 * the base path in every link, and the gallery's base comes from the
 * environment, the same `BASE_PATH` vite.config.ts reads.
 *
 * This is the command line the `helia-ui-svelte-*` bins run, with one
 * difference: the pages import the parts from the gallery's source, since the
 * gallery builds before the package's `dist/` exists.
 */

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { runReferenceCli } from '@ambiqai/helia-ui-core/reference/cli';

import { svelteTarget } from './mdsvex.js';

const svelte = join(import.meta.dirname, '../..');
const fixtures = join(
  dirname(
    fileURLToPath(import.meta.resolve('@ambiqai/helia-ui-core/package.json')),
  ),
  'tests/fixtures',
);
const base = process.env.BASE_PATH ?? '/helia-ui/svelte';
const target = svelteTarget({ parts: '#lib/parts' });

/** Where the samples live, under both the content root and `static/`. */
export const SAMPLES = 'api-samples';

const samples = [
  ['pyref', 'python', ['--input', join(fixtures, 'griffe/helia_sample.json')]],
  ['doxyref', 'c', ['--xml', join(fixtures, 'doxygen/xml')]],
  [
    'doxyref',
    'cpp',
    ['--xml', join(fixtures, 'doxygen-cpp/xml'), '--name', 'helia-runtime'],
  ],
  ['tsref', 'typescript', ['--json', join(fixtures, 'typedoc/api.json')]],
];

for (const [tool, language, input] of samples) {
  const prefix = `${SAMPLES}/${language}`;
  await runReferenceCli(tool, target, [
    ...input,
    '--out',
    join(svelte, 'src/content/docs', prefix),
    '--public',
    join(svelte, 'static'),
    '--base',
    base || '/',
    '--route-prefix',
    prefix,
    '--quiet',
  ]);
}
