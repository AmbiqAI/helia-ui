#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Builds what a release tag carries beyond main's source, in place:
 *
 *   node .github/scripts/release-build.mjs
 *
 * - packages/svelte/dist, which is the Svelte package as a site installs it
 *   (`svelte-package` output, what its `exports` name);
 * - packages/svelte/package.json without its `prepare` script, which a git
 *   install would otherwise have to run.
 *
 * Core needs nothing: the modules Node loads from a site's Vite config are
 * JavaScript on main, and the rest is bundled by the site's build. Main never
 * carries the Svelte dist/. The release workflow commits it on a release-only
 * commit off main and tags that commit; CI's consumer job does the same on a
 * throwaway commit to install from.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', '..');
const run = (args, cwd) =>
  execFileSync('pnpm', args, { cwd, stdio: 'inherit' });

run(['--filter', '@ambiqai/helia-ui-svelte', 'run', 'package'], root);

/*
 * pnpm runs a git-hosted dependency's `prepare` before installing it, and
 * refuses to unless the site allowlists the package. The tag carries the
 * built dist/, so there is nothing left to prepare; `prepare` only syncs
 * SvelteKit's types for working in this repository.
 */
const sveltePath = join(root, 'packages', 'svelte', 'package.json');
const svelteManifest = JSON.parse(readFileSync(sveltePath, 'utf8'));
delete svelteManifest.scripts.prepare;
writeFileSync(sveltePath, `${JSON.stringify(svelteManifest, null, 2)}\n`);
