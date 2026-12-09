// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The unit suite: the package's own logic and its components rendered on the
 * server, without SvelteKit. The compiler options are the gallery's, so a
 * component renders here as it does on a page, and the mdsvex plugin is the
 * package's own, so a markdown fixture compiles as a site's page would.
 */
/// <reference types="node" />
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vitest/config';
import { heliaMarkdown } from './src/lib/markdown/plugin.ts';

export default defineConfig({
  plugins: [
    mdsvex(heliaMarkdown()),
    svelte({
      extensions: ['.svelte', '.md'],
      compilerOptions: {
        experimental: { async: true },
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes('node_modules') ? undefined : true,
      },
    }),
  ],
  test: {
    include: ['src/unit/**/*.test.ts'],
    environment: 'node',
    testTimeout: 60_000,
  },
});
