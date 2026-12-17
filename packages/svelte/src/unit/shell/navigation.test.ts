// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The route's navigation, as the shell resolves it: the Svelte counterpart of
 * the Astro package's sections-route test, which drives the Starlight route
 * middleware. Section matching itself is core's and is asserted there; these
 * assert what the shell does with the match, and that `shellHandle` puts the
 * frame's attributes on `<html>` during a server render.
 */
import { describe, expect, test } from 'vitest';
import type { ShellConfig } from '../../lib/shell/config.ts';
import {
  shellHandle,
  HTML_ATTRIBUTES_MARKER,
} from '../../lib/shell/html-attributes.ts';
import {
  flattenSidebar,
  resolveNav,
  resolveToc,
} from '../../lib/shell/navigation.ts';

const config = (overrides: Partial<ShellConfig> = {}): ShellConfig => ({
  title: 'Site',
  base: '/site',
  footer: { links: [] },
  sidebar: [],
  sections: [
    { label: 'Home', href: '/site/', sidebar: false },
    {
      label: 'Guide',
      href: '/site/guide/',
      sidebar: [
        { label: 'Start', href: '/site/guide/' },
        { label: 'Next', href: '/site/guide/next/' },
      ],
    },
    {
      label: 'API',
      href: '/site/api/',
      sidebar: [{ label: 'Index', href: '/site/api/' }],
    },
  ],
  ...overrides,
});

const doc = { title: 'Page' };

describe('sections', () => {
  for (const header of [undefined, { links: [] }]) {
    test(`a sidebar-free home keeps the section navigation, header ${Boolean(header)}`, () => {
      const nav = resolveNav(config({ header }), '/site/', doc);
      /* With the shared header the section links are in the header, so the
         frame drops the column; without one the narrow menu still needs it. */
      expect(nav.hasSidebar).toBe(!header);
      expect(nav.sidebar).toEqual([]);
      expect(nav.sectionNav).toHaveLength(3);
      expect(nav.section?.label).toBe('Home');
    });
  }

  test("a section's pages are the sidebar inside it", () => {
    const nav = resolveNav(config(), '/site/guide/next/', doc);
    expect(nav.section?.label).toBe('Guide');
    expect(nav.hasSidebar).toBe(true);
    expect(flattenSidebar(nav.sidebar).map((link) => link.label)).toEqual([
      'Start',
      'Next',
    ]);
    const groups = nav.sectionNav!.filter((entry) => entry.type === 'group');
    expect(groups.map((group) => [group.label, group.collapsed])).toEqual([
      ['Guide', false],
      ['API', true],
    ]);
  });

  test('pagination reads the whole sidebar, across sections', () => {
    const nav = resolveNav(config(), '/site/guide/next/', doc);
    expect(nav.prev?.label).toBe('Start');
    expect(nav.next?.label).toBe('Index');
  });

  test('a page outside every section keeps the site sidebar', () => {
    const nav = resolveNav(
      config({ sidebar: [{ label: 'About', href: '/site/about/' }] }),
      '/site/about/',
      doc,
    );
    expect(nav.section).toBeUndefined();
    expect(nav.sectionNav).toBeNull();
    expect(flattenSidebar(nav.sidebar).map((link) => link.label)).toEqual([
      'About',
    ]);
  });

  test('a splash page has no sidebar unless the site keeps it', () => {
    const splash = { ...doc, template: 'splash' as const };
    expect(resolveNav(config(), '/site/guide/', splash).hasSidebar).toBe(false);
    expect(
      resolveNav(config({ sidebarMode: 'always' }), '/site/guide/', splash)
        .hasSidebar,
    ).toBe(true);
  });

  test('the sidebar hash changes with the sidebar and only with it', () => {
    const one = resolveNav(config(), '/site/guide/', doc).hash;
    expect(resolveNav(config(), '/site/guide/next/', doc).hash).toBe(one);
    expect(resolveNav(config(), '/site/api/', doc).hash).not.toBe(one);
  });
});

describe('table of contents', () => {
  const headings = [
    { depth: 2, slug: 'a', text: 'A' },
    { depth: 3, slug: 'a1', text: 'A1' },
    { depth: 4, slug: 'a1x', text: 'deep' },
    { depth: 2, slug: 'b', text: 'B' },
  ];

  test('levels 2 and 3, nested, with an overview first', () => {
    const toc = resolveToc({ ...doc, headings })!;
    expect(toc.items.map((item) => item.slug)).toEqual(['_top', 'a', 'b']);
    expect(toc.items[1]!.children.map((item) => item.slug)).toEqual(['a1']);
  });

  test('none on a splash page or when the page turns it off', () => {
    expect(
      resolveToc({ ...doc, template: 'splash', headings }),
    ).toBeUndefined();
    expect(
      resolveToc({ ...doc, tableOfContents: false, headings }),
    ).toBeUndefined();
  });
});

describe('shellHandle', () => {
  const run = async (html: string) => {
    let out = '';
    await shellHandle({
      event: {} as never,
      resolve: (async (
        _event: unknown,
        options?: {
          transformPageChunk?: (input: {
            html: string;
            done: boolean;
          }) => string;
        },
      ) => {
        out = options!.transformPageChunk!({ html, done: true });
        return new Response(out);
      }) as never,
    });
    return out;
  };

  test("copies the shell's marker onto <html> and leaves the marker", async () => {
    const marker = `<meta name="${HTML_ATTRIBUTES_MARKER}" content="data-has-toc data-has-sidebar">`;
    const html = `<html lang="en"><head>${marker}</head><body></body></html>`;
    expect(await run(html)).toBe(
      `<html lang="en" data-has-toc data-has-sidebar><head>${marker}</head><body></body></html>`,
    );
  });

  test('an empty marker adds nothing and no marker changes nothing', async () => {
    const empty = `<html><head><meta name="${HTML_ATTRIBUTES_MARKER}" content="" /></head></html>`;
    expect(await run(empty)).toBe(empty);
    expect(await run('<html><head></head></html>')).toBe(
      '<html><head></head></html>',
    );
  });
});
