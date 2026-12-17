// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/// <reference types="node" />
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vite';
import {
  heliaDiscoverability,
  type DiscoverabilityPluginOptions,
} from '@ambiqai/helia-ui-svelte/discoverability/vite';
import { zeroWeightScope } from '@ambiqai/helia-ui-svelte/astro';
import { heliaMarkdown } from '@ambiqai/helia-ui-svelte/markdown';
import {
  heliaCodeAssets,
  heliaDocs,
} from '@ambiqai/helia-ui-svelte/markdown/vite';
import type { SidebarItemConfig } from '@ambiqai/helia-ui-svelte/shell';
import { base, site } from './src/site/site.ts';

type SidebarItem = Awaited<
  ReturnType<DiscoverabilityPluginOptions['sidebar']>
>[number];

export default defineConfig({
  plugins: [
    tailwindcss(),
    /* The code blocks' stylesheet and copy-button script, which the root
       layout imports as `virtual:helia-code/*`. */
    heliaCodeAssets(),
    /* The docs collection src/site/content.ts reads, as
       `virtual:helia-docs`: a production build ships no draft. */
    heliaDocs(),
    /* The parts' sheets assume Astro's weightless scoping; without this a
       `<CardGrid stagger>`'s Reveal outranks the grid and renders as a block. */
    zeroWeightScope(),
    mdsvex(
      heliaMarkdown({
        /*
         * Inline math ($`x`$) and ```math fences render through KaTeX at build,
         * so a formula costs no client JavaScript; app.css loads KaTeX's
         * stylesheet.
         *
         * A ```mermaid fence also renders at build, to an inline SVG laid out
         * in a headless Chromium (Playwright's, or CHROMIUM_PATH's). A missing
         * browser fails the build rather than deploying an empty figure.
         */
        math: { renderer: 'katex' },
      }),
    ),
    sveltekit({
      /* Docs pages are mdsvex documents under src/content/docs. */
      extensions: ['.svelte', '.md'],
      compilerOptions: {
        /* Server-rendered parts (code, charts) await their highlighter during
           SSR; async components let them do it inline. */
        experimental: { async: true },
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes('node_modules') ? undefined : true,
      },
      /* No SPA fallback: `404.html` is the prerendered not-found page. */
      adapter: adapter(),
      paths: { base, relative: false },
      prerender: {
        /* The not-found page is linked from nowhere, so it is named here. */
        entries: ['*', '/404'],
        /* Each page's head links its Markdown rendition and the sitemap, which
           the discoverability step writes after prerendering. */
        handleHttpError: ({ status, path, message }) => {
          if (
            status === 404 &&
            /\/(index\.md|sitemap-index\.xml)\/?$/.test(path)
          )
            return;
          throw new Error(message);
        },
      },
    }),
    /* After sveltekit(): Markdown renditions, llms.txt, the sitemap and the
       Pagefind index the header's search reads, written over the build. */
    heliaDiscoverability({
      site,
      base,
      siteTitle: 'PRODUCT NAME',
      siteDescription: 'One line describing what the product does.',
      sidebar: async () => {
        const { shellConfig } = await import('./src/site/shell-config.ts');
        const toItem = (item: SidebarItemConfig): SidebarItem =>
          'items' in item
            ? { label: item.label, items: item.items.map(toItem) }
            : { label: item.label, link: item.href };
        return shellConfig.sidebar.map(toItem);
      },
    }),
  ],
});
