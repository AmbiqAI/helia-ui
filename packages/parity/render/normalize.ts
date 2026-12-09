// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Server HTML from two renderers, reduced to what a reader or a stylesheet can
 * tell apart: the element tree, its classes, its ARIA and data attributes, and
 * its text. What only one renderer's machinery writes goes: comments (Svelte's
 * hydration markers), scoping classes (`svelte-*`, `astro-*`), Astro's own
 * `data-astro-*`, and whitespace between elements. Generated ids are numbered
 * by first appearance, so `aria-labelledby` still has to point at the element
 * it pointed at. Astro writes a `true` data attribute as `="true"` where
 * Svelte writes it bare, and a selector or script reading either reads
 * presence, so the two are one. The container API also writes a part's
 * bundled `<script>` inline, which a built page hoists out of the part.
 */
import { parseFragment } from 'parse5';
import type { DefaultTreeAdapterMap } from 'parse5';
import type { Ignore } from '../allowlist.ts';

type Node = DefaultTreeAdapterMap['childNode'];
type Parent = DefaultTreeAdapterMap['parentNode'];

const SCOPING = /^(?:svelte|astro)-[a-z0-9]+$/;
const ID_REFS = new Set([
  'id',
  'for',
  'aria-labelledby',
  'aria-describedby',
  'aria-controls',
  'aria-owns',
  'aria-activedescendant',
]);
/* Elements that are a renderer's plumbing, not the part's markup. */
const UNWRAP = new Set(['astro-island', 'astro-slot', 'astro-static-slot']);

/* `tag` or `tag[attribute]`, the forms an allowlist entry uses. */
function matches(
  element: DefaultTreeAdapterMap['element'],
  selector: string,
): boolean {
  const [, tag, attribute] = /^([a-z0-9-]+)(?:\[([a-z0-9-]+)\])?$/.exec(
    selector,
  ) ?? [, selector];
  return (
    element.tagName === tag &&
    (!attribute || element.attrs.some(({ name }) => name === attribute))
  );
}

export function normalizeHtml(html: string, ignore: Ignore = {}): string {
  const fragment = parseFragment(html.trim());
  const ids = new Map<string, string>();
  const idFor = (value: string) =>
    value
      .split(/\s+/)
      .filter(Boolean)
      .map((one) => {
        if (!ids.has(one)) ids.set(one, `id${ids.size + 1}`);
        return ids.get(one)!;
      })
      .join(' ');
  const out: string[] = [];
  const walk = (parent: Parent, depth: number) => {
    for (const node of parent.childNodes as Node[]) {
      if (node.nodeName === '#comment') continue;
      if (node.nodeName === '#text') {
        const text = (node as DefaultTreeAdapterMap['textNode']).value
          .replace(/\s+/g, ' ')
          .trim();
        if (text) out.push(`${'  '.repeat(depth)}"${text}"`);
        continue;
      }
      const element = node as DefaultTreeAdapterMap['element'];
      if (
        element.tagName === 'script' &&
        element.attrs.some(
          ({ name, value }) =>
            name === 'src' && /[?&]astro&type=script/.test(value),
        )
      )
        continue;
      if (ignore.elements?.some((selector) => matches(element, selector)))
        continue;
      if (UNWRAP.has(element.tagName)) {
        walk(element, depth);
        continue;
      }
      const attributes = element.attrs
        .filter(
          ({ name }) =>
            !name.startsWith('data-astro-') &&
            name !== 'data-svelte-h' &&
            !ignore.attributes?.includes(name),
        )
        .map(({ name, value }) => {
          if (name === 'class')
            value = value
              .split(/\s+/)
              .filter(
                (token) =>
                  token &&
                  !SCOPING.test(token) &&
                  !ignore.classes?.includes(token),
              )
              .sort()
              .join(' ');
          else if (ID_REFS.has(name)) value = idFor(value);
          else if (name.startsWith('data-') && value === 'true') value = '';
          else if (name === 'style')
            value = value
              .split(';')
              .map((rule) => rule.trim().replace(/\s*:\s*/, ':'))
              .filter(Boolean)
              .join(';');
          return [name, value] as const;
        })
        .filter(([name, value]) => !(name === 'class' && !value))
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, value]) => (value === '' ? name : `${name}="${value}"`));
      out.push(
        `${'  '.repeat(depth)}<${element.tagName}${attributes.length ? ' ' + attributes.join(' ') : ''}>`,
      );
      const content =
        element.tagName === 'template'
          ? (element as unknown as { content: Parent }).content
          : element;
      walk(content, depth + 1);
    }
  };
  walk(fragment, 0);
  return out.join('\n');
}
