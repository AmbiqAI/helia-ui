// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The server half of `CodeBlock` and `CodeTabs`: Expressive Code, the same
 * engine and settings the markdown pipeline frames fenced blocks with, so a
 * fence and a part on one page render as one object.
 *
 * The parts only reach this through a dynamic import guarded by
 * `import.meta.env.SSR`, so the highlighter never ships to the browser.
 */
import { renderCodeToHtml } from '../markdown/expressive-code.ts';

export interface CodeRenderInput {
  code: string;
  language: string;
  /** Expressive Code block props: `frame`, `title`, `mark`. */
  props: Record<string, unknown>;
  className?: string;
}

/** Tab width the Starlight renderer expands tabs to before highlighting. */
const TAB_WIDTH = 2;

export function renderCodePart({
  code,
  language,
  props,
  className,
}: CodeRenderInput) {
  return renderCodeToHtml(
    {
      code: code.replace(/\t/g, ' '.repeat(TAB_WIDTH)),
      language,
      meta: '',
      props,
    },
    'default',
    className,
  );
}

/*
 * Astro's own `<Code>` (from `astro:components`), which helia-ui's CodeTabs
 * renders with rather than Expressive Code: Shiki with both themes as CSS
 * variables and no default color, the `<pre>` renamed and marked the way
 * Astro's internal Shiki transformer does it, so the CodeTabs sheet applies
 * unchanged.
 */
const ASTRO_CODE_THEMES = {
  light: 'github-light-high-contrast',
  dark: 'github-dark-high-contrast',
} as const;

export async function renderAstroCode(
  code: string,
  language: string,
): Promise<string> {
  const { codeToHtml } = await import('shiki');
  return codeToHtml(code, {
    lang: language,
    themes: ASTRO_CODE_THEMES,
    defaultColor: false,
    transformers: [
      {
        pre(node) {
          const className = String(node.properties.class ?? '');
          node.properties.class = className.replace(/shiki/g, 'astro-code');
          node.properties.dataLanguage = language;
          node.properties.style = `${String(node.properties.style ?? '')}; overflow-x: auto;`;
        },
      },
    ],
  });
}
