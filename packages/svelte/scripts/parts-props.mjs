// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Writes src/content/docs/reference/svelte-parts.md, the Svelte part contracts
 * page, from the parts themselves: each part's props type as svelte-package
 * declares it in dist/, the defaults in the part's `$props()` destructure, and
 * the snippets it takes. Run `pnpm run package` first, then
 *
 *   node scripts/parts-props.mjs
 *
 * The "See it rendered" links and the class names in the card family table
 * are not in the parts, so they are kept from the page as it stands.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

const ROOT = new URL('..', import.meta.url).pathname;
const PAGE = join(ROOT, 'src/content/docs/reference/svelte-parts.md');
const DIST = join(ROOT, 'dist/parts');
const SRC = join(ROOT, 'src/lib/parts');

const previous = readFileSync(PAGE, 'utf8');

/* What the page already knows and the parts do not. */
const rendered = new Map();
for (const section of previous.split(/^## /m).slice(1)) {
  const name = section.slice(0, section.indexOf('\n')).trim();
  const link = /^\[See it rendered on [^\n]+$/m.exec(section);
  if (link) rendered.set(name, link[0]);
}
const familyClass = new Map(
  [...previous.matchAll(/^\| `(\w+)` \| `(\.[\w-]+)` \|/gm)].map(
    ([, name, cls]) => [name, cls],
  ),
);
const variantRows = [
  ...previous
    .slice(
      previous.indexOf('## Card variant values'),
      previous.indexOf('\n## ', previous.indexOf('## Card variant values') + 4),
    )
    .matchAll(/^\| `(\w+)` \| `(\w+)` \|/gm),
].map(([, part, prop]) => [part, prop]);

const parts = [
  ...readFileSync(join(SRC, 'index.ts'), 'utf8').matchAll(
    /export \{ default as (\w+) \} from '\.\/\w+\.svelte'/g,
  ),
]
  .map(([, name]) => name)
  .sort((a, b) => a.localeCompare(b));

const code = (text) => `\`${text.replace(/\|/g, '\\|').replace(/\s+/g, ' ')}\``;
const cell = (text) => text.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

/** Splits `a = 1, b = { c, d }, e` at its top-level commas. */
function topLevel(text) {
  const out = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      if (char === '\\') index += 1;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') quote = char;
    else if ('([{'.includes(char)) depth += 1;
    else if (')]}'.includes(char)) depth -= 1;
    else if (char === ',' && depth === 0) {
      out.push(text.slice(start, index));
      start = index + 1;
    }
  }
  out.push(text.slice(start));
  return out.map((piece) => piece.trim()).filter(Boolean);
}

/** The defaults a part's `$props()` destructure gives, by prop name. */
function defaultsOf(name) {
  const source = readFileSync(join(SRC, `${name}.svelte`), 'utf8');
  const defaults = new Map();
  const call = source.indexOf('$props()');
  const before = call === -1 ? '' : source.slice(0, call);
  const open = Math.max(
    before.lastIndexOf('let {'),
    before.lastIndexOf('const {'),
  );
  if (open === -1) return defaults;
  /* The destructure's own closing brace, past any object a default holds. */
  let depth = 0;
  let close = -1;
  for (let index = source.indexOf('{', open); index < call; index += 1) {
    if (source[index] === '{') depth += 1;
    else if (source[index] === '}' && --depth === 0) {
      close = index;
      break;
    }
  }
  if (close === -1) return defaults;
  const body = source
    .slice(source.indexOf('{', open) + 1, close)
    .replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
  for (const entry of topLevel(body)) {
    const equals = entry.indexOf('=');
    if (entry.startsWith('...') || equals === -1) continue;
    const key = entry.slice(0, equals).trim().split(':')[0].trim();
    defaults.set(key, entry.slice(equals + 1).trim());
  }
  return defaults;
}

function describe(name) {
  const file = join(DIST, `${name}.svelte.d.ts`);
  const program = ts.createProgram([file], {
    strict: true,
    skipLibCheck: true,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ESNext,
  });
  const checker = program.getTypeChecker();
  const sourceFile = program.getSourceFile(file);
  const text = sourceFile.text;

  let componentDoc = '';
  let propsNode = null;
  ts.forEachChild(sourceFile, (node) => {
    if (!ts.isVariableStatement(node)) return;
    const declaration = node.declarationList.declarations[0];
    if (declaration.name.getText(sourceFile) !== name) return;
    componentDoc = ts
      .getJSDocCommentsAndTags(node)
      .map((doc) => (typeof doc.comment === 'string' ? doc.comment : ''))
      .join('\n');
    const type = declaration.type;
    if (type && ts.isImportTypeNode(type) && type.typeArguments)
      propsNode = type.typeArguments[0];
  });
  if (!propsNode) throw new Error(`${name}: no Component<Props> declaration`);

  const propsType = checker.getTypeFromTypeNode(propsNode);
  const own = [];
  for (const symbol of checker.getPropertiesOfType(propsType)) {
    const declaration = symbol.declarations?.[0];
    if (!declaration || declaration.getSourceFile() !== sourceFile) continue;
    if (!ts.isPropertySignature(declaration)) continue;
    const resolved = checker.getNonNullableType(
      checker.getTypeOfSymbol(symbol),
    );
    const literals = resolved.isUnion()
      ? resolved.types
          .filter((member) => member.isStringLiteral())
          .map((member) => member.value)
      : [];
    own.push({
      name: symbol.getName(),
      literals,
      type: declaration.type ? declaration.type.getText(sourceFile) : 'unknown',
      optional: Boolean(declaration.questionToken),
      doc: ts.displayPartsToString(symbol.getDocumentationComment(checker)),
    });
  }

  /* The attributes a part forwards: the DOM attribute types its props extend. */
  const inherited = [
    ...new Set(
      [...text.matchAll(/\b(HTML\w*Attributes<\w+>|SVGAttributes<\w+>)/g)].map(
        ([type]) => type,
      ),
    ),
  ];

  /* Object types declared beside the part and named by one of its props. */
  const locals = [];
  ts.forEachChild(sourceFile, (node) => {
    const isInterface = ts.isInterfaceDeclaration(node);
    const isObjectAlias =
      ts.isTypeAliasDeclaration(node) && ts.isTypeLiteralNode(node.type);
    if (!isInterface && !isObjectAlias) return;
    const localName = node.name.getText(sourceFile);
    if (localName === propsNode.getText(sourceFile)) return;
    if (!own.some((prop) => new RegExp(`\\b${localName}\\b`).test(prop.type)))
      return;
    const members = (isInterface ? node.members : node.type.members)
      .filter(ts.isPropertySignature)
      .map((member) => ({
        name: member.name.getText(sourceFile),
        type: member.type ? member.type.getText(sourceFile) : 'unknown',
        optional: Boolean(member.questionToken),
        doc: ts.displayPartsToString(
          checker
            .getSymbolAtLocation(member.name)
            ?.getDocumentationComment(checker) ?? [],
        ),
      }));
    if (members.length > 0) locals.push({ name: localName, members });
  });

  const useFor =
    componentDoc
      .split(/\n\s*\n/)[0]
      ?.replace(/\s+/g, ' ')
      .trim() ?? '';
  return { own, inherited, locals, useFor, defaults: defaultsOf(name) };
}

const isSnippet = (prop) =>
  /\bSnippet\b/.test(prop.type) && !/^string\b/.test(prop.type);
const snippetName = (prop) =>
  prop.name === 'children' ? 'children' : prop.name;

function propTable(props, defaults) {
  const rows = props.map((prop) => {
    const required = !prop.optional && !defaults.has(prop.name);
    const fallback = defaults.has(prop.name)
      ? code(defaults.get(prop.name))
      : '--';
    return `| \`${prop.name}\`${required ? ' (req.)' : ''} | ${code(prop.type)} | ${fallback} | ${cell(prop.doc)} |`;
  });
  return [
    '| Prop | Type | Default | Description |',
    '| --- | --- | --- | --- |',
    ...rows,
  ].join('\n');
}

const described = new Map(parts.map((name) => [name, describe(name)]));

const familyRows = [...familyClass.keys()]
  .filter((name) => described.has(name))
  .map((name) => {
    const { own } = described.get(name);
    const props = own
      .filter((prop) => !isSnippet(prop))
      .map((prop) => `\`${prop.name}\``);
    const snippets = own
      .filter(isSnippet)
      .map((prop) => `\`${snippetName(prop)}\``);
    return `| \`${name}\` | \`${familyClass.get(name)}\` | ${props.join(', ') || 'none'} | ${snippets.join(', ') || 'none'} |`;
  });

const unionValues = (type) =>
  [...type.matchAll(/'([^']+)'/g)]
    .map(([, value]) => `\`${value}\``)
    .join(', ');

const variantTable = variantRows
  .map(([part, propName]) => {
    const info = described.get(part);
    const prop = info?.own.find((candidate) => candidate.name === propName);
    if (!prop) return null;
    const values =
      prop.literals.map((value) => `\`${value}\``).join(', ') ||
      unionValues(prop.type) ||
      cell(prop.type);
    const fallback = info.defaults.get(propName);
    return `| \`${part}\` | \`${propName}\` | ${values} | ${fallback ? code(fallback.replace(/^'|'$/g, '')) : '--'} |`;
  })
  .filter(Boolean);

const sections = parts.map((name) => {
  const { own, inherited, locals, useFor, defaults } = described.get(name);
  const props = own.filter((prop) => !isSnippet(prop));
  const snippets = own.filter(isSnippet);
  const lines = [`## ${name}`, ''];
  if (useFor) lines.push(`*Use it for:* ${useFor}`, '');
  lines.push(
    '```ts',
    `import ${name} from '@ambiqai/helia-ui-svelte/parts/${name}';`,
    '```',
    '',
  );
  lines.push(
    props.length > 0 ? propTable(props, defaults) : '*Props* -- none.',
    '',
  );
  for (const local of locals)
    lines.push(`*${local.name}*`, '', propTable(local.members, new Map()), '');
  if (inherited.length > 0)
    lines.push(
      `Also accepts ${inherited.map((type) => `\`${type}\``).join(', ')}.`,
      '',
    );
  if (snippets.length === 0) lines.push('*Snippets* -- none.', '');
  else {
    lines.push('*Snippets*', '');
    for (const prop of snippets)
      lines.push(
        `- \`${snippetName(prop)}\`${prop.doc ? ` -- ${cell(prop.doc)}` : ''}`,
      );
    lines.push('');
  }
  if (rendered.has(name)) lines.push(rendered.get(name), '');
  return lines.join('\n');
});

const page = `---
title: Svelte part contracts
description: Props, defaults, and snippets for every part exported under @ambiqai/helia-ui-svelte/parts.
---

<!-- Generated by scripts/parts-props.mjs. Edit the parts, not this file. -->

Every part exported under \`@ambiqai/helia-ui-svelte/parts/*\`, read out of the
parts themselves: the props type the package declares, the defaults in the
\`$props()\` destructure, and the snippets each one takes. \`children\` is the
content written between the part's tags; every other snippet is passed with
\`{#snippet name()}\` inside them.

Props marked \`(req.)\` have no default and must be passed. A part that also
lists inherited attributes forwards them to its root element.

## Card family

| Component | Class | Props | Snippets |
| --- | --- | --- | --- |
${familyRows.join('\n')}

## Card variant values

| Component | Prop | Values | Default |
| --- | --- | --- | --- |
${variantTable.join('\n')}

${sections.join('\n')}`;

writeFileSync(PAGE, page.replace(/\n{3,}/g, '\n\n').replace(/\n*$/, '\n'));
console.info(`parts-props: ${parts.length} parts written to ${PAGE}`);
