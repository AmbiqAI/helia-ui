// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Markdown callouts, compiled the way a site compiles them. The Astro package
 * rewrites Starlight's asides into the package callout; here
 * `@mdsvex/plugin-callouts` owns the directives and `directives.ts` hands each
 * one to `MarkdownCallout`, which draws the package `Callout`. Either way a
 * `:::note` and a `<Callout tone="note">` are the same markup, and these
 * assert that from the page a reader gets.
 */
import { render } from 'svelte/server';
import { beforeAll, describe, expect, test } from 'vitest';
import { renderMarkdown } from '@ambiqai/helia-ui-core/discoverability';
import { fromMdsvex } from '../../lib/discoverability/discoverability.ts';
import Callout from '../../lib/parts/Callout.svelte';
import * as directives from '../../lib/markdown/directives.ts';
import MarkdownCallout from '../../lib/markdown/MarkdownCallout.svelte';
import { renderMarkdownPage } from '../render-markdown.ts';

const SOURCE = [
  ':::note\nA plain note.\n:::',
  ':::tip\nA tip.\n:::',
  ':::important\nAn important one.\n:::',
  ':::warning\nA warning.\n:::',
  ':::caution[Mind the gap]\nA caution with a label.\n:::',
  ':::danger\nNested *strong* and `code` stay.\n\n- one\n- two\n:::',
].join('\n\n');

/** Each `<aside>` of the page: its classes, its label, and its markup. */
function asides(html: string) {
  return [...html.matchAll(/<aside\b([^>]*)>([\s\S]*?)<\/aside>/g)].map(
    ([, attributes, inner]) => ({
      classes: /class="([^"]*)"/.exec(attributes!)![1]!.split(' '),
      label: /aria-label="([^"]*)"/.exec(attributes!)?.[1],
      labelledBy: /aria-labelledby="([^"]*)"/.exec(attributes!)?.[1],
      inner: inner!,
    }),
  );
}

let page: ReturnType<typeof asides>;

beforeAll(async () => {
  page = asides(await renderMarkdownPage(SOURCE));
});

describe('directives', () => {
  test('each Starlight directive name becomes its callout tone', () => {
    expect(
      page.map(({ classes }) =>
        classes.find((c) => /--/.test(c) && c.startsWith('helia-callout--')),
      ),
    ).toEqual([
      'helia-callout--note',
      'helia-callout--tip',
      'helia-callout--important',
      'helia-callout--warning',
      'helia-callout--warning',
      'helia-callout--critical',
    ]);
  });

  test('every directive is the package callout on a surface', () => {
    for (const { classes } of page) {
      expect(classes).toContain('helia-callout');
      expect(classes).toContain('helia-surface');
    }
  });

  test('the callout carries the package icon', () => {
    for (const { inner } of page) {
      expect(inner).toMatch(
        /<span class="helia-callout__icon" aria-hidden="true">[\s\S]*?<svg/,
      );
    }
  });

  test('a directive label becomes the title, and the default one otherwise', () => {
    expect(page[0]!.label).toBe('Note');
    expect(page[0]!.inner).toContain('<strong>Note</strong>');
    expect(page[5]!.label).toBe('Danger');
    const titled = page[4]!;
    expect(titled.label).toBeUndefined();
    expect(titled.inner).toMatch(
      new RegExp(`<strong id="${titled.labelledBy}">[\\s\\S]*Mind the gap`),
    );
  });

  test('nested markdown inside the callout is carried over', () => {
    const body = page[5]!.inner;
    expect(body).toMatch(/<strong>(?:<!---->)?strong(?:<!---->)?<\/strong>/);
    expect(body).toContain('<code');
    expect(body).toMatch(/<ul>[\s\S]*<li>one<\/li>/);
  });

  test('every directive name is drawn by the one component', () => {
    for (const name of [
      'note',
      'tip',
      'important',
      'warning',
      'caution',
      'danger',
    ] as const) {
      expect(directives[name]).toBe(MarkdownCallout);
    }
  });
});

describe('MarkdownCallout', () => {
  test('is the same markup as the Callout it stands for', async () => {
    const direct = await render(Callout, {
      props: { tone: 'warning', title: 'Caution' },
    });
    const viaDirective = await render(MarkdownCallout, {
      props: { kind: 'caution', title: 'Caution' },
    });
    /* Hydration markers differ by the one extra component in between. */
    const markup = (html: string) => html.replace(/<!--[^>]*-->/g, '');
    expect(markup(viaDirective.body)).toBe(markup(direct.body));
  });

  test('an unknown kind falls back to the note tone', async () => {
    const { body } = await render(MarkdownCallout, {
      props: { kind: 'aside', title: 'Aside' },
    });
    expect(body).toContain('helia-callout--note');
  });
});

describe('the markdown rendition', () => {
  test('keeps the directive and no callout markup', () => {
    const rendition = renderMarkdown(
      fromMdsvex(':::note\nProfiling results vary with board revision.\n:::\n'),
      {
        pageUrl: 'https://example.com/docs/callouts/',
        origin: 'https://example.com',
        title: 'Callouts',
      },
    );
    expect(rendition).toMatch(/:::note/);
    expect(rendition).toMatch(/Profiling results vary with board revision\./);
    for (const markup of ['helia-callout', 'helia-surface', '<svg', '<aside']) {
      expect(rendition).not.toContain(markup);
    }
  });
});
