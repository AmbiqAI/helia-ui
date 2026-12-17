#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Sets one version across every package in packages/ and points each
 * package's core dependency at the tag that version will be cut as:
 *
 *   node .github/scripts/set-version.mjs 0.3.0
 *
 * The packages release in lockstep under one `v<version>` tag, and a package
 * installed from that tag has to read core at the same tag, or a site could
 * hold a framework package and a core that were never tested together.
 */

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const version = process.argv[2];
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/.test(version ?? '')) {
  console.error(`set-version: "${version ?? ''}" is not a semantic version.`);
  process.exit(2);
}

const CORE = '@ambiqai/helia-ui-core';
const PIN = /^(github:AmbiqAI\/helia-ui#)v[^&]+(&path:\/packages\/core)$/;
const root = join(import.meta.dirname, '..', '..', 'packages');

for (const directory of readdirSync(root).sort()) {
  const path = join(root, directory, 'package.json');
  if (!existsSync(path)) continue;
  const manifest = JSON.parse(readFileSync(path, 'utf8'));
  manifest.version = version;
  for (const field of ['dependencies', 'peerDependencies']) {
    const pinned = manifest[field]?.[CORE];
    if (pinned === undefined) continue;
    if (!PIN.test(pinned)) {
      console.error(
        `set-version: packages/${directory} pins ${CORE} as "${pinned}", not to a release tag.`,
      );
      process.exit(1);
    }
    manifest[field][CORE] = pinned.replace(PIN, `$1v${version}$2`);
  }
  writeFileSync(path, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`set-version: packages/${directory} is ${version}.`);
}
