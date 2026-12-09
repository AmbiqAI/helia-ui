// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The mdsvex renderer's contract, mirroring the Astro package's
 * `reference-render.test.mjs` case for case: the shape of a page, the
 * anchors that have to outlive it, and the artifacts an agent reads instead
 * of it. Then what the MDX tests cannot ask: whether each page compiles and
 * renders through this package's mdsvex plugin and parts.
 *
 * The model is written out in full on purpose, as it is there: it is the
 * thing extractors are asked to produce.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { validateReferenceModel } from '@ambiqai/helia-ui-core/reference-model';
import {
  MDSVEX,
  escapeSvelte,
  renderReference,
} from '../../../scripts/reference/mdsvex.js';
import { renderMarkdownPage } from '../render-markdown.ts';

/* Core's reference modules are untyped JavaScript (see core's AGENTS.md), so
   they load by a specifier TypeScript does not follow: svelte-check would
   otherwise hold them to this suite's strict settings. */
const core = (module: string) =>
  import(/* @vite-ignore */ `@ambiqai/helia-ui-core/reference/${module}`);

const symbol = (overrides: Record<string, unknown>) => ({
  kind: 'function',
  language: 'python',
  signature: 'run()',
  summary: '',
  description: '',
  params: [],
  returns: [],
  raises: [],
  examples: [],
  source: { path: 'src/pkg/__init__.py', line: 12 },
  members: [],
  ...overrides,
});

const model = {
  name: 'pkg',
  language: 'python',
  generatedFrom: { tool: 'pyref', version: '1.7.3', sourceCommit: 'abc1234' },
  modules: [
    {
      path: 'pkg',
      name: 'pkg',
      summary: 'The package.',
      description: 'The package. See [run][pkg.run] and [core][pkg.core].',
      symbols: [
        symbol({
          id: 'pkg.run',
          name: 'run',
          signature: 'run(path: str, retries: int = 3) -> Result',
          summary: 'Run it.',
          description: 'Prose with {braces} and a <placeholder> in it.',
          params: [
            { name: 'path', type: 'str', description: 'Where.' },
            {
              name: 'retries',
              type: 'int',
              default: '3',
              description: 'How often.',
            },
          ],
          returns: [{ type: 'Result', description: 'What happened.' }],
          raises: [{ type: 'ValueError', description: 'Bad path.' }],
          examples: [{ code: 'run("a")', language: 'python' }],
        }),
        symbol({
          id: 'pkg.Handler',
          name: 'Handler',
          kind: 'class',
          signature: 'Handler()',
          summary: 'Handles things.',
          since: '0.8',
          deprecated: 'Since 0.9. Use `Runner` instead.',
          members: [
            symbol({
              id: 'pkg.Handler.resolve',
              name: 'resolve',
              kind: 'method',
              signature: 'resolve() -> bool',
              summary: 'Resolve it.',
              description: 'Resolves `{a: 1}` and **nothing** else.',
            }),
          ],
        }),
      ],
      submodules: [
        {
          path: 'pkg.core',
          name: 'core',
          summary: 'The core.',
          description: '',
          symbols: [],
          submodules: [],
        },
      ],
    },
  ],
};

const options = { base: '/site/', routePrefix: 'reference/api' };
const render = (overrides = {}) =>
  renderReference(model, { ...options, ...overrides });
const pageFor = (path: string, result = render()) => {
  const page = result.pages.find((one) => one.path === path);
  if (!page) throw new Error(`no page ${path}`);
  return page;
};
const artifactFor = (path: string, result = render()) =>
  result.artifacts.find((artifact) => artifact.path === path)?.contents ?? '';

/* The parts from source, as the gallery imports them: the package's own
   export map points at a dist/ the suite does not build. */
const PARTS = join(import.meta.dirname, '../../lib/parts');

test('one page per module, at the module path under the route prefix', () => {
  const { pages } = render();
  expect(pages.map((page) => page.path)).toEqual([
    'pkg/index.md',
    'pkg/core/index.md',
  ]);
  expect(pages[0]!.route).toBe('/site/reference/api/pkg/');
});

