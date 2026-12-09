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
import type { Plugin } from 'vite';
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
