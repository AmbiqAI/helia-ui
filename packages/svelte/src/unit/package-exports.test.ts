// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The entry points a site imports by path, the counterpart of the Astro
 * package's reference-browser-exports test. The export map points into
 * dist/, which only a release carries, so each entry is followed back to the
 * source svelte-package writes it from: `x.svelte` from `x.svelte`, `x.js`
 * from `x.ts`. CI's installable-package job installs the packed release and
 * checks the same entries exist in dist/.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

const root = join(import.meta.dirname, '..', '..');
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

/** The target of `subpath` under the svelte condition, `*` filled in. */
function target(subpath: string): string {
  for (const [pattern, entry] of Object.entries<Record<string, string>>(
    manifest.exports,
  )) {
    const [head, tail = ''] = pattern.split('*');
    const star = pattern.includes('*');
    if (
      star
        ? !subpath.startsWith(head!) || !subpath.endsWith(tail)
        : subpath !== pattern
    )
      continue;
    const value =
      typeof entry === 'string' ? entry : (entry.svelte ?? entry.default)!;
    return star
      ? value.replace(
          '*',
          subpath.slice(head!.length, subpath.length - tail.length),
        )
      : value;
  }
  throw new Error(`${subpath} is not exported`);
}

const fromSource = (distPath: string) =>
  join(
    root,
    distPath.replace(/^\.\/dist\//, 'src/lib/').replace(/\.js$/, '.ts'),
  );

describe('entry points', () => {
  for (const subpath of [
    './parts/ReferenceBrowser',
    './ui/ref-index',
    './parts/Landing',
    './shell',
    './markdown',
    './discoverability/vite',
    './astro',
  ]) {
    test(`${subpath} resolves to a shipped source file`, () => {
      const distPath = target(subpath);
      expect(distPath.startsWith('./dist/')).toBe(true);
      expect(existsSync(fromSource(distPath)), fromSource(distPath)).toBe(true);
    });
  }

  test('dist is what the package ships, without its tests', () => {
    expect(manifest.files).toContain('dist');
    expect(manifest.files).toContain('!dist/**/*.test.*');
  });
});
