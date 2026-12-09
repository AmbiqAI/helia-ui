// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * What a compiled page carries for the shell, apart from plugin.ts so a page
 * loader can read it without pulling the build-time pipeline into the client.
 */

/** The name the helia bundle's plugin data is kept under. */
export const PLUGIN_NAME = 'helia-markdown';

/** One heading, as Starlight's `headings` lists it. */
export interface MarkdownHeading {
  depth: number;
  slug: string;
  text: string;
}
