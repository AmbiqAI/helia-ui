// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { lostAttributes } from './verify-packaged-markup.mjs';

/** A source and a dist tree holding these files, removed after `use`. */
function withTrees(source, dist, use) {
  const root = mkdtempSync(join(tmpdir(), 'packaged-markup-'));
  const write = (base, files) => {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(root, base, path)), { recursive: true });
      writeFileSync(join(root, base, path), text);
    }
  };
  try {
    write('src', source);
    write('dist', dist);
    return use(join(root, 'dist'), join(root, 'src'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const HEAD = [
  '<script lang="ts">',
  "  const open = (type = '') => `<script${type ? ` type=\"${type}\"` : ''}>`;",
  '</script>',
].join('\n');

test('a component shipped as written passes', () => {
  const problems = withTrees(
    { 'shell/Head.svelte': HEAD },
    { 'shell/Head.svelte': HEAD },
    lostAttributes,
  );
  assert.deepEqual(problems, []);
});

test('a type svelte-package stripped from a string is reported', () => {
  const stripped = HEAD.replace(' type="${type}"', '');
  const problems = withTrees(
    { 'shell/Head.svelte': HEAD },
    { 'shell/Head.svelte': stripped },
    lostAttributes,
  );
  assert.deepEqual(problems, [
    'shell/Head.svelte: type="${type}" written 1 time(s), shipped 0.',
  ]);
});

test('a dropped lang on the component script is reported', () => {
  const problems = withTrees(
    { 'A.svelte': '<script lang="ts"></script>' },
    { 'A.svelte': '<script></script>' },
    lostAttributes,
  );
  assert.equal(problems.length, 1);
});

test('a shipped file with no source is not this check’s question', () => {
  const problems = withTrees({}, { 'Extra.svelte': '<p></p>' }, lostAttributes);
  assert.deepEqual(problems, []);
});
