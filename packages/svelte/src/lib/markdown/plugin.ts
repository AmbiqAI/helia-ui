// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * helia-ui's mdsvex plugin: the markdown pipeline of a HELIA docs site, as
 * mdsvex options. A site passes `mdsvex(heliaMarkdown())` to Vite.
 *
 * Every piece of markdown behavior comes from mdsvex itself or one of its
 * plugins where one does the job, and from the small bundle below where none
 * does:
 *
 * - heading ids: mdsvex `heading_ids` (GitHub slugs).
 * - smart punctuation: mdsvex `smart_punctuation`, with `--` as an em dash.
 * - `:::note` and the other callout directives: `@mdsvex/plugin-callouts`,
 *   rendered by the package `Callout` (directives.ts). `:::danger`, which the
 *   plugin does not have, is owned by the bundle below.
 * - heading anchors and inline code direction: element replacements
 *   (components.ts). `@mdsvex/plugin-anchors` puts the link inside the
 *   heading; the theme styles it beside the heading.
 * - code blocks: Expressive Code, rendered at build by a deferred task, since
 *   the theme styles its frames. `@mdsvex/plugin-code-blocks` draws a
 *   different frame.
 * - the table of contents: the bundle collects every heading into the page's
 *   `plugin_data`, which the shell reads.
 */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { callouts } from '@mdsvex/plugin-callouts';
import type { Bundle, MdsvexOptions, ParsePlugin } from 'mdsvex';
import { PLUGIN_NAME } from './data.ts';
import { renderCodeToHtml, type CodeTone } from './expressive-code.ts';
import { renderMermaidToSvg } from './mermaid.ts';

/*
 * mdsvex writes these into each page as import specifiers, so they are
 * absolute paths beside this file: the same call works from the source tree
 * (`.ts`) and from the published package (`.js`).
 */
/*
 * The callouts plugin names its directive module by package specifier, and
 * mdsvex resolves that from the site's root. Under pnpm a site sees only its
 * own dependencies, not this package's, so the specifier is resolved here,
 * where `@mdsvex/plugin-callouts` is a dependency, and handed on as a path.
 */
const calloutsFromHere = (): Bundle => {
  const bundle = callouts({ css: false });
  const name = '@mdsvex/plugin-callouts';
  /* The directive modules are exported under the `svelte` condition only,
     which Node's resolver does not apply, so the path is read from the
     package's own `exports`. */
  const manifestUrl = import.meta.resolve(`${name}/package.json`);
  const manifest = JSON.parse(
    readFileSync(fileURLToPath(manifestUrl), 'utf8'),
  ) as { exports: Record<string, { svelte?: string }> };
  const subpath = `.${(bundle.module as string).slice(name.length)}`;
  const target = manifest.exports[subpath]?.svelte;
  if (!target)
    throw new Error(`${name} exports no svelte entry for ${subpath}`);
  return { ...bundle, module: fileURLToPath(new URL(target, manifestUrl)) };
};

const beside = (name: string) => {
  const path = fileURLToPath(new URL(name, import.meta.url));
  return name.endsWith('.ts') && !existsSync(path)
    ? path.replace(/\.ts$/, '.js')
    : path;
};

function heliaBundle(codeTone: CodeTone, math: boolean): Bundle {
  return {
    name: PLUGIN_NAME,
    module: beside('./directives.ts'),
    directives: {
      /* Same args the callouts plugin gives its kinds, so one component
         renders all six. */
      danger: {
        parse(node) {
          node.attrs.args = {
            ...node.attrs.args,
            kind: 'danger',
            title: 'Danger',
          };
        },
      },
    },
    parse: {
      heading: {
        parse(node, ctx) {
          return () => {
            const text = ctx.text(node);
            /* The anchor link is named after the text (Heading.svelte). */
            node.attrs.label = text;
            if (node.attrs.id) {
              ctx.add('headings', {
                depth: node.depth,
                slug: node.attrs.id,
                text,
              });
            }
          };
        },
      },
      code_fence: {
        parse(node, ctx) {
          return () => {
            const info = String(node.info ?? '').trim();
            const space = info.search(/\s/);
            const language =
              (space < 0 ? info : info.slice(0, space)) || 'plaintext';
            const meta = space < 0 ? '' : info.slice(space + 1).trim();
            /* A ```math fence is mdsvex's own, rendered by its `math`
               option, unless the site turned math off. */
            if (language === 'math' && math) return;
            const code = node.text_content.replace(/\n$/, '');
            /* The frame travels in the plugin data (CodeFrame.svelte says
               why), under a number counted per page. */
            const frame = (ctx.scratch.frames =
              ((ctx.scratch.frames as number) ?? 0) + 1);
            node.attrs.frame = frame;
            if (language === 'mermaid') {
              const diagram = (ctx.scratch.diagrams =
                ((ctx.scratch.diagrams as number) ?? 0) + 1);
              ctx.defer(node, async (_node, ctx) => {
                ctx.set(
                  `frame:${frame}`,
                  await renderMermaidToSvg(code, diagram - 1),
                );
              });
              return;
            }
            ctx.defer(node, async (_node, ctx) => {
              ctx.set(
                `frame:${frame}`,
                await renderCodeToHtml(
                  { code, language, meta },
                  'default',
                  codeTone === 'muted' ? 'helia-code-tone-muted' : undefined,
                ),
              );
            });
          };
        },
      },
    },
  } as Bundle;
}

/**
 * Starlight's dashes. Its smartypants turns `--` into an em dash, where
 * mdsvex's smart punctuation makes it an en dash and keeps the em dash for
 * `---`; the pages are written for the first, so mdsvex's dashes are off and
 * this does them.
 */
const smartypantsDashes: ParsePlugin = {
  name: 'helia-smartypants-dashes',
  sequential: true,
  text(run) {
    for (const match of run.text.matchAll(/--/g)) {
      run.replace(match.index, match.index + 2, 'text', '\u2014');
    }
  },
};

export interface HeliaMarkdownOptions extends MdsvexOptions {
  /** `tone: 'muted'` puts every Markdown fence on the recessed fill. */
  code?: { tone?: CodeTone };
}

/** The mdsvex options of a HELIA docs site. */
export function heliaMarkdown({
  code,
  ...options
}: HeliaMarkdownOptions = {}): MdsvexOptions {
  return {
    extensions: ['.md'],
    heading_ids: true,
    smart_punctuation: { dashes: false },
    /* Expressive Code renders every fence (the bundle below). */
    highlight: false,
    components: [beside('./components.ts')],
    /* The frontmatter `template` key, `doc` or `splash` (PageTemplate.svelte). */
    templates: {
      doc: beside('./PageTemplate.svelte'),
      splash: beside('./PageTemplate.svelte'),
    },
    ...options,
    plugins: [
      calloutsFromHere(),
      heliaBundle(code?.tone ?? 'default', options.math !== false),
      ...(options.plugins ?? []),
    ],
    parse_plugins: [smartypantsDashes, ...(options.parse_plugins ?? [])],
  };
}
