// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The byte figures on the charting-candidates page: the minified JavaScript a
 * browser loads for each candidate row, over and above what a page with no
 * chart on it loads.
 *
 * The site build folds both rows into the page's one chunk, and LayerChart
 * splits its layers into lazy chunks the page may or may not fetch, so the
 * figure cannot be read off the build output. Instead this builds three
 * throwaway pages (nothing, the d3 row, the LayerChart row), loads each in
 * Chromium and sums the JavaScript each one actually fetched. The difference
 * from the empty page is the row's cost; the Svelte runtime and the shell are
 * in all three and so count against neither.
 *
 * Run with `node scripts/measure-chart-bytes.mjs`; it builds the site, so it
 * takes as long as a build. The pages are removed afterwards.
 */
import { execSync } from 'node:child_process';
import {
  createReadStream,
  existsSync,
  mkdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import http from 'node:http';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const pages = {
  empty: '',
  d3: "import Row from '#site/islands/ChartCandidateD3.svelte';",
  layerchart:
    "import Row from '#site/islands/ChartCandidateLayerChart.svelte';",
};

const routes = Object.keys(pages).map((id) => `src/routes/measure-${id}`);
try {
  for (const [id, script] of Object.entries(pages)) {
    mkdirSync(`src/routes/measure-${id}`, { recursive: true });
    writeFileSync(
      `src/routes/measure-${id}/+page.svelte`,
      `<script lang="ts">${script}</script>\n${script ? '<Row />' : '<p>empty</p>'}\n`,
    );
  }
  execSync('npx vite build', { stdio: 'ignore' });
} finally {
  for (const route of routes) rmSync(route, { recursive: true, force: true });
}

/* The build is static and served under the site's base path. */
const server = http
  .createServer((request, response) => {
    let file = join(
      'build',
      decodeURIComponent(new URL(request.url, 'http://x').pathname).replace(
        /^\/helia-ui\/svelte/,
        '',
      ),
    );
    if (existsSync(file) && statSync(file).isDirectory())
      file = join(file, 'index.html');
    if (!existsSync(file)) return response.writeHead(404).end();
    const type = {
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.html': 'text/html',
    }[extname(file)];
    response.writeHead(200, type ? { 'content-type': type } : {});
    createReadStream(file).pipe(response);
  })
  .listen(0);
const { port } = server.address();

/* CHROMIUM_PATH points at a system Chromium where Playwright's own download
   is not installed, as in a container. */
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] }
    : {},
);
const loaded = {};
for (const id of Object.keys(pages)) {
  const page = await browser.newPage();
  const files = new Set();
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (path.endsWith('.js')) files.add(path);
  });
  await page.goto(`http://localhost:${port}/helia-ui/svelte/measure-${id}/`, {
    waitUntil: 'networkidle',
  });
  await page.waitForTimeout(500);
  loaded[id] = files;
  await page.close();
}
await browser.close();
server.close();

const size = (path) =>
  statSync(join('build', path.replace(/^\/helia-ui\/svelte/, ''))).size;
for (const id of ['d3', 'layerchart']) {
  const extra = [...loaded[id]].filter((path) => !loaded.empty.has(path));
  console.log(`${id}\t${extra.reduce((sum, path) => sum + size(path), 0)}`);
}
