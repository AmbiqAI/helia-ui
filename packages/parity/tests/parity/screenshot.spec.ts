// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Screenshot parity. Each example stage on the gallery page, drawn by both
 * galleries in the same viewport and theme with motion off, has to be the
 * same size and differ in no more than a sliver of its pixels: antialiasing
 * and subpixel text are allowed for, a moved border or a changed fill is not.
 * The diff image of a failure lands in reports/screenshots/.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { allowed } from '../../allowlist.ts';
import { record, type Outcome } from '../../report.ts';
import { pair, type Theme } from './pair';

/* pixelmatch's per-pixel color threshold, and the share of pixels that may
   still differ: enough for text antialiasing, not for a changed fill. */
const THRESHOLD = 0.1;
const TOLERANCE = 0.01;
const DIFFS = join(import.meta.dirname, '..', '..', 'reports', 'screenshots');

const outcomes: Outcome[] = [];
test.afterAll(() => record('screenshot', String(process.pid), outcomes));

for (const theme of ['light', 'dark'] as Theme[]) {
  test(`gallery stages, ${theme}`, async ({ browser }) => {
    test.setTimeout(180_000);
    const pages = await pair(browser, '/gallery/', theme);
    const failures: string[] = [];
    try {
      const stages = {
        astro: pages.astro.locator('[data-example-stage]'),
        svelte: pages.svelte.locator('[data-example-stage]'),
      };
      const count = await stages.astro.count();
      expect(await stages.svelte.count(), 'stage count').toBe(count);
      for (let index = 0; index < count; index += 1) {
        const name =
          (await stages.astro.nth(index).getAttribute('data-example-stage')) ||
          String(index);
        const id = `gallery ${theme} ${index} ${name}`;
        const [a, s] = await Promise.all(
          [stages.astro, stages.svelte].map(async (stage) =>
            PNG.sync.read(
              await stage
                .nth(index)
                .screenshot({ animations: 'disabled', caret: 'hide' }),
            ),
          ),
        );
        let failure: string | undefined;
        if (a!.width !== s!.width || a!.height !== s!.height) {
          failure = `size astro ${a!.width}x${a!.height} | svelte ${s!.width}x${s!.height}`;
        } else {
          const diff = new PNG({ width: a!.width, height: a!.height });
          const changed = pixelmatch(
            a!.data,
            s!.data,
            diff.data,
            a!.width,
            a!.height,
            {
              threshold: THRESHOLD,
            },
          );
          const share = changed / (a!.width * a!.height);
          if (share > TOLERANCE) {
            failure = `${(share * 100).toFixed(2)}% of pixels differ`;
            mkdirSync(DIFFS, { recursive: true });
            writeFileSync(
              join(DIFFS, `${theme}-${index}.png`),
              PNG.sync.write(diff),
            );
          }
        }
        const entry = allowed('screenshot', id);
        outcomes.push({
          id,
          status: failure
            ? entry
              ? 'allowed'
              : 'fail'
            : entry
              ? 'fail'
              : 'pass',
          detail: failure ?? entry?.reason,
        });
        if (failure && !entry) failures.push(`${id}: ${failure}`);
        if (!failure && entry)
          failures.push(`${id} is allowlisted but now matches`);
      }
    } finally {
      await pages.close();
    }
    expect(failures).toEqual([]);
  });
}
