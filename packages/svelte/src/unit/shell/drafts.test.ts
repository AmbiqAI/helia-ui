// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * A `draft: true` page is served in dev and left out of a production build,
 * as Starlight does, and is never put in the search index. The gallery and
 * the product-docs template both list their routes through `isPublished`.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { isPublished, isSearchable } from '../../lib/shell/drafts.ts';

const root = join(import.meta.dirname, '..', '..', '..');

describe('isPublished', () => {
  test('a draft is left out of a production build', () => {
    expect(isPublished({ draft: true }, true)).toBe(false);
  });

  test('a draft is served in dev', () => {
    expect(isPublished({ draft: true }, false)).toBe(true);
  });

  test('a page that is not a draft is always served', () => {
    expect(isPublished({}, true)).toBe(true);
    expect(isPublished({ draft: false }, true)).toBe(true);
    expect(isPublished(undefined, true)).toBe(true);
  });
});

describe('isSearchable', () => {
  test('a draft stays out of search even where it is served', () => {
    expect(isSearchable({ draft: true })).toBe(false);
  });

  test('pagefind: false keeps a page out', () => {
    expect(isSearchable({ pagefind: false })).toBe(false);
  });

  test('any other page is indexed', () => {
    expect(isSearchable({})).toBe(true);
  });
});

describe.each(['src', 'templates/product-docs/src'])(
  '%s lists its routes through isPublished',
  (dir) => {
    const content = readFileSync(join(root, dir, 'site/content.ts'), 'utf8');
    const route = readFileSync(
      join(root, dir, 'routes/[...slug]/+page.ts'),
      'utf8',
    );

    test('loadDoc answers nothing for an unpublished page', () => {
      expect(content).toMatch(
        /if \(!isPublished\(module\.metadata\)\) return undefined;/,
      );
    });

    test('the collection comes from heliaDocs, which bundles no draft', () => {
      expect(content).toMatch(/from 'virtual:helia-docs'/);
      expect(content).not.toMatch(/import\.meta\.glob/);
    });

    test('the prerendered entries are the published slugs', () => {
      expect(route).toMatch(/entries[^=]*=\s*async[\s\S]*publishedSlugs\(\)/);
      expect(route).not.toMatch(/docs\.keys\(\)/);
    });
  },
);
