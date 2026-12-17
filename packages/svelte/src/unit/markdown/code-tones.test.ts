// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The code tone: `heliaMarkdown({ code: { tone: 'muted' } })` puts every
 * Markdown fence on the recessed fill, as the Starlight plugin's `code.tone`
 * does for an Astro site. The Astro package asserts it on the Expressive Code
 * config the plugin hands Starlight; here it is asserted on the engine the
 * mdsvex plugin renders with and on the page a site gets.
 */
import { describe, expect, test } from 'vitest';
import {
  getEngine,
  renderCodeToHtml,
} from '../../lib/markdown/expressive-code.ts';
import { heliaMarkdown } from '../../lib/markdown/plugin.ts';
import { renderMarkdownPage } from '../render-markdown.ts';

const MUTED = 'var(--helia-surface-card-muted)';

const FENCES = '```js\nconst a = 1;\n```\n\n```sh\npnpm run build\n```\n';

const wrappers = (html: string) =>
  [...html.matchAll(/<div class="(expressive-code[^"]*)"/g)].map((m) => m[1]);

describe('the engine', () => {
  test('muted reaches the editor and the terminal frames', async () => {
    const frames = (await getEngine('muted')).styleOverrides.frames;
    expect(frames?.editorBackground).toBe(MUTED);
    expect(frames?.terminalBackground).toBe(MUTED);
    const defaults = (await getEngine('default')).styleOverrides.frames;
    expect(defaults?.editorBackground).not.toBe(MUTED);
    expect(defaults?.terminalBackground).not.toBe(MUTED);
    expect(await getEngine()).toBe(await getEngine('default'));
  });

  test('a class asked for lands on the block wrapper', async () => {
    const html = await renderCodeToHtml(
      { code: 'x', language: 'js', meta: '' },
      'default',
      'helia-code-tone-muted extra',
    );
    expect(wrappers(html)).toEqual([
      'expressive-code helia-code-tone-muted extra',
    ]);
  });
});

describe('heliaMarkdown', () => {
  test('a muted site puts every fence on the recessed fill', async () => {
    const html = await renderMarkdownPage(FENCES, { code: { tone: 'muted' } });
    expect(wrappers(html)).toEqual([
      'expressive-code helia-code-tone-muted',
      'expressive-code helia-code-tone-muted',
    ]);
  });

  test('the default tone adds nothing', async () => {
    for (const options of [
      {},
      { code: {} },
      { code: { tone: 'default' as const } },
    ]) {
      const html = await renderMarkdownPage(FENCES, options);
      expect(wrappers(html)).toEqual(['expressive-code', 'expressive-code']);
    }
  });

  test("a site's own options and plugins come after the package's", () => {
    const plugin = { name: 'site-plugin' };
    const options = heliaMarkdown({
      code: { tone: 'muted' },
      extensions: ['.md', '.svx'],
      plugins: [plugin as never],
    });
    expect(options.extensions).toEqual(['.md', '.svx']);
    expect(options.plugins?.at(-1)).toBe(plugin);
    expect(options.plugins?.length).toBe(3);
    expect('code' in options).toBe(false);
  });
});
