// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
  /** The site's base path, e.g. `/helia-ui` (vite.config.ts). */
  const __HELIA_BASE__: '' | `/${string}`;

  namespace App {
    // interface Error {}
    // interface Locals {}
    // interface PageData {}
    // interface PageState {}
    // interface Platform {}
  }
}

export {};

/* Expressive Code's shared assets (src/lib/markdown/vite.ts). */
