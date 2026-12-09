#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Writes the `.d.ts` beside each of core's JavaScript modules, or with
 * `--check` fails if one is out of date.
 *
 * The modules a site's Vite config loads are JavaScript, because Node will not
 * strip types from a file under node_modules and a site installs core from
 * git with no build step. Their types live in JSDoc, which this file's own
 * typecheck reads; a site's TypeScript does not read JSDoc from a dependency,
 * so the declarations are generated from it and committed beside the module.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const core = join(import.meta.dirname, '..');
const out = join(core, '.declarations');
const check = process.argv.includes('--check');

rmSync(out, { recursive: true, force: true });
execFileSync('pnpm', ['exec', 'tsc', '-p', 'tsconfig.declarations.json'], {
  cwd: core,
  stdio: 'inherit',
});

const header =
  '// SPDX-License-Identifier: BSD-3-Clause\n// Copyright (c) 2026, Ambiq\n// Generated from the JSDoc in the module beside it by `pnpm run declarations`.\n';
const stale = [];
for (const name of readdirSync(out)) {
  const generated = header + readFileSync(join(out, name), 'utf8');
  const target = join(core, name);
  let current = '';
  try {
    current = readFileSync(target, 'utf8');
  } catch {}
  if (current === generated) continue;
  if (check) stale.push(name);
  else writeFileSync(target, generated);
}
rmSync(out, { recursive: true, force: true });

if (stale.length) {
  console.error(
    `declarations: ${stale.join(', ')} out of date; run \`pnpm --filter @ambiqai/helia-ui-core run declarations\`.`,
  );
  process.exit(1);
}
