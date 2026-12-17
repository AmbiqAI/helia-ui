// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Converts one helia-ui MDX page to an mdsvex document:
 *
 *   node scripts/port/mdx-to-mdsvex.mjs <in.mdx> <out.md>
 *
 * JSX becomes Svelte (imports into <script>, exports into <script module>,
 * className, comments, client: directives, <Fragment slot> to snippets), the
 * Astro part imports point at the Svelte parts, and @mdsvex/migrate rewrites
 * the CommonMark to PFM (`**strong**` is `*strong*` there, `*em*` is `_em_`).
 * What it cannot convert (`slot=` on an element, `.map()` in markup) is
 * reported for a hand edit. Run `pnpm install --ignore-workspace` in this
 * folder first: it is not a workspace package.
 */
import fs from 'node:fs';
import { migrate_document } from '@mdsvex/migrate';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkMdx from 'remark-mdx';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import { visit } from 'unist-util-visit';

const [input, output] = process.argv.slice(2);
let src = fs.readFileSync(input, 'utf8');
const isMdx = input.endsWith('.mdx');
const tree = unified()
  .use(remarkParse)
  .use(isMdx ? [remarkMdx] : [])
  .use(remarkFrontmatter)
  .use(remarkGfm)
  .parse(src);

const edits = []; // [start, end, text]
const imports = [],
  moduleCode = [];
const protectedRanges = [];
visit(tree, (node) => {
  const p = node.position;
  if (!p) return;
  const s = p.start.offset,
    e = p.end.offset;
  if (
    node.type === 'code' ||
    node.type === 'inlineCode' ||
    node.type === 'yaml'
  )
    protectedRanges.push([s, e]);
  if (node.type === 'mdxjsEsm') {
    for (const stmt of node.data.estree.body) {
      const text = src.slice(stmt.start ?? s + 0, stmt.end);
      (stmt.type === 'ImportDeclaration' ? imports : moduleCode).push(text);
    }
    edits.push([s, e, '']);
  }
  if (
    (node.type === 'mdxFlowExpression' || node.type === 'mdxTextExpression') &&
    /^\s*\/\*[\s\S]*\*\/\s*$/.test(node.value)
  ) {
    edits.push([s, e, `<!--${node.value.trim().slice(2, -2)}-->`]);
  }
});
// estree offsets: remark-mdx esm estree nodes carry start/end relative to the document
const inProtected = (i) => protectedRanges.some(([a, b]) => i >= a && i < b);
edits.sort((a, b) => b[0] - a[0]);
for (const [s, e, t] of edits) src = src.slice(0, s) + t + src.slice(e);
// regex rewrites outside code (recompute protected ranges after edits)
const t2 = unified()
  .use(remarkParse)
  .use(remarkFrontmatter)
  .use(remarkGfm)
  .parse(src);
protectedRanges.length = 0;
visit(t2, (n) => {
  if (
    (n.type === 'code' || n.type === 'inlineCode' || n.type === 'yaml') &&
    n.position
  )
    protectedRanges.push([n.position.start.offset, n.position.end.offset]);
});
const rewrite = (re, fn) => {
  src = src.replace(re, (...m) =>
    inProtected(m[m.length - 2]) ? m[0] : fn(...m),
  );
};
rewrite(/\bclassName=/g, () => 'class=');
rewrite(/\s+client:[a-z]+(=\{[^}]*\}|="[^"]*")?/g, () => '');
/* Paired with a stack, because a bare `<Fragment>` (the shape a Hero headline
   takes in MDX) has no slot and simply unwraps: only the close of a slotted
   one becomes `{/snippet}`. */
{
  const open = [];
  rewrite(
    /<Fragment(?:\s+slot="([\w-]+)")?\s*>|<\/Fragment>/g,
    (match, name) => {
      if (match.startsWith('</')) return open.pop() ? '{/snippet}' : '';
      open.push(Boolean(name));
      return name ? `{#snippet ${name}()}` : '';
    },
  );
}
/* MDX reads braces inside a quoted attribute as text; Svelte reads them as an
   expression. A value holding one becomes a string expression, so
   `sublabel="span={2}"` keeps rendering the braces. */
