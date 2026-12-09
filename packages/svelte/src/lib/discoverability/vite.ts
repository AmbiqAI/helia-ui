// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The build half of discoverability, as a Vite plugin: once SvelteKit has
 * prerendered every page, write the renditions, cards, llms files and sitemap
 * beside them, then build the Pagefind index over the result. Starlight ran
 * these as its `astro:build:done` hooks; SvelteKit prerenders inside its own
 * `buildApp`, so this runs in a `buildApp` ordered after it.
 */
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

import {
  writeDiscoverability,
  type DiscoverabilityOptions,
} from './discoverability.ts';
import { fillSidecarsIn } from './fill-sidecars.ts';

export interface DiscoverabilityPluginOptions extends Omit<
  DiscoverabilityOptions,
  'root' | 'contentDir' | 'outDir' | 'sidebar'
> {
  /** The docs pages, relative to the project root. */
  contentDir?: string;
  /** The adapter's output, relative to the project root. */
  outDir?: string;
  /** Read when the build is done, so a config that needs build-time globals can set them first. */
  sidebar: () => Promise<DiscoverabilityOptions['sidebar']>;
  /** Builds the Pagefind index. Default `true`. */
  search?: boolean;
}

export function heliaDiscoverability(
  options: DiscoverabilityPluginOptions,
): Plugin {
  let root = process.cwd();
  return {
    name: 'helia:discoverability',
    apply: 'build',
    configResolved(config) {
      root = config.root;
    },
    buildApp: {
      order: 'post',
      async handler() {
        const outDir = resolve(root, options.outDir ?? 'build');
        /* The renditions are read from the sidecars, so they are filled first. */
        const filled = fillSidecarsIn(outDir);
        console.info(
          `discoverability: filled rendition sidecars on ${filled} pages.`,
        );
        const routes = writeDiscoverability({
          ...options,
          root,
          contentDir: resolve(root, options.contentDir ?? 'src/content/docs'),
          outDir,
          sidebar: await options.sidebar(),
        });
        console.info(
          `discoverability: ${routes} routes indexed, markdown renditions written.`,
        );
        if (options.search !== false) await buildSearchIndex(outDir);
      },
    },
  };
}

/** Starlight's Pagefind step: index every page's `data-pagefind-body`. */
async function buildSearchIndex(outDir: string) {
  const pagefind = await import('pagefind');
  const check = <T extends { errors: string[] }>(
    response: T | undefined,
  ): T => {
    if (!response || response.errors.length > 0)
      throw new Error(
        `Pagefind failed: ${response?.errors.join('; ') ?? 'no response'}`,
      );
    return response;
  };
  try {
    const { index } = check(await pagefind.createIndex());
    if (!index) throw new Error('Pagefind returned no index.');
    const { page_count } = check(await index.addDirectory({ path: outDir }));
    check(await index.writeFiles({ outputPath: resolve(outDir, 'pagefind') }));
    console.info(`pagefind: ${page_count} pages indexed.`);
  } finally {
    await pagefind.close();
  }
}