test('a page imports the parts it composes from the package, in a script block', () => {
  const { contents } = pageFor('pkg/index.md');
  expect(contents).toMatch(/^---\ntitle: "pkg"\ndescription: "The package\."/);
  expect(contents).toContain(
    [
      '<script>',
      "  import RefMembers from '@ambiqai/helia-ui-svelte/parts/RefMembers';",
      "  import RefParams from '@ambiqai/helia-ui-svelte/parts/RefParams';",
      "  import RefSection from '@ambiqai/helia-ui-svelte/parts/RefSection';",
      "  import RefSymbol from '@ambiqai/helia-ui-svelte/parts/RefSymbol';",
      '</script>',
    ].join('\n'),
  );
  expect(contents.match(/<RefSymbol\n/g)).toHaveLength(3);
  expect(contents.match(/<\/RefSymbol>/g)).toHaveLength(3);
});

test('a source path for the parts gets the .svelte extension the export map would add', () => {
  const { contents } = pageFor(
    'pkg/index.md',
    renderReference(model, options, { parts: '#lib/parts' }),
  );
  expect(contents).toContain(
    "import RefSymbol from '#lib/parts/RefSymbol.svelte';",
  );
});

test('the symbol id is the anchor, so an old mkdocstrings link still resolves', () => {
  const page = pageFor('pkg/index.md');
  expect(page.anchors).toEqual([
    'pkg.run',
    'pkg.Handler',
    'pkg.Handler.resolve',
  ]);
  expect(page.contents).toMatch(/id=\{"pkg\.Handler\.resolve"\}/);
});

test('parameters become a RefParams with the four columns', () => {
  const { contents } = pageFor('pkg/index.md');
  const rows = JSON.parse(
    /rows=\{(\[\{"name":"path".*?\}\])\}/s.exec(contents)![1]!,
  );
  expect(rows).toEqual([
    { name: 'path', type: 'str', default: 'Required', description: 'Where.' },
    { name: 'retries', type: 'int', default: '3', description: 'How often.' },
  ]);
  for (const title of ['Parameters', 'Returns', 'Raises', 'Examples'])
    expect(contents).toContain(`<RefSection title="${title}">`);
});

test('a symbol carries its since and deprecated marks', () => {
  const { contents } = pageFor('pkg/index.md');
  expect(contents).toMatch(/since=\{"0\.8"\}/);
  expect(contents).toMatch(
    /deprecated=\{"Since 0\.9\. Use `Runner` instead\."\}/,
  );
});

test('a cross-reference resolves to a base-prefixed route and anchor', () => {
  const { contents } = pageFor('pkg/index.md');
  expect(contents).toContain('[run](/site/reference/api/pkg/#pkg.run)');
  expect(contents).toContain('[core](/site/reference/api/pkg/core/)');
});

test('an unresolved cross-reference becomes plain text and warns', () => {
  const broken = structuredClone(model);
  broken.modules[0]!.description = 'See [gone][pkg.gone].';
  const { pages, warnings } = renderReference(broken, options);
  expect(pages[0]!.contents).toMatch(/See gone\./);
  expect(warnings).toEqual([
    'pkg: unresolved cross-reference [gone][pkg.gone]',
  ]);
});

test('prose that Svelte would read as syntax is escaped, and code is not', () => {
  const { contents } = pageFor('pkg/index.md');
  expect(contents).toContain(
    'Prose with &#123;braces&#125; and a &lt;placeholder> in it.',
  );
  expect(contents).toContain('Resolves `{a: 1}` and **nothing** else.');
  expect(escapeSvelte('<code>x</code> <N> {y}')).toBe(
    '<code>x</code> &lt;N> &#123;y&#125;',
  );
});

test('a part body is flush, not indented, so Markdown does not read it as code', () => {
  const { contents } = pageFor('pkg/index.md');
  expect(MDSVEX.indent).toBe(false);
  expect(contents).not.toMatch(/^ {4}\S/m);
  expect(contents).toContain('<RefSection title="Examples">\n\n```python');
});

test('every page links to its own module JSON', () => {
  expect(pageFor('pkg/index.md').contents).toContain(
    '[Machine-readable model](/site/reference/api/pkg.json)',
  );
  expect(pageFor('pkg/core/index.md').contents).toContain(
    '[Machine-readable model](/site/reference/api/pkg/core.json)',
  );
});

