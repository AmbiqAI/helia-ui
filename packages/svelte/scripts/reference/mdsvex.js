// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The reference renderer's mdsvex dialect: pages that compose this package's
 * Svelte `Ref*` parts, in the shape the Astro package's MDX pages have.
 *
 * Everything but the page syntax is core's (`reference/render.js`), so a
 * Svelte site publishes the same routes, anchors and artifacts a Starlight
 * site does from the same dump. JavaScript rather than TypeScript: the bins
 * run this from node_modules, where Node will not strip types.
 */

import {
  hrefLink,
  renderReference as render,
} from '@ambiqai/helia-ui-core/reference/render';
import { isElementName } from '@ambiqai/helia-ui-core/reference/markdown';

/**
 * Markdown prose made safe for an mdsvex page. The renderer hands it only
 * text outside code spans and fences, which mdsvex escapes itself.
 *
 * Svelte reads `{` as an expression wherever it appears in markup, which is
 * everything outside code in an mdsvex page, so a brace that meant itself is
 * written as its character reference. A `<` that does not open an element or
 * a component is an angle bracket in prose -- `<prefix>`, `<N>` -- and Svelte
 * would read it as a tag that never closes. Unlike MDX, a capitalized name is
 * escaped too: a generated page imports only the `Ref*` parts, so `<T>` in a
 * docstring is a type parameter, never a component.
 *
 * @param {string} text
 * @returns {string}
 */
export function escapeSvelte(text) {
  return text
    .replace(/\{/g, '&#123;')
    .replace(/\}/g, '&#125;')
    .replace(/<(\/?)([A-Za-z][\w.-]*)?/g, (m, slash, name) =>
      name && /^[a-z]/.test(name) && isElementName(name)
        ? m
        : `&lt;${slash}${name ?? ''}`,
    );
}

/** Where a site imports the parts from: this package, as a site installs it. */
export const PARTS = '@ambiqai/helia-ui-svelte/parts';

/**
 * An mdsvex dialect importing the parts from `parts`.
 *
 * The bins use the package path. The gallery, which is this package, passes
 * its own source path, since its pages build before the package does.
 *
 * @param {{ parts?: string }} [options]
 * @returns {import('@ambiqai/helia-ui-core/reference/render').PageDialect}
 */
export function mdsvexDialect({ parts = PARTS } = {}) {
  /* An extension only where the specifier is a path: the package's export
     map adds `.svelte` itself, and a source path has no map to do it. */
  const file = (name) =>
    parts === PARTS ? `${parts}/${name}` : `${parts}/${name}.svelte`;
  return Object.freeze({
    extension: 'md',
    imports: (names) =>
      [
        '<script>',
        ...names.map((name) => `  import ${name} from '${file(name)}';`),
        '</script>',
      ].join('\n'),
    escape: escapeSvelte,
    /* mdsvex reads four leading spaces as a code block, and a member's body
       would reach that two levels down; MDX does not, so only it indents. */
    indent: false,
  });
}

export const MDSVEX = mdsvexDialect();

/**
 * The command-line target the `helia-ui-svelte-*` bins run with: mdsvex
 * pages, and a sidebar fragment in the shell's `{ label, href }` links.
 *
 * @param {{ parts?: string }} [options]
 */
export const svelteTarget = (options) => ({
  prefix: 'helia-ui-svelte',
  sidebar: 'shell',
  dialect: options ? mdsvexDialect(options) : MDSVEX,
  sidebarLink: hrefLink,
});

/**
 * Render a model into mdsvex pages and the artifacts beside them.
 *
 * @param {object} model A reference model.
 * @param {object} [options] Rendering options; see core's `RENDER_DEFAULTS`.
 * @param {{ parts?: string }} [dialect]
 */
export const renderReference = (model, options = {}, dialect) =>
  render(model, options, dialect ? mdsvexDialect(dialect) : MDSVEX);
