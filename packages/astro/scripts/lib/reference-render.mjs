// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The reference renderer, writing Starlight MDX pages that compose this
 * package's Astro `Ref*` parts.
 *
 * Everything but the page syntax is core's (`reference/render.js`), shared
 * with the Svelte package's mdsvex renderer, so the two publish the same
 * routes, anchors and artifacts. This file is the MDX dialect and the names
 * this package has always exported, with `page.mdx` kept as the page text.
 */

import {
  renderModulePage as renderPage,
  renderReference as render,
} from '@ambiqai/helia-ui-core/reference/render';
import { escapeMdx } from '@ambiqai/helia-ui-core/reference/markdown';

export {
  REFERENCE_MODEL_SCHEMA,
  RENDER_DEFAULTS,
  ReferenceRenderError,
  buildIndex,
  buildNav,
  buildSidebar,
  canonicalJson,
  flatten,
  flattenSymbols,
  normalizeBase,
  renderLlmsFull,
  renderLlmsTxt,
  renderModuleMarkdown,
  resolveCrossRefs,
  shiftHeadings,
  slugSegment,
} from '@ambiqai/helia-ui-core/reference/render';

/** @type {import('@ambiqai/helia-ui-core/reference/render').PageDialect} */
export const MDX = Object.freeze({
  extension: 'mdx',
  imports: (names) =>
    names
      .map((name) => `import ${name} from '@ambiqai/helia-ui/astro/${name}';`)
      .join('\n'),
  escape: escapeMdx,
  indent: true,
});

const asMdx = ({ contents, ...page }) => ({ ...page, mdx: contents });

/** Render one module to an MDX page. */
export const renderModulePage = (module, context) =>
  asMdx(renderPage(module, { ...context, dialect: MDX }));

/** Render a model into MDX pages and the artifacts beside them. */
export function renderReference(model, options = {}) {
  const result = render(model, options, MDX);
  return { ...result, pages: result.pages.map(asMdx) };
}
