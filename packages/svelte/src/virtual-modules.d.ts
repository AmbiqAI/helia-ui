// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/* Expressive Code's shared assets (src/lib/markdown/vite.ts). Ambient, so a
   module declaration here names the module rather than augmenting one. */
declare module 'virtual:helia-code/styles.css';
declare module 'virtual:helia-code/client.js';

/* The docs collection, drafts left out of a production build
   (heliaDocs in @ambiqai/helia-ui-svelte/markdown/vite). */
declare module 'virtual:helia-docs' {
  export const modules: Record<string, () => Promise<unknown>>;
}
