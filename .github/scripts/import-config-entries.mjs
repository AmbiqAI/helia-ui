#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Imports, with plain Node, every entry point a site's Vite config loads from
 * the installed packages:
 *
 *   node .github/scripts/import-config-entries.mjs --consumer /tmp/consumer
 *
 * Vite bundles a config file but leaves its node_modules imports to Node, and
 * Node refuses to strip types from a `.ts` file under node_modules
 * (ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING). A TypeScript file reachable
 * from one of these entries works in this repository, where the packages are
 * linked rather than installed, and fails every site; this is where that
 * shows. The Astro integration is not here: Astro loads its config through
 * Vite's module runner, which compiles TypeScript wherever it lives, and the
 * Astro template build covers it.
 *
 * The consumer installs no peers, so the Svelte package's are added first:
 * the Markdown entry loads mdsvex, and its Mermaid renderer loads Playwright.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

const ENTRIES = [
  '@ambiqai/helia-ui-svelte/markdown',
  '@ambiqai/helia-ui-svelte/markdown/vite',
  '@ambiqai/helia-ui-svelte/discoverability/vite',
  '@ambiqai/helia-ui-svelte/astro',
];

const { values } = parseArgs({ options: { consumer: { type: 'string' } } });
if (!values.consumer) {
  console.error('import-config-entries: --consumer is required.');
  process.exit(2);
}
const consumer = resolve(values.consumer);
const repo = join(import.meta.dirname, '..', '..');
const svelte = JSON.parse(
  readFileSync(join(repo, 'packages', 'svelte', 'package.json'), 'utf8'),
);
const peers = Object.entries({
  mdsvex: svelte.peerDependencies.mdsvex,
  playwright: svelte.devDependencies.playwright,
}).map(([name, range]) => `${name}@${range}`);
execFileSync('pnpm', ['add', '--ignore-scripts', ...peers], {
  cwd: consumer,
  stdio: 'inherit',
});

let failed = 0;
for (const entry of ENTRIES) {
  try {
    execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `await import(${JSON.stringify(entry)});`,
      ],
      { cwd: consumer, stdio: ['ignore', 'ignore', 'pipe'] },
    );
    console.log(`import-config-entries: ${entry} loads.`);
  } catch (error) {
    failed += 1;
    console.error(
      `import-config-entries: ${entry} fails in plain Node:\n${error.stderr}`,
    );
  }
}
process.exit(failed ? 1 : 0);
