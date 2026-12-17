#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Refuses a release unless every framework package pins the same core, the
 * tag being cut:
 *
 *   node .github/scripts/check-core-pins.mjs 0.3.0
 *   node .github/scripts/check-core-pins.mjs        # the same pin, any tag
 *
 * A site installs a framework package from the tag and gets whatever core
 * that package names. One package left on the previous tag would hand its
 * sites a core the release never tested it with, so each package is checked
 * on its own; one correct pin does not vouch for another.
 */

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

export const CORE = '@ambiqai/helia-ui-core';

/** The packages a site installs, each of which has to name core. */
export const FRAMEWORK_PACKAGES = ['astro', 'svelte'];

const FIELDS = ['dependencies', 'peerDependencies', 'optionalDependencies'];

/** The pin a package installed from `v<version>` has to carry. */
export const corePin = (version) =>
  `github:AmbiqAI/helia-ui#v${version}&path:/packages/core`;

/**
 * What stops the packages from releasing together, one line per problem;
 * none when they may go. Every package that names core names the same pin,
 * and with a `version`, that pin is its tag.
 *
 * @param {string} packagesDir
 * @param {string} [version]
 * @returns {string[]}
 */
export function corePinProblems(packagesDir, version) {
  const expected = version === undefined ? undefined : corePin(version);
  const problems = [];
  /** @type {Map<string, string[]>} pin to the packages naming it */
  const seen = new Map();
  const directories = readdirSync(packagesDir)
    .filter((directory) =>
      existsSync(join(packagesDir, directory, 'package.json')),
    )
    .sort();

  for (const directory of FRAMEWORK_PACKAGES) {
    if (!directories.includes(directory))
      problems.push(`packages/${directory} has no package.json.`);
  }

  for (const directory of directories) {
    const manifest = JSON.parse(
      readFileSync(join(packagesDir, directory, 'package.json'), 'utf8'),
    );
    const pins = FIELDS.flatMap((field) =>
      manifest[field]?.[CORE] === undefined
        ? []
        : [[field, manifest[field][CORE]]],
    );
    if (pins.length === 0 && FRAMEWORK_PACKAGES.includes(directory))
      problems.push(`packages/${directory} does not depend on ${CORE}.`);
    for (const [field, pin] of pins) {
      seen.set(pin, [
        ...(seen.get(pin) ?? []),
        `packages/${directory} ${field}`,
      ]);
      if (expected !== undefined && pin !== expected)
        problems.push(
          `packages/${directory} ${field} pins ${CORE} as "${pin}", not "${expected}".`,
        );
    }
  }
  if (seen.size > 1)
    problems.push(
      `The packages pin different cores: ${[...seen]
        .map(([pin, where]) => `${where.join(', ')} "${pin}"`)
        .join('; ')}.`,
    );
  return problems;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const version = process.argv[2];
  const problems = corePinProblems(
    join(import.meta.dirname, '..', '..', 'packages'),
    version,
  );
  if (problems.length > 0) {
    for (const problem of problems) console.error(problem);
    console.error('The bump pull request for this version sets every pin.');
    process.exit(1);
  }
  console.log(
    version === undefined
      ? 'check-core-pins: every package pins the same core.'
      : `check-core-pins: every package pins core to v${version}.`,
  );
}
