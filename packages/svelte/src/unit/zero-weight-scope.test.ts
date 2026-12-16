// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * `zeroWeightScope()` gives Svelte's scoping class the weight Astro's has,
 * which the parts' sheets were written against. A site that compiles the
 * parts without it gets a layout that differs from the Astro one with no
 * error: a `<CardGrid stagger>` renders as a block. So the plugin's transform
 * is asserted here, and so is every config this repository ships that
 * compiles the parts registering it.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { zeroWeightScope } from '../lib/astro.ts';

const root = join(import.meta.dirname, '..', '..');

function transform(code: string, id: string): string | undefined {
  const hook = zeroWeightScope().transform as (
    code: string,
    id: string,
  ) => { code: string } | undefined;
  return hook(code, id)?.code;
}

describe('zeroWeightScope', () => {
  const style = '.helia-reveal.svelte-abc123 { display: block; }';

  test('wraps the scoping class of a site component in :where()', () => {
    expect(
      transform(style, '/site/src/A.svelte?svelte&type=style&lang.css'),
    ).toBe('.helia-reveal:where(.svelte-abc123) { display: block; }');
  });

  test('wraps the package’s own components when installed', () => {
    expect(
      transform(
        style,
        '/site/node_modules/@ambiqai/helia-ui-svelte/dist/parts/Reveal.svelte?svelte&type=style&lang.css',
      ),
    ).toContain(':where(.svelte-abc123)');
  });

  test('leaves another library’s sheets and non-style modules alone', () => {
    expect(
      transform(
        style,
        '/site/node_modules/layerchart/dist/Chart.svelte?svelte&type=style&lang.css',
      ),
    ).toBeUndefined();
    expect(transform(style, '/site/src/A.svelte')).toBeUndefined();
  });

  test('does not wrap a class twice', () => {
    expect(
      transform(
        '.a:where(.svelte-abc123) { color: red; }',
        '/site/src/A.svelte?svelte&type=style&lang.css',
      ),
    ).toBe('.a:where(.svelte-abc123) { color: red; }');
  });
});

describe('every config that compiles the parts registers zeroWeightScope', () => {
  test.each([
    'vite.config.ts',
    'templates/product-docs/vite.config.ts',
    'templates/product-docs-astro/astro.config.mjs',
  ])('%s', (path) => {
    const source = readFileSync(join(root, path), 'utf8');
    expect(source).toMatch(/import\s*\{[^}]*\bzeroWeightScope\b[^}]*\}\s*from/);
    expect(source).toMatch(/plugins:\s*\[[^\]]*\bzeroWeightScope\(\)/);
  });
});
