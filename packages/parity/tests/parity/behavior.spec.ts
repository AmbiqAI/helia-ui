// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Behavior parity. Each interactive component on the component pages, found
 * by the shadcn `data-slot` both libraries write, is driven by one script in
 * both galleries: pointer, then keyboard, then Escape. After each step the
 * trigger's state, the focused element, and the accessibility tree of any
 * popup that opened have to be the same.
 */
import { expect, test, type Page } from '@playwright/test';
import { allowed } from '../../allowlist.ts';
import { record, type Outcome } from '../../report.ts';
import { pair } from './pair';

const PAGES = [
  '/react/inputs/',
  '/react/overlays/',
  '/react/navigation/',
  '/react/form-depth/',
  '/react/versioning/',
];

/* The trigger slot, and the key that activates it from the keyboard. */
const SLOTS: Record<string, { key: string; hover?: boolean }> = {
  'dialog-trigger': { key: 'Enter' },
  'sheet-trigger': { key: 'Enter' },
  'popover-trigger': { key: 'Enter' },
  'dropdown-menu-trigger': { key: 'Enter' },
  'select-trigger': { key: 'Enter' },
  'tabs-trigger': { key: 'Enter' },
  'accordion-trigger': { key: 'Enter' },
  checkbox: { key: 'Space' },
  switch: { key: 'Space' },
  'radio-group-item': { key: 'Space' },
  'tooltip-trigger': { key: 'Tab', hover: true },
};

const POPUPS =
  '[role="dialog"]:visible, [role="menu"]:visible, [role="listbox"]:visible, [role="tooltip"]:visible';

async function state(page: Page, trigger: string, index: number) {
  const element = page.locator(`[data-slot="${trigger}"]`).nth(index);
  const attributes = await element.evaluate((node) =>
    Object.fromEntries(
      [
        'aria-expanded',
        'aria-checked',
        'aria-selected',
        'aria-pressed',
        'data-state',
      ]
        .map((name) => [name, node.getAttribute(name)])
        .filter(([, value]) => value !== null),
    ),
  );
  const [focused, current] = await page.evaluate(() => {
    const describe = (node: Element | null) => {
      if (!node || node === document.body) return 'body';
      return [
        node.getAttribute('role') ?? node.tagName.toLowerCase(),
        node.getAttribute('data-slot') ?? '',
        /* Without whitespace: how the text nodes between elements fall is
           markup, not what a reader hears. */
        (node.getAttribute('aria-label') ?? node.textContent ?? '')
          .replace(/\s+/g, '')
          .slice(0, 60),
      ].join(' ');
    };
    const active = document.activeElement;
    /* What assistive technology reports as focused: the active element, or
       the descendant it points at with aria-activedescendant. */
    const descendant = active?.getAttribute('aria-activedescendant');
    return [
      describe(active),
      describe(descendant ? document.getElementById(descendant) : active),
    ];
  });
  const popups = page.locator(POPUPS);
  const open: string[] = [];
  for (let one = 0; one < (await popups.count()); one += 1)
    open.push(await popups.nth(one).ariaSnapshot());
  return { attributes, focused, current, open };
}

async function drive(page: Page, trigger: string, index: number) {
  const { key, hover } = SLOTS[trigger]!;
  const element = page.locator(`[data-slot="${trigger}"]`).nth(index);
  await element.scrollIntoViewIfNeeded();
  const steps: Record<string, Awaited<ReturnType<typeof state>>> = {};
  if (hover) await element.hover();
  else await element.click();
  await page.waitForTimeout(300);
  steps.pointer = await state(page, trigger, index);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  steps['pointer, Escape'] = await state(page, trigger, index);
  await element.focus();
  if (key !== 'Tab') await page.keyboard.press(key);
  await page.waitForTimeout(300);
  steps.keyboard = await state(page, trigger, index);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  steps['keyboard, Escape'] = await state(page, trigger, index);
  return steps;
}

const outcomes: Outcome[] = [];
test.afterAll(() => record('behavior', String(process.pid), outcomes));

for (const path of PAGES) {
  test(`components on ${path}`, async ({ browser }) => {
    test.setTimeout(180_000);
    const failures: string[] = [];
    const counts = await (async () => {
      const pages = await pair(browser, path);
      try {
        const out: [string, number][] = [];
        for (const trigger of Object.keys(SLOTS)) {
          const a = await pages.astro
            .locator(`[data-slot="${trigger}"]`)
            .count();
          const s = await pages.svelte
            .locator(`[data-slot="${trigger}"]`)
            .count();
          if (a !== s)
            failures.push(`${path} ${trigger}: astro has ${a}, svelte ${s}`);
          if (a) out.push([trigger, Math.min(a, s)]);
        }
        return out;
      } finally {
        await pages.close();
      }
    })();
    for (const [trigger, count] of counts) {
      for (let index = 0; index < count; index += 1) {
        const id = `${path} ${trigger} ${index}`;
        /* Fresh pages per component, so one left open cannot steer the next. */
        const pages = await pair(browser, path);
        try {
          const [a, s] = [
            await drive(pages.astro, trigger, index),
            await drive(pages.svelte, trigger, index),
          ];
          const entry = allowed('behavior', id);
          /* An entry with `only.fields` lets those fields of a step differ
             and nothing else; one without lets the component differ. */
          const fields = entry?.only?.fields ?? [];
          const without = (value: object) =>
            JSON.stringify(
              Object.fromEntries(
                Object.entries(value).filter(
                  ([name]) => !fields.includes(name),
                ),
              ),
            );
          const show = (step: string) =>
            `${step}:\n  astro  ${JSON.stringify(a[step])}\n  svelte ${JSON.stringify(s[step])}`;
          const differences = Object.keys(a)
            .filter(
              (step) => JSON.stringify(a[step]) !== JSON.stringify(s[step]),
            )
            .map(show);
          const rest = entry?.only
            ? Object.keys(a)
                .filter((step) => without(a[step]!) !== without(s[step]!))
                .map(show)
            : [];
          const failed = entry
            ? differences.length === 0 || rest.length > 0
            : differences.length > 0;
          outcomes.push({
            id,
            status: failed ? 'fail' : entry ? 'allowed' : 'pass',
            detail: rest.length
              ? `beyond the allowlisted difference:\n${rest.join('\n')}`
              : differences.length && !entry
                ? differences.join('\n')
                : entry?.reason,
          });
          if (!entry && differences.length)
            failures.push(`${id}\n${differences.join('\n')}`);
          if (entry && !differences.length)
            failures.push(`${id} is allowlisted but now matches`);
          if (entry && rest.length)
            failures.push(
              `${id} beyond its allowlisted difference\n${rest.join('\n')}`,
            );
        } finally {
          await pages.close();
        }
      }
    }
    expect(failures).toEqual([]);
  });
}
