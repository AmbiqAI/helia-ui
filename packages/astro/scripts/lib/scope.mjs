// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Checks run against this package or a containing workspace supplied with
 * --root. Reported paths are relative to ROOT. PACKAGE_DIR is empty for a
 * standalone package, so containment and joins must handle that case without
 * adding a leading slash.
 */

import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import process from 'node:process';

const PACKAGE_ROOT = path.resolve(import.meta.dirname, '..', '..');

const argv = process.argv.slice(2);
const flag = argv.indexOf('--root');
const given = flag === -1 ? null : argv[flag + 1];

export const ROOT = given ? path.resolve(given) : PACKAGE_ROOT;

export const PACKAGE_DIR = path
  .relative(ROOT, PACKAGE_ROOT)
  .split(path.sep)
  .join('/');

if (PACKAGE_DIR.startsWith('..')) {
  console.error(
    `--root ${given} does not contain ${PACKAGE_ROOT}; the checks scan the package and, optionally, the workspace around it.`,
  );
  process.exit(1);
}

/*
 * The core package the token sheets and models moved to. Its sheets are this
 * package's stylesheets in every sense a check cares about, so the checks that
 * read the package's CSS read core's too. Relative to ROOT; `../core` from a
 * package checked on its own in the monorepo.
 */
const CORE_ROOT = path.dirname(
  realpathSync(
    createRequire(path.join(PACKAGE_ROOT, 'package.json')).resolve(
      '@ambiqai/helia-ui-core/package.json',
    ),
  ),
);
export const CORE_DIR = path
  .relative(ROOT, CORE_ROOT)
  .split(path.sep)
  .join('/');

/** A path inside core, relative to ROOT. */
export const core = (sub) => `${CORE_DIR}/${sub}`;

/** True when the root is a workspace around the package rather than the package. */
export const WORKSPACE = PACKAGE_DIR !== '';

/** Build output and installed dependencies live under the walked roots. */
export const IGNORED_DIRS = new Set([
  '.astro',
  // Agent tooling puts task worktrees under .claude/worktrees, which are whole
  // checkouts of this repository. Walking into one reports every finding again
  // against a path the committing developer does not own.
  '.claude',
  '.git',
  // SvelteKit's generated types and the static adapter's output, in the
  // Svelte package of the workspace this package is developed in.
  '.svelte-kit',
  'build',
  'dist',
  'node_modules',
  'playwright-report',
  'test-results',
]);

export const joinRel = (dir, name) => (dir === '' ? name : `${dir}/${name}`);

/** A path inside the package, relative to ROOT. */
export const pkg = (sub) => joinRel(PACKAGE_DIR, sub);

export const isUnder = (target, dir) =>
  dir === ''
    ? !target.startsWith('..')
    : target === dir || target.startsWith(`${dir}/`);
