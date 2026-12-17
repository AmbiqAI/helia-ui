// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Expressive Code's page-wide assets, as Vite virtual modules.
 *
 * Every rendered block shares one base stylesheet and the copy-button script.
 * Astro's integration injected both on every page; here a layout imports them:
 *
 *   import 'virtual:helia-code/styles.css';
 *   import 'virtual:helia-code/client.js';
 *
 * They come from the same engine the markdown compiler renders with, so the
 * styles always match the markup, and nothing is generated into the tree.
 */
import { relative, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { draftSources } from '@ambiqai/helia-ui-core/discoverability';
import { codeAssets } from './expressive-code.ts';

const STYLES = 'virtual:helia-code/styles.css';
const CLIENT = 'virtual:helia-code/client.js';

export function heliaCodeAssets(): Plugin {
  return {
    name: 'helia-code-assets',
    resolveId(id) {
      if (id === STYLES || id === CLIENT) return `\0${id}`;
    },
    async load(id) {
      if (id === `\0${STYLES}`) return (await codeAssets()).css;
      if (id === `\0${CLIENT}`) return (await codeAssets()).js.join('\n');
    },
  };
}

const DOCS = 'virtual:helia-docs';

export interface HeliaDocsOptions {
  /** The docs pages, relative to the project root. */
  dir?: string;
}

/**
 * The docs collection as a virtual module: `modules` is the lazy glob of
 * every page under `dir`, the shape `import.meta.glob` returns.
 *
 *   import { modules } from 'virtual:helia-docs';
 *
 * A production build leaves each `draft: true` page out of the glob, so its
 * compiled module never becomes a chunk. Leaving the route out is not
 * enough: a lazy glob still bundles every page it matches, and a draft's
 * chunk could then be fetched from the deploy by name. The dev server keeps
 * them, as Starlight's does.
 */
export function heliaDocs(options: HeliaDocsOptions = {}): Plugin {
  const dir = (options.dir ?? 'src/content/docs').replace(/^\/+|\/+$/g, '');
  let root = process.cwd();
  let build = false;
  return {
    name: 'helia-docs',
    configResolved(config) {
      root = config.root;
      build = config.command === 'build';
    },
    resolveId(id) {
      if (id === DOCS) return `\0${DOCS}`;
    },
    load(id) {
      if (id !== `\0${DOCS}`) return;
      const content = resolve(root, dir);
      const drafts = build
        ? draftSources(content)
            .filter((path) => path.endsWith('.md'))
            .map(
              (path) =>
                `!/${dir}/${relative(content, path).split('\\').join('/')}`,
            )
        : [];
      return `export const modules = import.meta.glob(${JSON.stringify([
        `/${dir}/**/*.md`,
        ...drafts,
      ])});\n`;
    },
  };
}
