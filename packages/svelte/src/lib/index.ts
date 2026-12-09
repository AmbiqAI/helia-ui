// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Package entry. Re-export Svelte components here as they are ported:
 *
 * - parts/  the Astro parts (helia-ui/astro/*.astro)
 * - ui/     the shadcn-derived components (helia-ui/react/*.tsx)
 * - shell/  the site chrome the Starlight plugin supplied (helia-ui/starlight/)
 *
 * The CSS layers live in styles/ and the framework-free models sit beside
 * this file, carried over from helia-ui unchanged.
 */

export * from './parts/index.js';
