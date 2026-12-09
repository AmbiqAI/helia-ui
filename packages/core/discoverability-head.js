// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The per-page helpers a site's head needs to point at what the build writes.
 * They live apart from ./discoverability.js because that module reads the file
 * system, and a head rendered in the browser bundle must not pull it in.
 */

export const OG_IMAGE_SIZE = /** @type {const} */ ({
  width: 1200,
  height: 630,
});

/**
 * The directory rule the build writes renditions by.
 *
 * @param {string} pathname
 */
export const markdownHref = (pathname) =>
  `${pathname.endsWith('/') ? pathname : `${pathname}/`}index.md`;

/**
 * The directory rule the build writes Open Graph cards by.
 *
 * @param {string} pathname
 */
export const ogImageHref = (pathname) =>
  `${pathname.endsWith('/') ? pathname : `${pathname}/`}og.svg`;

/**
 * JSON for a `<script>` body.
 *
 * An HTML parser looks for the end of a script element in its text, so a page
 * description holding `</script>` would end the block and leave the rest of
 * the page's own frontmatter to be parsed as markup. `<`, `>` and `&` have a
 * JSON escape that no parser can mistake, and the value they carry is
 * unchanged for anything reading the JSON. See AmbiqAI/helia-ui#136.
 *
 * @param {unknown} value
 * @returns {string}
 */
export const serializeJsonLd = (value) =>
  JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
