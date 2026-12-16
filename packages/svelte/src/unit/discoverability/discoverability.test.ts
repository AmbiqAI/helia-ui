// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The mdsvex side of the Markdown rendition. Core's rendition logic, which
 * both packages share and which is asserted transform by transform in
 * packages/core, reads MDX; `fromMdsvex` puts an mdsvex page back into that
 * form first. These are the mdsvex cases: each difference between the two
 * dialects, then a page through the whole rendition.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { renderMarkdown } from '@ambiqai/helia-ui-core/discoverability';
import { fromMdsvex } from '../../lib/discoverability/discoverability.ts';

const render = (body: string) =>
  renderMarkdown(fromMdsvex(body), {
    pageUrl: 'https://example.com/docs/page/',
    origin: 'https://example.com/docs/',
    title: 'Page',
    mdx: true,
  });

describe('fromMdsvex', () => {
  test('the script block goes, imports and all', () => {
    const out = fromMdsvex(
      '<script lang="ts">\n  import Badge from \'#lib/parts/Badge.svelte\';\n</script>\n\n# Title\n',
    );
    expect(out).not.toContain('<script');
    expect(out).not.toContain('import Badge');
    expect(out).toContain('# Title');
  });

  test('a snippet becomes the named slot the MDX had', () => {
    const out = fromMdsvex(
      '<Card>\n{#snippet footer()}\nFoot\n{/snippet}\n</Card>\n\n<Card>{#snippet title()}T{/snippet}</Card>\n',
    );
    /* A snippet alone on its line goes with its line. */
    expect(out).toBe(
      '<Card>\nFoot\n</Card>\n\n<Card><Fragment slot="title">T</Fragment></Card>\n',
    );
  });

  test('an {@html} string is its text, unescaped', () => {
    expect(fromMdsvex("<Hero headline={@html 'It\\'s here'} />")).toBe(
      "<Hero headline=It's here />",
    );
  });

  test('PFM emphasis is written as CommonMark', () => {
    expect(fromMdsvex('A *strong* and an _emphasized_ word.')).toBe(
      'A **strong** and an *emphasized* word.',
    );
  });

  test('an escaped underscore inside a word is unescaped', () => {
    expect(fromMdsvex('arm\\_convolve\\_s8')).toBe('arm_convolve_s8');
  });

  test('comments go and adjacent parts go back on their own lines', () => {
    expect(fromMdsvex('<!-- note -->\n<Badge>a</Badge><Badge>b</Badge>')).toBe(
      '\n<Badge>a</Badge>\n<Badge>b</Badge>',
    );
  });

  test('fenced and inline code are left exactly as written', () => {
    const fence = '```md\n*not strong* and _not em_ <!-- kept -->\n```';
    expect(fromMdsvex(fence)).toBe(fence);
    expect(fromMdsvex('Use `*x*` here.')).toBe('Use `*x*` here.');
  });

  test('a fenced Svelte example keeps its script block', () => {
    const fence = [
      '```svelte',
      '<script lang="ts">',
      "  import RefIndex from '@ambiqai/helia-ui-svelte/parts/RefIndex.svelte';",
      '</script>',
      '',
      '<RefIndex />',
      '```',
    ].join('\n');
    const page = [
      '<script lang="ts">',
      "  import Badge from '#lib/parts/Badge.svelte';",
      '</script>',
      '',
      '# Title',
      '',
      fence,
      '',
    ].join('\n');
    const out = fromMdsvex(page);
    expect(out).toContain(fence);
    expect(out).not.toContain('import Badge');
    expect(render(page)).toContain(
      "import RefIndex from '@ambiqai/helia-ui-svelte/parts/RefIndex.svelte';",
    );
  });

  test.each([
    ['index.md', "import { Shell } from '@ambiqai/helia-ui-svelte/shell';"],
    [
      'components/data-display.md',
      "import { RefIndex } from '@ambiqai/helia-ui-svelte';",
    ],
  ])(
    'the gallery’s %s keeps its fenced script in the rendition',
    (file, line) => {
      const source = readFileSync(
        join(import.meta.dirname, '..', '..', 'content', 'docs', file),
        'utf8',
      ).replace(/^---\n[\s\S]*?\n---\n/, '');
      expect(render(source)).toContain(line);
    },
  );

  test('a table is padded the way Prettier padded the MDX, alignment kept', () => {
    expect(
      fromMdsvex(
        ['| a | Long header | n |', '|:-|:-:|-:|', '| x | y | 10 |'].join('\n'),
      ),
    ).toBe(
      [
        '| a   | Long header |   n |',
        '| :-- | :---------: | --: |',
        '| x   |      y      |  10 |',
      ].join('\n'),
    );
  });

  test('an escaped pipe stays inside its cell', () => {
    expect(
      fromMdsvex(['| a \\| b | c |', '| - | - |', '| 1 | 2 |'].join('\n')),
    ).toBe(
      ['| a \\| b | c   |', '| ------ | --- |', '| 1      | 2   |'].join('\n'),
    );
  });
});

describe('a page through the rendition', () => {
  test('keeps the prose and the code and drops the component plumbing', () => {
    const rendition = render(
      [
        '<script>',
        "  import Badge from '#lib/parts/Badge.svelte';",
        '</script>',
        '',
        'The *fast* path, see `arm_convolve_s8`.',
        '',
        '```c',
        'arm_convolve_s8(&ctx);',
        '```',
        '',
        '| Kernel | Speedup |',
        '|-|-:|',
        '| arm\\_relu\\_s8 | 2.5 |',
      ].join('\n'),
    );
    expect(rendition).not.toContain('import Badge');
    expect(rendition).toContain('The **fast** path, see `arm_convolve_s8`.');
    expect(rendition).toContain('```c\narm_convolve_s8(&ctx);\n```');
    expect(rendition).toContain('| arm_relu_s8 |     2.5 |');
  });
});
