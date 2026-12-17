// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/* The types of `mdsvex.js`, for the unit suite, which is TypeScript. Written
   by hand: the module is JavaScript so the bins run it from node_modules, and
   its surface is this small. */

export interface PageDialect {
  extension: string;
  imports(names: readonly string[]): string;
  escape(prose: string): string;
  indent: boolean;
}

export interface RenderedPage {
  path: string;
  route: string;
  artifact: string;
  contents: string;
  anchors: string[];
  warnings: string[];
}

export interface RenderedReference {
  pages: RenderedPage[];
  artifacts: { path: string; contents: string }[];
  sidebar: { label: string; items: object[] };
  nav: object[];
  options: Record<string, unknown>;
  warnings: string[];
}

export function escapeSvelte(text: string): string;
export const PARTS: string;
export function mdsvexDialect(options?: { parts?: string }): PageDialect;
export const MDSVEX: PageDialect;
export function svelteTarget(options?: { parts?: string }): {
  prefix: string;
  sidebar: string;
  dialect: PageDialect;
  sidebarLink: (label: string, route: { slug: string; page: string }) => object;
};
export function renderReference(
  model: object,
  options?: Record<string, unknown>,
  dialect?: { parts?: string },
): RenderedReference;
