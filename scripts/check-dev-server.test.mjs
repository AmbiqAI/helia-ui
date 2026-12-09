// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { failuresIn } from './check-dev-server.mjs';

test('a failed dependency scan is a failure even though the server still starts', () => {
  const output = [
    '(!) Failed to run dependency scan. Skipping dependency pre-bundling. Error:   Failed to scan for dependencies from entries:',
    '[PARSE_ERROR] Expected a semicolon or an implicit semicolon after a statement, but found none',
    '  VITE v8.4.2  ready in 1387 ms',
    '  ➜  Local:   http://localhost:5173/helia-ui/svelte',
  ].join('\n');
  assert.equal(failuresIn(output).length, 2);
});

test('a clean startup reports nothing', () => {
  const output = [
    '[vite] (client) Forced re-optimization of dependencies',
    '  VITE v8.4.2  ready in 1559 ms',
    '  ➜  Local:   http://localhost:5173/helia-ui/svelte',
    '200 GET /helia-ui/svelte/',
  ].join('\n');
  assert.deepEqual(failuresIn(output), []);
});
