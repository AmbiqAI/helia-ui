// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/* The code blocks' shared stylesheet and script, served by heliaCodeAssets()
   in vite.config.ts. */
declare module 'virtual:helia-code/styles.css';
declare module 'virtual:helia-code/client.js';

/* The docs collection, drafts left out of a production build
   (heliaDocs in @ambiqai/helia-ui-svelte/markdown/vite). */
declare module 'virtual:helia-docs' {
  export const modules: Record<string, () => Promise<unknown>>;
}
