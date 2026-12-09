#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Serves a built `build/` under the site's base path for the route tests.
 *
 * `vite preview` is the obvious thing to point Playwright's `webServer` at,
 * and it is what a human should use. It is not what the tests use: preview
 * treats its `--port` as a hint and moves to a free one when it is busy, so
 * the suite either times out waiting on `webServer.url` or, under
 * `reuseExistingServer`, drives whatever unrelated server holds the port.
 *
 * This is a plain static server in the runner's own process tree with no
 * dependency and no lock. A busy port is an unhandled `listen` error, which
 * fails the run loudly instead of quietly testing the wrong site.
 *
 * The build is a separate step: this serves what is already in `build/` and
 * fails loudly rather than serving nothing.
 *
 *   node scripts/serve-build.mjs --port 4328 --base /helia-ui/svelte --dist build
 */

import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    port: { type: 'string', default: '4325' },
    base: { type: 'string', default: '/' },
    dist: { type: 'string', default: 'build' },
  },
});

const DIST = resolve(values.dist);
const BASE = values.base === '/' ? '' : values.base.replace(/\/+$/, '');
const PORT = Number(values.port);

if (!existsSync(DIST)) {
  console.error(
    `serve-build: no build at ${DIST}. Run \`pnpm run build\` first.`,
  );
  process.exit(1);
}

const TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

/** The file a URL path names, or null if it escapes `build/` or is missing. */
function resolveFile(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  if (BASE && !(decoded === BASE || decoded.startsWith(`${BASE}/`)))
    return null;
  const withoutBase = BASE ? decoded.slice(BASE.length) : decoded;
  const clean = normalize(withoutBase).replace(/^(\.\.[/\\])+/, '');
  const candidate = join(DIST, clean);
  if (!candidate.startsWith(DIST)) return null;

  for (const file of [
    candidate,
    join(candidate, 'index.html'),
    `${candidate}.html`,
  ]) {
    if (existsSync(file) && statSync(file).isFile()) return file;
  }
  return null;
}

createServer((req, res) => {
  const file = resolveFile(req.url ?? '/');
  if (!file) {
    const notFound = join(DIST, '404.html');
    const body = existsSync(notFound) ? createReadStream(notFound) : null;
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
    if (body) body.pipe(res);
    else res.end('Not found');
    return;
  }
  res.writeHead(200, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
  });
  createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`serve-build: ${DIST} on http://127.0.0.1:${PORT}${BASE}/`);
});
