// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { CORE, corePin, corePinProblems } from './check-core-pins.mjs';

/** A packages/ directory holding these manifests, removed after `use`. */
function withPackages(manifests, use) {
  const dir = mkdtempSync(join(tmpdir(), 'core-pins-'));
  try {
    for (const [name, manifest] of Object.entries(manifests)) {
      mkdirSync(join(dir, name));
      writeFileSync(join(dir, name, 'package.json'), JSON.stringify(manifest));
    }
    return use(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const pinned = (version) => ({ dependencies: { [CORE]: corePin(version) } });

test('every package on the tag passes', () => {
  const problems = withPackages(
    { core: {}, astro: pinned('1.2.0'), svelte: pinned('1.2.0'), parity: {} },
    (dir) => corePinProblems(dir, '1.2.0'),
  );
  assert.deepEqual(problems, []);
});

test('one package on the tag does not vouch for the other', () => {
  for (const [astro, svelte, stale] of [
    ['1.2.0', '1.1.0', 'svelte'],
    ['1.1.0', '1.2.0', 'astro'],
  ]) {
    const problems = withPackages(
      { core: {}, astro: pinned(astro), svelte: pinned(svelte) },
      (dir) => corePinProblems(dir, '1.2.0'),
    );
    assert.match(problems[0], new RegExp(`^packages/${stale} `));
    assert.match(problems.at(-1), /^The packages pin different cores/);
  }
});

test('a framework package that names no core fails', () => {
  const problems = withPackages(
    { core: {}, astro: pinned('1.2.0'), svelte: {} },
    (dir) => corePinProblems(dir, '1.2.0'),
  );
  assert.deepEqual(problems, [`packages/svelte does not depend on ${CORE}.`]);
});

test('a missing framework package fails', () => {
  const problems = withPackages({ core: {}, astro: pinned('1.2.0') }, (dir) =>
    corePinProblems(dir, '1.2.0'),
  );
  assert.deepEqual(problems, ['packages/svelte has no package.json.']);
});

test('a stale peer pin fails beside a right dependency pin', () => {
  const problems = withPackages(
    {
      astro: {
        ...pinned('1.2.0'),
        peerDependencies: { [CORE]: corePin('1.1.0') },
      },
      svelte: pinned('1.2.0'),
    },
    (dir) => corePinProblems(dir, '1.2.0'),
  );
  assert.match(problems[0], /^packages\/astro peerDependencies /);
  assert.match(problems.at(-1), /^The packages pin different cores/);
});

test('without a version, two packages on different tags still fail', () => {
  const problems = withPackages(
    { astro: pinned('1.2.0'), svelte: pinned('1.1.0') },
    (dir) => corePinProblems(dir),
  );
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^The packages pin different cores/);
});

test('without a version, the same pin anywhere passes', () => {
  const problems = withPackages(
    { astro: pinned('1.1.0'), svelte: pinned('1.1.0') },
    (dir) => corePinProblems(dir),
  );
  assert.deepEqual(problems, []);
});

/* So a pull request that moves one package's pin and not the other fails
   here, long before a release is attempted. */
test('this repository pins one core in every package', () => {
  const packages = join(import.meta.dirname, '..', '..', 'packages');
  assert.deepEqual(corePinProblems(packages), []);
});
