// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Compiles a markdown page the way a site's build does, through Vite with
 * `mdsvex(heliaMarkdown(options))` and the Svelte plugin, and renders it on the
 * server. The suite's own Vite config compiles fixtures with the default
 * options; this is for the cases that turn an option on.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { mdsvex } from 'mdsvex';
import type { Component } from 'svelte';
import { createServer, type ViteDevServer } from 'vite';
import { heliaSvelteOptions } from '../lib/astro.ts';
import {
  heliaMarkdown,
  type HeliaMarkdownOptions,
} from '../lib/markdown/plugin.ts';

/* Under the package's node_modules, so the page resolves `svelte` and the
   package's components the way a page in the gallery does. */
const CACHE = join(import.meta.dirname, '..', '..', 'node_modules', '.cache');

export async function renderMarkdownPage(
  source: string,
  options: HeliaMarkdownOptions = {},
): Promise<string> {
  mkdirSync(CACHE, { recursive: true });
  const dir = mkdtempSync(join(CACHE, 'unit-'));
  const file = join(dir, 'page.md');
  writeFileSync(file, source);
  let server: ViteDevServer | undefined;
  try {
    server = await createServer({
      configFile: false,
      /* Vitest runs test files in parallel, and two servers sharing the
         package's node_modules/.vite race to rename their optimized-deps
         directory into place (ENOTEMPTY). Each server keeps its own. */
      cacheDir: join(dir, '.vite'),
      logLevel: 'silent',
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'custom',
      plugins: [
        mdsvex(heliaMarkdown(options)),
        svelte({
          configFile: false,
          extensions: ['.svelte', '.md'],
          ...heliaSvelteOptions(),
        }),
      ],
    });
    /* The page's own Svelte, not the suite's: a component rendered by another
       copy of the runtime has no component context. */
    const { render } = (await server.ssrLoadModule(
      'svelte/server',
    )) as typeof import('svelte/server');
    const module = (await server.ssrLoadModule(file)) as {
      default: Component;
    };
    return (await render(module.default)).body;
  } finally {
    await server?.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
