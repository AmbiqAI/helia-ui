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
 * - packages/core/dist, core compiled to JavaScript, with core's `exports`
 *   rewritten so a runtime import loads it and a type import still reads the
 *   TypeScript beside it. Node refuses to strip types from a file under
 *   node_modules, and the Svelte package's Vite plugins import core from a
 *   site's vite.config.ts, which Node loads without a bundler in between;
 * - packages/svelte/package.json without its `prepare` script, which a git
 *   install would otherwise have to run.
 *
 * Main never carries either directory. The release workflow commits them on a
 * release-only commit off main and tags that commit; CI's consumer job does
 * the same on a throwaway commit to install from.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', '..');
const core = join(root, 'packages', 'core');
const run = (args, cwd) =>
  execFileSync('pnpm', args, { cwd, stdio: 'inherit' });

rmSync(join(core, 'dist'), { recursive: true, force: true });
run(['exec', 'tsc', '-p', 'tsconfig.build.json'], core);

const manifestPath = join(core, 'package.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
for (const [subpath, target] of Object.entries(manifest.exports)) {
  if (typeof target !== 'string' || !target.endsWith('.ts')) continue;
  manifest.exports[subpath] = {
    types: target,
    default: target.replace(/^\.\/(.*)\.ts$/, './dist/$1.js'),
  };
}
manifest.files = [...manifest.files, 'dist'];
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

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
