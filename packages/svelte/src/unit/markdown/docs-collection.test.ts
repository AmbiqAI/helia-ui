// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * `heliaDocs()` is the docs collection a site's content loader globs. A
 * production build must not carry a draft in any form: leaving its route out
 * still left its compiled page in a lazy chunk anyone could fetch from the
 * deploy. So a real Vite build is run over a small collection here and its
 * output searched for the draft's text.
 */
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { build, type Plugin } from 'vite';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { heliaDocs } from '../../lib/markdown/vite.ts';

const DRAFT_TEXT = 'DRAFT-CANARY-5e1f';
const PAGE_TEXT = 'PUBLISHED-CANARY-9a2c';

const PAGES = {
  'src/content/docs/index.md': `---\ntitle: Home\n---\n${PAGE_TEXT}\n`,
  'src/content/docs/guides/secret.md': `---\ntitle: Secret\ndraft: true\n---\n${DRAFT_TEXT}\n`,
};

/* Stands in for mdsvex: a page compiles to a module holding its text. */
const markdownAsText: Plugin = {
  name: 'test:markdown-as-text',
  transform(code, id) {
    if (id.endsWith('.md')) return `export default ${JSON.stringify(code)};`;
  },
};

let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'helia-docs-'));
  for (const [path, text] of Object.entries(PAGES)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  writeFileSync(
    join(root, 'main.js'),
    "import { modules } from 'virtual:helia-docs';\nexport const keys = Object.keys(modules);\nexport const load = (key) => modules[key]();\n",
  );
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? files(join(dir, entry.name))
      : [join(dir, entry.name)],
  );
}

async function bundle(): Promise<string> {
  const outDir = join(root, 'dist');
  await build({
    root,
    configFile: false,
    logLevel: 'silent',
    plugins: [heliaDocs(), markdownAsText],
    build: {
      outDir,
      lib: { entry: join(root, 'main.js'), formats: ['es'] },
    },
  });
  return files(outDir)
    .map((path) => readFileSync(path, 'utf8'))
    .join('\n');
}

describe('heliaDocs', () => {
  test('a production build ships no part of a draft', async () => {
    const output = await bundle();
    expect(output).toContain(PAGE_TEXT);
    expect(output).not.toContain(DRAFT_TEXT);
    expect(output).not.toContain('secret');
  });

  test('the dev server keeps drafts in the collection', async () => {
    const plugin = heliaDocs();
    (plugin.configResolved as (config: object) => void)({
      root,
      command: 'serve',
    });
    const code = (plugin.load as (id: string) => string)(
      '\0virtual:helia-docs',
    );
    expect(code).toContain('"/src/content/docs/**/*.md"');
    expect(code).not.toContain('!');
  });

  test('a build excludes each draft from the glob by its path', () => {
    const plugin = heliaDocs();
    (plugin.configResolved as (config: object) => void)({
      root,
      command: 'build',
    });
    const code = (plugin.load as (id: string) => string)(
      '\0virtual:helia-docs',
    );
    expect(code).toContain('"!/src/content/docs/guides/secret.md"');
  });
});
