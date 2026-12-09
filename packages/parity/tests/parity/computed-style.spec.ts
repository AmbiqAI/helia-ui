// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Computed-style parity. On each page both galleries carry, every element of
 * the content that carries a `helia-*` class is matched to its counterpart by
 * its helia classes and its place among the elements that share them, and the
 * properties a reader sees have to compute the same: color, type, box and
 * layout. Light and dark, desktop and phone.
 */
import { expect, test } from '@playwright/test';
import { allowed } from '../../allowlist.ts';
import { record, type Outcome } from '../../report.ts';
import { PAGES, pair, type Theme, type Viewport } from './pair';

const PROPERTIES = [
  'color',
  'background-color',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
  'letter-spacing',
  'text-transform',
  'display',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border-top-width',
  'border-top-color',
  'border-top-left-radius',
  'gap',
  'opacity',
] as const;

type Snapshot = Record<string, Record<string, string>>;

function collect(): Snapshot {
  const out: Snapshot = {};
  const seen = new Map<string, number>();
  const root =
    document.querySelector('.sl-markdown-content') ??
    document.querySelector('main');
  if (!root) return out;
  for (const element of root.querySelectorAll<HTMLElement>(
    '[class*="helia-"]',
  )) {
    const classes = [...element.classList]
      .filter((name) => name.startsWith('helia-'))
      .sort()
      .join('.');
    if (!classes) continue;
    const index = seen.get(classes) ?? 0;
    seen.set(classes, index + 1);
    const style = getComputedStyle(element);
    out[`${classes}#${index}`] = Object.fromEntries(
      (window as unknown as { __properties: string[] }).__properties.map(
        (name) => [name, style.getPropertyValue(name)],
      ),
    );
  }
  return out;
}

const outcomes: Outcome[] = [];
test.afterAll(() => record('computed-style', String(process.pid), outcomes));

for (const viewport of ['desktop', 'mobile'] as Viewport[]) {
  for (const theme of ['light', 'dark'] as Theme[]) {
    for (const path of PAGES) {
      const id = `${path} ${theme} ${viewport}`;
      test(id, async ({ browser }) => {
        const pages = await pair(browser, path, theme, viewport);
        try {
          const [astro, svelte] = await Promise.all(
            [pages.astro, pages.svelte].map(async (page) => {
              await page.evaluate(
                (names) => {
                  (
                    window as unknown as { __properties: string[] }
                  ).__properties = names;
                },
                PROPERTIES as unknown as string[],
              );
              return page.evaluate(collect);
            }),
          );
          const differences: string[] = [];
          for (const key of new Set([
            ...Object.keys(astro!),
            ...Object.keys(svelte!),
          ])) {
            const a = astro![key];
            const s = svelte![key];
            if (!a || !s) {
              differences.push(`${key}: only in ${a ? 'astro' : 'svelte'}`);
              continue;
            }
            for (const name of PROPERTIES)
              if (a[name] !== s[name])
                differences.push(
                  `${key} ${name}: astro ${a[name]} | svelte ${s[name]}`,
                );
          }
          const entry = allowed('computed-style', id);
          /* An entry with `only.keys` allows those elements to differ and
             nothing else; one without allows the page to differ. */
          const keys = entry?.only?.keys;
          const rest = keys
            ? differences.filter((line) => {
                const key = line.split(/[: ]/)[0]!;
                return !(
                  keys.includes(key) || keys.includes(key.split('#')[0]!)
                );
              })
            : [];
          const failed = entry
            ? differences.length === 0 || rest.length > 0
            : differences.length > 0;
          outcomes.push({
            id,
            status: failed ? 'fail' : entry ? 'allowed' : 'pass',
            detail: rest.length
              ? `beyond the allowlisted difference:\n${rest.slice(0, 40).join('\n')}`
              : differences.length && !entry
                ? `${differences.length} differences\n${differences.slice(0, 40).join('\n')}`
                : entry?.reason,
          });
          if (entry) {
            expect(
              differences,
              `${id} is allowlisted but now matches`,
            ).not.toEqual([]);
            expect(rest).toEqual([]);
          } else expect(differences).toEqual([]);
        } finally {
          await pages.close();
        }
      });
    }
  }
}