rewrite(
  /(<[A-Za-z][^<>]*?\s[\w:-]+)="([^"]*\{[^"]*)"/g,
  (_, before, value) => `${before}={${JSON.stringify(value)}}`,
);
/* Starlight's Tabs reads its labels back out of the rendered panels; the
   Svelte port renders its tab list first, so the labels are lifted onto the
   parent here. Sets do not nest in this content, so a flat scan is enough. */
rewrite(/<Tabs(\s[^>]*)?>([\s\S]*?)<\/Tabs>/g, (_, attrs = '', body) => {
  const labels = [...body.matchAll(/<TabItem\s[^>]*?label="([^"]*)"/g)].map(
    (m) => m[1],
  );
  return `<Tabs labels={${JSON.stringify(labels)}}${attrs}>${body}</Tabs>`;
});
const leftovers = [];
rewrite(/\sslot="[\w-]+"/g, (m) => {
  leftovers.push(m);
  return m;
});
rewrite(/\{\s*\w[\w.]*\.map\(/g, (m) => {
  leftovers.push(m);
  return m;
});

/* Starlight's own components come from the site's port of them, one default
   import each, because a Svelte component module has no named exports. */
for (let i = 0; i < imports.length; i++) {
  imports[i] = imports[i].replace(
    /import\s*\{([^}]*)\}\s*from\s*'@astrojs\/starlight\/components';?/,
    (_, names) =>
      names
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean)
        .map((n) => `import ${n} from '#site/starlight/${n}.svelte';`)
        .join('\n  '),
  );
}
let head = '';
if (moduleCode.length)
  head += `<script module>\n${moduleCode.map((c) => '  ' + c.replace(/\n/g, '\n  ')).join('\n')}\n</script>\n\n`;
if (imports.length)
  head += `<script>\n${imports.map((c) => '  ' + c).join('\n')}\n</script>\n\n`;
// put scripts after frontmatter
const fm = src.match(/^---\n[\s\S]*?\n---\n/);
src = fm
  ? fm[0] + '\n' + head + src.slice(fm[0].length).replace(/^\n+/, '')
  : head + src;
src = src.replace(/\n{3,}/g, '\n\n');
// Only the page's own imports, in the script block built above: a page can
// quote an import path inside a code string or a fenced example (the cohesion
// and Python reference pages do), and that text is content.
src = src.replace(/<script>\n[\s\S]*?<\/script>/, (block) =>
  block
    .replace(
      /^([ \t]*import\s[^\n]*from\s*')@ambiqai\/helia-ui\/astro\/([A-Za-z]+)'/gm,
      "$1#lib/parts/$2.svelte'",
    )
    /* The React islands are ported one for one into src/site/islands. */
    .replace(/(?:\.\.\/)+islands\/([A-Za-z]+)/g, '#site/islands/$1.svelte'),
);
// CommonMark -> PFM (mdsvex 1.x): *em* -> _em_, **strong** -> *strong*, ...
const migrated = migrate_document(src, {});
for (const n of migrated.notes ?? [])
  console.error(`${input}:${n.line}:${n.column} ${n.message}`);
src = migrated.code;
// The migrator parses without remark-directive, so it escapes Starlight's
// container directives as text; PFM has them natively, so restore them.
src = src.replace(
  /^(\s*)\\(:{3,})([\w-]*)(?:\\\[(.*?)\\\])?[ \t]*$/gm,
  (_, indent, colons, name, label) =>
    `${indent}${colons}${name}${label === undefined ? '' : `[${label.replace(/\\([\[\]])/g, '$1')}]`}`,
);
fs.writeFileSync(output, src);
if (leftovers.length)
  console.error(
    `${input}: needs manual conversion: ${[...new Set(leftovers)].join(', ')}`,
  );
