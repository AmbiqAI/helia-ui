// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The Svelte side of discoverability. The shell's `Head` emits per-page
 * metadata; `writeDiscoverability` hands the built site to the framework-free
 * build step in `@ambiqai/helia-ui-core/discoverability` (vite.ts runs it once
 * SvelteKit has prerendered). That step's rendition logic reads MDX, and the
 * pages here are mdsvex documents, so `fromMdsvex` first puts a page back in
 * the form it reads.
 */

import { readFileSync } from 'node:fs';
import {
  resolveDiscoverability,
  splitFences,
  withoutInlineCode,
  writeDiscoverability as writeSite,
  type ResolvedDiscoverability,
  type SidebarItem,
} from '@ambiqai/helia-ui-core/discoverability';

export * from '@ambiqai/helia-ui-core/discoverability';

/* ------------------------------------------------------------------ *
 * mdsvex sources
 * ------------------------------------------------------------------ */

const SCRIPT_BLOCK = /^[ \t]*<script\b[^>]*>[\s\S]*?<\/script>[ \t]*\n?/gm;
const HTML_COMMENT = /<!--[\s\S]*?-->/g;
const SNIPPET_OPEN = /\{#snippet\s+([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\}/g;
const SNIPPET_CLOSE = /\{\/snippet\}/g;
const HTML_TAG = /\{@html\s+(['"])((?:\\.|(?!\1).)*)\1\s*\}/g;
/* PFM, the dialect mdsvex 1.x reads: `*x*` is strong and `_x_` emphasis. */
const PFM_STRONG =
  /(?<![*\w\\])\*(?=\S)((?:(?!\n\s*\n)[^*])+?)(?<=\S)\*(?![*\w])/g;
const PFM_EMPHASIS =
  /(?<![_\w\\])_(?=\S)((?:(?!\n\s*\n)[^_])+?)(?<=\S)_(?![_\w])/g;

/**
 * Puts an mdsvex page back into the MDX form the rendition logic reads.
 *
 * The pages were converted from helia-ui's MDX, and the differences are few
 * and mechanical: the imports sit in a `<script>` block rather than as ESM
 * lines, a named slot is a `{#snippet}` rather than a `<Fragment slot>`, a
 * headline that must not become a paragraph is an `{@html}` string, a comment
 * is an HTML comment, and emphasis is PFM's (`*strong*`, `_em_`) rather than
 * CommonMark's. A rendition is CommonMark, so it gets `**strong**` and `*em*`.
 * Fenced code is quoted, not authored, and is left exactly as written.
 */
const SNIPPET_LINE =
  /^[ \t]*(?:\{#snippet\s+[A-Za-z_$][\w$]*\s*\([^)]*\)\s*\}|\{\/snippet\})[ \t]*\n/gm;

export function fromMdsvex(body: string): string {
  return splitFences(body)
    .map(({ code, text }) =>
      code
        ? text
        : alignTables(
            /* A fence can quote a whole component, script block and all, so
             only the page's own script goes. */
            withoutInlineCode(text.replace(SCRIPT_BLOCK, ''), (masked) =>
              masked
                .replace(HTML_COMMENT, '')
                /* The MDX named a slot with an attribute on the element, which
                 the rendition ignores, so a snippet's own lines go with it. */
                .replace(SNIPPET_LINE, '')
                .replace(SNIPPET_OPEN, '<Fragment slot="$1">')
                .replace(SNIPPET_CLOSE, '</Fragment>')
                .replace(HTML_TAG, (_, quote: string, value: string) =>
                  value.replace(new RegExp(`\\\\${quote}`, 'g'), quote),
                )
                .replace(PFM_STRONG, '\u0001$1\u0001')
                .replace(PFM_EMPHASIS, '*$1*')
                .replace(/\u0001/g, '**')
                /* PFM reads an underscore inside a word as emphasis, so the
                 port escapes it; CommonMark never does, and the source the
                 rendition copies did not escape it. */
                .replace(/(\w)\\_(?=\w)/g, '$1_')
                /* Two parts joined in the port so Svelte renders no space
                 between them were on their own lines in the MDX, and the
                 rendition keeps that line break between their sidecars. */
                .replace(/(<\/[A-Z][\w.]*>)(?=<[A-Z])/g, '$1\n'),
            ),
          ),
    )
    .join('\n');
}

/* Prettier padded the MDX tables and the rendition copies the source, so the
   port's unpadded tables are padded the same way: each cell to its column's
   widest, the delimiter row in dashes, with the column's alignment kept. */
const TABLE_ROW = /^(\s*)\|.*\|\s*$/;
const DELIMITER_CELL = /^:?-+:?$/;

function tableCells(row: string): string[] {
  const inner = row.trim().slice(1, -1);
  const cells: string[] = [];
  let cell = '';
  for (let index = 0; index < inner.length; index += 1) {
    const char = inner[index]!;
    if (char === '\\' && inner[index + 1] === '|') {
      cell += '\\|';
      index += 1;
    } else if (char === '|') {
      cells.push(cell.trim());
      cell = '';
    } else cell += char;
  }
  cells.push(cell.trim());
  return cells;
}

const width = (text: string) => [...text].length;

function alignTables(text: string): string {
  const lines = text.split('\n');
  for (let start = 0; start < lines.length; start += 1) {
    if (
      !TABLE_ROW.test(lines[start]!) ||
      !TABLE_ROW.test(lines[start + 1] ?? '')
    )
      continue;
    const delimiter = tableCells(lines[start + 1]!);
    if (!delimiter.every((cell) => DELIMITER_CELL.test(cell))) continue;
    let end = start + 2;
    while (end < lines.length && TABLE_ROW.test(lines[end]!)) end += 1;
    const indent = TABLE_ROW.exec(lines[start]!)![1]!;
    const rows = lines.slice(start, end).map(tableCells);
    const columns = delimiter.length;
    const align = delimiter.map((cell) =>
      cell.startsWith(':') && cell.endsWith(':')
        ? 'center'
        : cell.endsWith(':')
          ? 'right'
          : cell.startsWith(':')
            ? 'left'
            : 'none',
    );
    const widths = Array.from({ length: columns }, (_, column) =>
      Math.max(
        3,
        ...rows.map((row, index) =>
          index === 1 ? 0 : width(row[column] ?? ''),
        ),
      ),
    );
    const pad = (cell: string, column: number) => {
      const room = widths[column]! - width(cell);
      if (align[column] === 'right') return ' '.repeat(room) + cell;
      if (align[column] === 'center') {
        const left = Math.floor(room / 2);
        return ' '.repeat(left) + cell + ' '.repeat(room - left);
      }
      return cell + ' '.repeat(room);
    };
    const rule = (column: number) => {
      const dashes = widths[column]!;
      switch (align[column]) {
        case 'center':
          return `:${'-'.repeat(dashes - 2)}:`;
        case 'right':
          return `${'-'.repeat(dashes - 1)}:`;
        case 'left':
          return `:${'-'.repeat(dashes - 1)}`;
        default:
          return '-'.repeat(dashes);
      }
    };
    const formatted = rows.map(
      (row, index) =>
        indent +
        '| ' +
        Array.from({ length: columns }, (_, column) =>
          index === 1 ? rule(column) : pad(row[column] ?? '', column),
        ).join(' | ') +
        ' |',
    );
    lines.splice(start, end - start, ...formatted);
    start = end - 1;
  }
  return lines.join('\n');
}

/* ------------------------------------------------------------------ *
 * The build step
 * ------------------------------------------------------------------ */

export interface DiscoverabilityOptions {
  /** The project root, for the source paths and the git history. */
  root: string;
  /** The directory of the docs pages. */
  contentDir: string;
  /** The built site. */
  outDir: string;
  /** The deploy origin, `https://example.com`. */
  site: string;
  /** The base path, `/helia-ui/svelte`. */
  base: string;
  siteTitle: string;
  siteDescription?: string;
  sidebar: readonly SidebarItem[];
  resolved?: ResolvedDiscoverability;
  /** Where a skipped sidecar is reported. */
  warn?: (message: string) => void;
}

/**
 * Writes the Markdown renditions, Open Graph cards, `llms.txt`,
 * `llms-full.txt`, `content-index.json`, `robots.txt` and the sitemap into a
 * built site, and returns how many routes it indexed. The sitemap is written
 * here because no Starlight is installing `@astrojs/sitemap`; it takes that
 * integration's shape, so the URL every page links to stays where it was.
 */
export function writeDiscoverability(options: DiscoverabilityOptions): number {
  return writeSite({
    ...options,
    resolved: options.resolved ?? resolveDiscoverability(undefined),
    readBody: fromMdsvex,
    /* Every body is MDX once `fromMdsvex` has read it. */
    mdx: () => true,
    sitemap: true,
    logo: readFileSync(
      new URL('../shell/ambiq-logo.svg', import.meta.url),
      'utf8',
    ),
  }).routes;
}
