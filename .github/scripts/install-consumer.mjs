#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Installs packages of this repository into a scratch consumer the way a site
 * does, with pnpm's git subdirectory form, and proves the tree holds one copy
 * of core:
 *
 *   node .github/scripts/install-consumer.mjs --repo . --ref <sha> \
 *     --consumer /tmp/consumer --package astro [--package svelte]
 *
 * A site writes `github:AmbiqAI/helia-ui#v<version>&path:/packages/<name>`.
 * Here the repository is the local clone and the ref the commit under test, so
 * the job needs no network access to this repository and works on a pull
 * request from a fork. The published manifests pin core to the release tag,
 * which does not exist until the release does, so the consumer overrides that
 * pin to core at the same commit: exactly what the tag will resolve to.
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    repo: { type: 'string' },
    ref: { type: 'string' },
    consumer: { type: 'string' },
    package: { type: 'string', multiple: true },
  },
});

if (!values.repo || !values.ref || !values.consumer || !values.package) {
  console.error(
    'install-consumer: --repo, --ref, --consumer and at least one --package are required.',
  );
  process.exit(2);
}

const NAMES = {
  astro: '@ambiqai/helia-ui',
  svelte: '@ambiqai/helia-ui-svelte',
};

const source = (directory) =>
  `git+file://${resolve(values.repo)}#${values.ref}&path:/packages/${directory}`;

const dependencies = {};
for (const directory of values.package) {
  const name = NAMES[directory];
  if (!name) {
    console.error(`install-consumer: no package in packages/${directory}.`);
    process.exit(2);
  }
  dependencies[name] = source(directory);
}

const consumer = resolve(values.consumer);
mkdirSync(consumer, { recursive: true });
/* The repository's own pnpm, so the consumer resolves with the version the
   lockfile and the workflows are maintained with. */
const { packageManager } = JSON.parse(
  readFileSync(join(resolve(values.repo), 'package.json'), 'utf8'),
);
writeFileSync(
  join(consumer, 'package.json'),
  `${JSON.stringify(
    {
      name: 'helia-ui-consumer',
      private: true,
      type: 'module',
      packageManager,
      dependencies,
    },
    null,
    2,
  )}\n`,
);
/*
 * The peers are the site's to supply and this job does not render anything, so
 * they are neither installed nor enforced: what is under test is what the
 * packages themselves carry.
 */
writeFileSync(
  join(consumer, 'pnpm-workspace.yaml'),
  [
    'autoInstallPeers: false',
    'strictPeerDependencies: false',
    'overrides:',
    `  '@ambiqai/helia-ui-core': '${source('core')}'`,
    '',
  ].join('\n'),
);

/* Scripts run, as on a site: a package that needs its own scripts to install
   from git fails here rather than in a site's first install. */
execFileSync('pnpm', ['install', '--no-frozen-lockfile'], {
  cwd: consumer,
  stdio: 'inherit',
});

/* One store entry per resolved copy: two would mean two versions of the token
   sheets on one page. */
const copies = readdirSync(join(consumer, 'node_modules', '.pnpm')).filter(
  (entry) => entry.startsWith('@ambiqai+helia-ui-core@'),
);
if (copies.length !== 1) {
  console.error(
    `install-consumer: expected one copy of @ambiqai/helia-ui-core, found ${copies.length}: ${copies.join(', ')}`,
  );
  process.exit(1);
}
console.log(
  `install-consumer: ${Object.keys(dependencies).join(', ')} installed with one copy of core (${copies[0]}).`,
);
