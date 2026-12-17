#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Runs every reference generator a site installs, from the consumer's
 * installed copy, over core's extractor fixtures:
 *
 *   node .github/scripts/run-reference-bins.mjs --consumer /tmp/consumer
 *
 * verify-package.mjs only starts each bin. A generator also loads core's
 * extractors, renderer and command line from node_modules at run time, under
 * plain Node, so a TypeScript file or an unshipped helper anywhere on that
 * path fails a site's CI and nothing in this repository. Each run writes a
 * reference, then runs again with `--check`, which has to find it up to date:
 * a run that wrote pages its own check disagrees with is as broken as one
 * that throws.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { consumer: { type: 'string' } } });
if (!values.consumer) {
  console.error('run-reference-bins: --consumer is required.');
  process.exit(2);
}
const consumer = resolve(values.consumer);
const fixtures = join(
  import.meta.dirname,
  '..',
  '..',
  'packages',
  'core',
  'tests',
  'fixtures',
);

const INPUTS = {
  pyref: ['--input', join(fixtures, 'griffe', 'helia_sample.json')],
  doxyref: ['--xml', join(fixtures, 'doxygen', 'xml')],
  tsref: ['--json', join(fixtures, 'typedoc', 'api.json')],
};

/* The bin prefix and the page extension each renderer package writes. */
const PACKAGES = [
  ['helia-ui', 'mdx'],
  ['helia-ui-svelte', 'md'],
];

/** Every file under a directory, relative to it. */
const files = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(dir.length + 1));

let failed = 0;
for (const [prefix, extension] of PACKAGES) {
  for (const [tool, input] of Object.entries(INPUTS)) {
    const bin = `${prefix}-${tool}`;
    const scratch = mkdtempSync(join(tmpdir(), `${bin}-`));
    const args = [
      ...input,
      '--out',
      join(scratch, 'out'),
      '--public',
      join(scratch, 'public'),
      '--base',
      '/site/',
      '--quiet',
    ];
    try {
      /* Through the shim pnpm writes, as a site's script runs it. */
      const run = (extra = []) =>
        execFileSync(join(consumer, 'node_modules', '.bin', bin), [
          ...args,
          ...extra,
        ]);
      run();
      run(['--check']);
      const pages = files(join(scratch, 'out')).filter(
        (path) => !path.startsWith('.'),
      );
      const wrong = pages.filter((path) => !path.endsWith(`.${extension}`));
      if (pages.length === 0 || wrong.length > 0)
        throw new Error(
          `expected .${extension} pages, wrote ${pages.join(', ') || 'none'}`,
        );
      console.log(`run-reference-bins: ${bin} wrote ${pages.length} pages.`);
    } catch (error) {
      failed += 1;
      console.error(
        `run-reference-bins: ${bin} failed from the installed copy:\n${error.stderr ?? error.message}`,
      );
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }
}
process.exit(failed ? 1 : 0);