test('the artifacts are the Astro renderer’s: the model, one file per module, the text pair', () => {
  const { artifacts } = render();
  expect(artifacts.map((artifact) => artifact.path)).toEqual([
    'reference/api/reference.json',
    'reference/api/pkg.json',
    'reference/api/pkg/core.json',
    'reference/api/llms.txt',
    'reference/api/llms-full.txt',
  ]);
  const whole = validateReferenceModel(
    JSON.parse(artifactFor('reference/api/reference.json')),
  );
  expect(whole.generatedFrom?.sourceCommit).toBe('abc1234');
  expect(artifactFor('reference/api/llms-full.txt')).toMatch(
    /Prose with \{braces\} and a <placeholder> in it\./,
  );
});

test('the sidebar is the shell’s: final hrefs under the base', async () => {
  const { buildSidebar } = await core('render');
  const { svelteTarget } = await import('../../../scripts/reference/mdsvex.js');
  expect(
    buildSidebar(
      model,
      { ...options, base: '/site/' },
      svelteTarget().sidebarLink,
    ),
  ).toEqual({
    label: 'pkg',
    items: [
      { label: 'Overview', href: '/site/reference/api/pkg/' },
      { label: 'core', href: '/site/reference/api/pkg/core/' },
    ],
  });
});

test('a module with no summary still gets a description, in its own language', () => {
  const bare = structuredClone(model);
  bare.modules[0]!.summary = '';
  bare.modules[0]!.submodules[0]!.summary = '';
  const { pages } = renderReference({ ...bare, language: 'c' }, options);
  expect(/^description: "(.*)"$/m.exec(pages[1]!.contents)![1]).toBe(
    'Functions, types and macros in core.',
  );
});

describe('compiled through the mdsvex plugin', () => {
  test('a page renders its symbols, anchors, tables and escaped prose', async () => {
    const { contents } = pageFor(
      'pkg/index.md',
      renderReference(model, options, { parts: PARTS }),
    );
    const html = await renderMarkdownPage(contents);
    for (const id of ['pkg.run', 'pkg.Handler', 'pkg.Handler.resolve'])
      expect(html).toContain(`id="${id}"`);
    expect(html).toContain('Prose with {braces} and a &lt;placeholder> in it.');
    expect(html).toMatch(/<table[^>]*>[\s\S]*retries[\s\S]*<\/table>/);
    expect(html).toContain('<strong>nothing</strong>');
    expect(html).toContain('href="/site/reference/api/pkg/#pkg.run"');
  });

  /* Real extractor output, from core's fixtures: C++ templates, Doxygen
     prose and TSDoc all put angle brackets and braces where Svelte reads
     them. */
  const fixtures = join(
    dirname(
      fileURLToPath(import.meta.resolve('@ambiqai/helia-ui-core/package.json')),
    ),
    'tests/fixtures',
  );
  const extracted = async () => {
    const doxygen = await core('doxyref-extract');
    const typedoc = await core('tsref-extract');
    const griffe = await core('pyref-extract');
    const { readFile } = await import('node:fs/promises');
    const dump = JSON.parse(
      await readFile(join(fixtures, 'griffe/helia_sample.json'), 'utf8'),
    );
    return [
      griffe.extractModel(griffe.parseDump(dump).root).model,
      doxygen.extractModel(
        await doxygen.readDoxygenXml(join(fixtures, 'doxygen/xml')),
      ).model,
      doxygen.extractModel(
        await doxygen.readDoxygenXml(join(fixtures, 'doxygen-cpp/xml')),
      ).model,
      typedoc.extractModel(
        await typedoc.readTypedocJson(join(fixtures, 'typedoc/api.json')),
      ).model,
    ];
  };

  test('every page from every fixture compiles and renders', async () => {
    for (const one of await extracted()) {
      const { pages } = renderReference(one, options, { parts: PARTS });
      for (const page of pages) {
        const html = await renderMarkdownPage(page.contents);
        for (const anchor of page.anchors)
          expect(html, page.path).toContain(`id="${anchor}"`);
        /* A docstring aside comes through as the theme's callout. */
        expect(html, page.path).not.toContain(':::');
        if (page.contents.includes(':::note[Lifecycle]'))
          expect(html).toMatch(/helia-callout[\s\S]*Lifecycle/);
      }
    }
  });
});
