// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { failuresIn, localOrigin, requestPage } from './check-dev-server.mjs';

/** A local server answering with `handler`, closed after `use` resolves. */
async function withServer(handler, use) {
  const server = createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    return await use(`http://127.0.0.1:${server.address().port}/`);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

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

test('a page that answers is read to its status', async () => {
  const status = await withServer(
    (_request, response) => response.end('ok'),
    (url) => requestPage(url, Date.now() + 5000),
  );
  assert.equal(status, 200);
});

test('a server that never answers ends at the deadline', async () => {
  const started = Date.now();
  const status = await withServer(
    () => {},
    (url) => requestPage(url, Date.now() + 300),
  );
  assert.equal(status, 'no answer within the timeout');
  assert.ok(Date.now() - started < 3000);
});

test('a body that stalls ends at the deadline', async () => {
  const status = await withServer(
    (_request, response) => {
      response.writeHead(200);
      response.write('partial');
    },
    (url) => requestPage(url, Date.now() + 300),
  );
  assert.equal(status, 'no answer within the timeout');
});

test('a refused request is an answer, not a throw', async () => {
  const url = await withServer(
    () => {},
    async (url) => url,
  );
  const status = await requestPage(url, Date.now() + 5000);
  assert.match(String(status), /^no answer \(/);
});
