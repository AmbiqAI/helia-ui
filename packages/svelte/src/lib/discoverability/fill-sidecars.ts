// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Fills the rendition sidecars a part could not state while rendering.
 *
 * The Astro parts read their own rendered children back as HTML and wrote the
 * sidecar from that text. A Svelte snippet cannot be read back during SSR, so
 * `Button` and `CardHeader` write an empty sidecar when their label comes as
 * children rather than as the `label` string. Once the pages are prerendered
 * the label is plain HTML again, so this pass reads it from the page and writes
 * the same Markdown the Astro part would have: `[label](href)` for a button,
 * `- [title](href)` for a card, and `- [title](href): description` for a link
 * card whose description came as children. A sidecar that is already filled is left alone,
 * as is one with no label to read (the original writes those empty too).
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  RENDITION_ATTRIBUTE,
  escapeRendition,
  inlineLink,
  linkItem,
  renditionText,
} from '@ambiqai/helia-ui-core/rendition';

const empty = (kind: string) =>
  `<script type="text/markdown" ${RENDITION_ATTRIBUTE}="${kind}" data-pagefind-ignore></script>`;
const filled = (kind: string, markdown: string) =>
  `<script type="text/markdown" ${RENDITION_ATTRIBUTE}="${kind}" data-pagefind-ignore>` +
  `${escapeRendition(markdown)}</script>`;

const EMPTY_BUTTON = empty('button');
const EMPTY_CARD = empty('card');
const EMPTY_LINK_CARD = empty('link-card');

/* Svelte's hydration markers are comments, which `renditionText` would read as
   text because its tag pattern only knows elements. */
const text = (html: string) =>
  renditionText(html.replace(/<!--[\s\S]*?-->/g, ''));

const hrefOf = (tag: string): string | null => {
  const match = /\shref="([^"]*)"/.exec(tag);
  return match ? renditionText(match[1]!) : null;
};

/** One page's HTML with its empty button and card sidecars filled. */
export function fillSidecars(html: string): string {
  let out = html;

  if (out.includes(EMPTY_BUTTON)) {
    /* A button's sidecar sits inside its own anchor, and a button holds no
       other anchor, so the nearest `</a>` closes the one it is in. */
    out = out.replace(
      /(<a\b[^>]*\bclass="helia-button\b[^>]*>)([\s\S]*?)<\/a>/g,
      (whole, open: string, inner: string) => {
        if (!inner.includes(EMPTY_BUTTON)) return whole;
        const href = hrefOf(open);
        const label = text(inner.replace(EMPTY_BUTTON, ''));
        if (href === null || label === '') return whole;
        return `${open}${inner.replace(EMPTY_BUTTON, filled('button', inlineLink(label, href)))}</a>`;
      },
    );
  }

  /* A card's sidecar comes after its header's title link, and a link card's
     after its content as well, so each is read from the nearest ones before. */
  out = fillAfter(out, EMPTY_CARD, (before) => {
    const link = lastTitleLink(before);
    return link ? filled('card', linkItem(link.title, link.href)) : null;
  });
  out = fillAfter(out, EMPTY_LINK_CARD, (before) => {
    const link = lastTitleLink(before);
    if (!link) return null;
    const content = before.lastIndexOf('<div class="helia-card-content');
    const description = content > link.end ? text(before.slice(content)) : '';
    return filled('link-card', linkItem(link.title, link.href, description));
  });

  return out;
}

const TITLE_LINK =
  /<a\b[^>]*\bclass="helia-card-header__link"[^>]*>([\s\S]*?)<\/a>/g;

function lastTitleLink(html: string) {
  let last: RegExpExecArray | null = null;
  for (const match of html.matchAll(TITLE_LINK))
    last = match as RegExpExecArray;
  if (!last) return null;
  const href = hrefOf(last[0]);
  const title = text(last[1]!);
  return href === null || title === ''
    ? null
    : { href, title, end: last.index + last[0].length };
}

/** Replaces each `marker` with what `fill` reads from the page before it. */
function fillAfter(
  html: string,
  marker: string,
  fill: (before: string) => string | null,
): string {
  let at = html.indexOf(marker);
  if (at === -1) return html;
  let result = '';
  let from = 0;
  while (at !== -1) {
    result += html.slice(from, at) + (fill(html.slice(0, at)) ?? marker);
    from = at + marker.length;
    at = html.indexOf(marker, from);
  }
  return result + html.slice(from);
}

/** Fills every prerendered page under `outDir`. Returns how many changed. */
export function fillSidecarsIn(outDir: string): number {
  let changed = 0;
  const walk = (directory: string) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith('.html')) {
        const html = readFileSync(path, 'utf8');
        const next = fillSidecars(html);
        if (next !== html) {
          writeFileSync(path, next);
          changed += 1;
        }
      }
    }
  };
  walk(outDir);
  return changed;
}
