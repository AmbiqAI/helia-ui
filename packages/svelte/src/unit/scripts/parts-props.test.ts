// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The Svelte part contracts page is generated, and the generator works from
 * where it sits: it reads the parts and their packaged types beside it and
 * writes the page beside it, whatever directory it is run from and whatever
 * else lives around it. The counterpart of the Astro package's
 * astro-props-isolation test. It also proves the committed page is what the
 * generator writes from the parts as they stand.
 */
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';

const source = resolve(import.meta.dirname, '..', '..', '..');
const PAGE = 'src/content/docs/reference/svelte-parts.md';

test('parts-props ignores neighboring documents and reproduces the page', () => {
  const root = mkdtempSync(join(tmpdir(), 'helia-ui-svelte-isolation-'));
  try {
    const isolated = join(root, 'unrelated', 'library');
    mkdirSync(join(isolated, 'scripts'), { recursive: true });
    mkdirSync(join(root, 'docs'));
    const neighbor = join(root, 'docs', 'design-system.md');
    const sentinel = 'A neighboring document with no generator markers.\n';
    writeFileSync(neighbor, sentinel);

    /* The generator reads the props types svelte-package declares, so the
       package is built for it, into the copy rather than over dist/. */
    const packaged = spawnSync(
      'pnpm',
      [
        'exec',
        'svelte-package',
        '--tsconfig',
        './tsconfig.package.json',
        '-o',
        join(isolated, 'dist'),
      ],
      { cwd: source, encoding: 'utf8', timeout: 120_000 },
    );
    expect(packaged.status, packaged.stderr || packaged.stdout).toBe(0);

    for (const name of [
      'package.json',
      'scripts/parts-props.mjs',
      'src/lib/parts',
      PAGE,
    ]) {
      cpSync(join(source, name), join(isolated, name), { recursive: true });
    }
    symlinkSync(
      join(source, 'node_modules'),
      join(isolated, 'node_modules'),
      'dir',
    );
    const generated = join(isolated, PAGE);
    const expected = readFileSync(generated, 'utf8');

    const result = spawnSync(
      process.execPath,
      [join(isolated, 'scripts/parts-props.mjs')],
      { cwd: root, encoding: 'utf8', timeout: 60_000 },
    );
    expect(result.status, result.stderr || result.stdout).toBe(0);
    expect(readFileSync(neighbor, 'utf8')).toBe(sentinel);
    expect(readFileSync(generated, 'utf8')).toBe(expected);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 180_000);
