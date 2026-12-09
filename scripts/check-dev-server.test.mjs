// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { failuresIn, localOrigin } from './check-dev-server.mjs';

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

/* As CI prints them, where FORCE_COLOR is set. */
const ESC = '\u001b';
const vite = `  ${ESC}[32m➜${ESC}[39m  ${ESC}[1mLocal${ESC}[22m:   ${ESC}[36mhttp://localhost:${ESC}[1m5173${ESC}[22m/helia-ui/svelte${ESC}[39m`;
const astro = `${ESC}[2m┃${ESC}[22m Local    ${ESC}[36mhttp://localhost:4321/helia-ui${ESC}[39m`;

test('the origin is found in colored output from Vite and from Astro', () => {
  assert.equal(localOrigin(vite), 'http://localhost:5173');
  assert.equal(localOrigin(astro), 'http://localhost:4321');
});

test('a colored failure line is still a failure', () => {
  const output = `${ESC}[31m[PARSE_ERROR]${ESC}[39m Expected a semicolon\n${vite}`;
  assert.equal(failuresIn(output).length, 1);
});
