// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The dialog and sheet title and description render the element helia-ui's
 * Radix version renders, through bits-ui's `child` snippet. That snippet is
 * also the caller's way to choose the element, so one the caller passes has
 * to win over the default; dropping it once left dialogs unnamed.
 */
import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import DialogTextHarness from './DialogTextHarness.svelte';

const CASES = [
  { kind: 'dialog', part: 'Title', tag: 'h2', slot: 'dialog-title' },
  { kind: 'dialog', part: 'Description', tag: 'p', slot: 'dialog-description' },
  { kind: 'sheet', part: 'Title', tag: 'h2', slot: 'sheet-title' },
  { kind: 'sheet', part: 'Description', tag: 'p', slot: 'sheet-description' },
] as const;

/* Svelte's hydration markers sit between an element and its text. */
const html = async (props: Record<string, unknown>) =>
  (await render(DialogTextHarness, { props: props as never })).body.replace(
    /<!--[^>]*-->/g,
    '',
  );

describe.each(CASES)('$kind $part', ({ kind, part, tag, slot }) => {
  test(`renders an <${tag}> by default`, async () => {
    const body = await html({ kind, part });
    expect(body).toMatch(
      new RegExp(
        `<${tag}\\b[^>]*data-slot="${slot}"[^>]*>Default text</${tag}>`,
      ),
    );
  });

  test('renders the caller’s child snippet with the part’s props', async () => {
    const body = await html({ kind, part, viaChild: true });
    expect(body).toMatch(
      new RegExp(
        `<span\\b[^>]*data-slot="${slot}"[^>]*>From the caller</span>`,
      ),
    );
    expect(body).not.toMatch(new RegExp(`<${tag}\\b[^>]*data-slot="${slot}"`));
  });
});
