// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The site-wide half of discoverability, framework-free: the Astro package's
 * integration and the Svelte package's Vite plugin both call
 * `writeDiscoverability` once their site is built, and each page's head emits
 * the per-page metadata (see ./discoverability-head.ts). Build hooks cannot
 * read a framework's content layer, so rendition text comes from authored
 * files and explicit component sidecars. Outputs depend only on source,
 * sidebar and sidecars to remain byte-stable across builds.
 */

import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
/** @import { RenditionKind } from './rendition.js' */
import { OG_IMAGE_SIZE } from './discoverability-head.js';

export {
  markdownHref,
  ogImageHref,
  OG_IMAGE_SIZE,
  serializeJsonLd,
} from './discoverability-head.js';
import {
  RENDITION_ATTRIBUTE,
  codeFence,
  escapeMarkup,
  inlineLink,
  linkItem,
  linkTarget,
  linkText,
  stripBlockControl,
  stripControl,
  unescapeRendition,
} from './rendition.js';

/**
 * @typedef {object} HeliaDiscoverabilityOptions
 * @property {boolean} [ogImage] Per-page Open Graph image, generated at build. Default `true`.
 * @property {boolean} [jsonLd] WebSite, Organization, TechArticle and BreadcrumbList. Default `true`.
 * @property {boolean} [markdown] `<route>/index.md` renditions and the `alternate` link. Default `true`.
 * @property {boolean} [llms] `llms.txt`, `llms-full.txt` and `content-index.json`. Default `true`.
 */

/**
 * @typedef {object} ResolvedDiscoverability
 * @property {boolean} ogImage
 * @property {boolean} jsonLd
 * @property {boolean} markdown
 * @property {boolean} llms
 */

/**
 * @param {HeliaDiscoverabilityOptions | false | undefined} options
 * @returns {ResolvedDiscoverability}
 */
export function resolveDiscoverability(options) {
  if (options === false) {
    return { ogImage: false, jsonLd: false, markdown: false, llms: false };
  }
  const {
    ogImage = true,
    jsonLd = true,
    markdown = true,
    llms = true,
  } = options ?? {};
  return { ogImage, jsonLd, markdown, llms };
}

/**
 * A sidebar entry as Starlight hands it back from `config:setup`.
 *
 * @typedef {object} SidebarItem
 * @property {string} [label]
 * @property {string} [slug]
 * @property {string} [link]
 * @property {SidebarItem[]} [items]
 * @property {{ directory?: string; collapsed?: boolean }} [autogenerate]
 * @property {boolean} [collapsed]
 */

/**
 * @typedef {object} PageRecord
 * @property {string} slug
 * @property {string} route
 * @property {string} url
 * @property {string} title
 * @property {string | undefined} description
 * @property {string[]} headings
 * @property {string} sourcePath
 * @property {string | null} lastModified
 * @property {string} body
 * @property {string[] | null} sections The sidebar trail down to the page, or `null` if the sidebar omits it.
 * @property {readonly RenditionSidecar[]} sidecars What the built page's own parts stated, in document order.
 */

const CONTENT_EXTENSIONS = ['.md', '.mdx', '.markdown'];

/** @param {string} value */
const toPosix = (value) => value.split(sep).join('/');

/** @param {string} value */
const trimSlashes = (value) => value.replace(/^\/+|\/+$/g, '');

/** @param {string} value */
const xmlEscape = (value) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/* ------------------------------------------------------------------ *
 * Frontmatter
 * ------------------------------------------------------------------ */

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

/** @param {string} value */
const unquote = (value) => {
  const trimmed = value.trim();
  if (trimmed.length < 2) return trimmed;
  const first = trimmed[0];
  if ((first === '"' || first === "'") && trimmed.endsWith(first)) {
    const inner = trimmed.slice(1, -1);
    return first === '"'
      ? inner.replace(/\\"/g, '"')
      : inner.replace(/''/g, "'");
  }
  return trimmed;
};

/*
 * Only the top-level scalars, and only the handful of keys this file reads.
 * A YAML parser is not a dependency the package carries, and a nested block --
 * `hero`, `sidebar`, `head` -- is skipped rather than represented, because an
 * indented line is never a key this needs.
 */
/**
 * @param {string} source
 * @returns {{ data: Record<string, string | boolean>; body: string }}
 */
function readFrontmatter(source) {
  const match = FRONTMATTER.exec(source);
  if (!match) return { data: {}, body: source };

  const lines = match[1].split(/\r?\n/);
  /** @type {Record<string, string | boolean>} */
  const data = {};

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const entry = /^([A-Za-z_][\w-]*):[ \t]*(.*)$/.exec(line);
    if (!entry) continue;

    const key = entry[1];
    const raw = entry[2].trim();

    // A block scalar carries its value on the indented lines that follow it.
    if (raw === '|' || raw === '>' || raw === '|-' || raw === '>-') {
      const folded = raw.startsWith('>');
      /** @type {string[]} */
      const collected = [];
      while (
        index + 1 < lines.length &&
        /^(?:[ \t]+\S|[ \t]*$)/.test(lines[index + 1])
      ) {
        index += 1;
        collected.push(lines[index].trim());
      }
      data[key] = folded
        ? collected.join(' ').replace(/\s+/g, ' ').trim()
        : collected.join('\n').trim();
      continue;
    }

    if (raw === '') continue;
    if (raw === 'true' || raw === 'false') {
      data[key] = raw === 'true';
      continue;
    }
    data[key] = unquote(raw);
  }

  return { data, body: source.slice(match[0].length) };
}

/* ------------------------------------------------------------------ *
 * Markdown rendition
 * ------------------------------------------------------------------ */

const FENCE = /^([ \t]{0,3})(`{3,}|~{3,})(.*)$/;

/**
 * Splits a document into fenced-code and prose runs, in source order.
 *
 * @param {string} body
 * @returns {{ code: boolean; text: string }[]}
 */
export function splitFences(body) {
  const lines = body.split('\n');
  /** @type {{ code: boolean; text: string }[]} */
  const segments = [];
  /** @type {string[]} */
  let buffer = [];
  /** @type {string | null} */
  let fence = null;

  /** @param {boolean} code */
  const flush = (code) => {
    if (buffer.length > 0) segments.push({ code, text: buffer.join('\n') });
    buffer = [];
  };

  for (const line of lines) {
    const match = FENCE.exec(line);
    if (fence === null) {
      if (match) {
        flush(false);
        fence = match[2];
      }
      buffer.push(line);
      continue;
    }
    buffer.push(line);
    if (
      match &&
      match[2].startsWith(fence[0]) &&
      match[2].length >= fence.length &&
      match[3].trim() === ''
    ) {
      flush(true);
      fence = null;
    }
  }
  flush(fence === null ? false : true);
  return segments;
}

const INLINE_CODE = /(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/g;

/*
 * Inline code is the one place a brace, a tag or a comment is content rather
 * than syntax, so every transform below runs with those spans held out and put
 * back afterwards.
 */
/**
 * @param {string} text
 * @param {(masked: string) => string} transform
 * @returns {string}
 */
export function withoutInlineCode(text, transform) {
  /** @type {string[]} */
  const spans = [];
  const masked = text.replace(INLINE_CODE, (match) => {
    spans.push(match);
    return `\u0000${spans.length - 1}\u0000`;
  });
  return transform(masked).replace(
    /\u0000(\d+)\u0000/g,
    (_, index) => spans[Number(index)],
  );
}

const MDX_COMMENT = /\{\s*\/\*[\s\S]*?\*\/\s*\}/g;

/**
 * Drops MDX comments.
 *
 * A comment renders nothing, so a rendition carrying one states something the
 * page does not. It runs before everything else because a comment holds
 * whatever the author commented out -- tags, imports, a whole section -- and
 * none of that should reach a later pass as content.
 *
 * @param {string} text
 * @returns {string}
 */
export function stripComments(text) {
  return withoutInlineCode(text, (masked) => masked.replace(MDX_COMMENT, ''));
}

/**
 * @typedef {object} EsmScan
 * @property {number} depth Open brackets of every kind, carried into the next line.
 * @property {boolean} template Whether the line ended inside a template literal.
 */

/*
 * Bracket depth across one line of JavaScript.
 *
 * Quotes are consumed rather than counted, so a brace inside a string cannot
 * open a block. A template literal is skipped whole, interpolations included:
 * reading them would need a real parser, and skipping them keeps an unbalanced
 * brace inside a template from swallowing the rest of the file.
 */
/**
 * @param {string} line
 * @param {EsmScan} state
 * @returns {EsmScan}
 */
function scanEsm(line, state) {
  let { depth, template } = state;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '\\') {
      index += 1;
      continue;
    }
    if (template) {
      if (char === '`') template = false;
      continue;
    }
    if (char === '`') {
      template = true;
      continue;
    }
    if (char === '"' || char === "'") {
      index += 1;
      while (index < line.length && line[index] !== char) {
        if (line[index] === '\\') index += 1;
        index += 1;
      }
      continue;
    }
    if (char === '/' && line[index + 1] === '/') break;
    if (char === '{' || char === '[' || char === '(') depth += 1;
    else if (char === '}' || char === ']' || char === ')') depth -= 1;
  }

  return { depth: Math.max(0, depth), template };
}

const IMPORT_LINE = /^\s*import\b/;
const IMPORT_BINDING = String.raw`(?:[A-Za-z_$][\w$]*|\*\s+as\s+[A-Za-z_$][\w$]*|\{[^}]*\})`;
/*
 * A whole import statement, as against a sentence that opens with the word.
 * The specifier is quoted and what stands in front of it is a binding rather
 * than a run of words, so a sentence about importing values out of a table is
 * read as the prose it is. The shape is spelled out in the fixtures, not
 * here: an example written as source in a comment is a specifier as far as
 * the boundary check is concerned.
 */
const IMPORT_WHOLE = new RegExp(
  String.raw`^\s*import\s*(?:['"][^'"]*['"]|(?:type\s+)?${IMPORT_BINDING}(?:\s*,\s*${IMPORT_BINDING})?\s+from\s*['"][^'"]*['"])\s*;?\s*$`,
);

/* The specifier of an import is the only quoted thing in it. */
const QUOTED = /['"]/;

const EXPORT_LINE = /^\s*export\b/;
/*
 * The shapes a real export statement takes: something is named and then
 * assigned, called, or given a body. A sentence that opens with the word names
 * nothing, and dropping one deletes the page's own prose -- and, where its
 * brackets do not balance, every line after it as well.
 */
const EXPORT_SHAPES = [
  /^\s*export\s+(?:async\s+)?(?:const|let|var|function|class|type|interface)\s+(?:[A-Za-z_$][\w$]*|\{[^}]*\}|\[[^\]]*\])\s*(?:[=({:<]|extends\b|implements\b)/,
  /^\s*export\s+default\s+(?:[{[]|(?:async\s+)?function\b|class\b|[A-Za-z_$][\w$]*\s*(?:\(|;?\s*$))/,
  /^\s*export\s*[{*]/,
];

/**
 * Drops the ESM at the top of an MDX file, statement by statement.
 *
 * A rendition is markdown for a reader that cannot resolve a module, so the
 * imports are noise and the tags they name are reduced separately. A statement
 * that opens a bracket carries the rest of itself on the lines that follow,
 * and those lines are JavaScript too: the depth is tracked from the opening
 * line through the closing `];` or `}` so that an `export const` publishes no
 * more of its body than an `import` does. See AmbiqAI/helia-ui#143.
 *
 * The unbracketed continuation -- an assignment broken across lines with no
 * bracket to close -- is not tracked, because nothing distinguishes its second
 * line from prose. Inline code is held out first: a prop carrying a code
 * sample holds whole statements of someone else's JavaScript, and none of it
 * is this file's ESM.
 *
 * @param {string} text
 * @returns {string}
 */
export function stripEsm(text) {
  return withoutInlineCode(text, (masked) => {
    /** @type {string[]} */
    const kept = [];
    /* The lines of a statement that has not finished. Nothing is dropped
       until the whole of it is in hand and reads as a statement; a run that
       ends with one still open never held a statement, and its lines go back
       rather than being dropped on a guess that would take the rest of the
       page with them. */
    /** @type {string[]} */
    let pending = [];
    /* What the open statement is waiting for: a module specifier, or the
       bracket that closes a body. */
    /** @type {{ waits: 'specifier' | 'brackets'; scan: EsmScan } | null} */
    let open = null;

    /** @param {boolean} dropped */
    const settle = (dropped) => {
      if (!dropped) kept.push(...pending);
      open = null;
      pending = [];
    };

    for (const line of masked.split('\n')) {
      if (open) {
        pending.push(line);
        /* An import ends at its specifier, which is the only quoted thing in
           it, rather than at a bracket: the `from` clause may sit on a line
           of its own, past the brace that closed the bindings. Until then
           there is nothing to judge the statement on. */
        if (open.waits === 'specifier') {
          if (QUOTED.test(line)) settle(IMPORT_WHOLE.test(pending.join('\n')));
          continue;
        }
        open.scan = scanEsm(line, open.scan);
        if (open.scan.depth === 0 && !open.scan.template) settle(true);
        continue;
      }

      const isImport = IMPORT_LINE.test(line);
      const isExport =
        EXPORT_LINE.test(line) &&
        EXPORT_SHAPES.some((shape) => shape.test(line));
      if (!isImport && !isExport) {
        kept.push(line);
        continue;
      }

      const scanned = scanEsm(line, { depth: 0, template: false });
      const unfinished = scanned.depth > 0 || scanned.template;

      if (isImport) {
        if (IMPORT_WHOLE.test(line)) continue;
        /* A statement that is going to continue has an open brace or a comma
           waiting for the next binding. Anything else that opens with the
           word is a sentence. */
        if (!unfinished && !/,\s*$/.test(line)) {
          kept.push(line);
          continue;
        }
        open = { waits: 'specifier', scan: scanned };
        pending = [line];
        continue;
      }

      if (unfinished) {
        open = { waits: 'brackets', scan: scanned };
        pending = [line];
      }
    }

    return [...kept, ...pending].join('\n');
  });
}

/**
 * The index of the brace closing the group that opens at `start`, or `-1`.
 *
 * Quoted and template spans are consumed rather than counted, the way a line
 * of ESM is: the brace in `{items.join('} ')}` is a character in a string and
 * neither closes the expression nor opens one.
 *
 * @param {string} text
 * @param {number} start
 * @returns {number}
 */
function closingBrace(text, start) {
  let depth = 0;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (char === '\\') {
      index += 1;
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      index += 1;
      while (index < text.length && text[index] !== char) {
        if (text[index] === '\\') index += 1;
        index += 1;
      }
      continue;
    }
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

/**
 * Drops MDX expressions.
 *
 * What `{count}` renders is whatever the page's scope makes of it, and a
 * rendition is read without that scope. The source of the expression is not
 * its value, so publishing it would state something the page never said; the
 * value is a documented loss. Runs after the tags are reduced, so the braces
 * left by then are the page's own and not a component's props. An unbalanced
 * brace is left alone, as is a brace inside inline code or escaped as `\{`.
 *
 * @param {string} text
 * @returns {string}
 */
export function stripExpressions(text) {
  return withoutInlineCode(text, (masked) => {
    let out = '';
    let index = 0;

    while (index < masked.length) {
      const char = masked[index];
      if (char === '\\') {
        out += masked.slice(index, index + 2);
        index += 2;
        continue;
      }
      if (char !== '{') {
        out += char;
        index += 1;
        continue;
      }
      const end = closingBrace(masked, index);
      if (end === -1) {
        out += masked.slice(index);
        break;
      }
      index = end + 1;
    }

    return out;
  });
}

/*
 * A tag, including the wrapped and the expression-bearing forms MDX allows. An
 * attribute value is read as a whole -- a quoted string, or a braced expression
 * one level deep -- rather than as "anything but a bracket", because a prop
 * carrying a code sample holds the brackets of its own markup and a naive scan
 * stops at the first of them, leaving the component's children on the page.
 */
/**
 * @param {number} depth
 * @returns {string}
 */
const braces = (depth) =>
  depth === 0
    ? String.raw`\{[^{}]*\}`
    : String.raw`\{(?:[^{}]|${braces(depth - 1)})*\}`;

/* Three levels reach `items={[{ ... }]}`, the deepest prop the parts take. */
const ATTRIBUTE = String.raw`(?:"[^"]*"|'[^']*'|${braces(3)}|[^<>"'{}])`;
const TAG = new RegExp(
  String.raw`</?[A-Za-z][A-Za-z0-9.:-]*(?:\s${ATTRIBUTE}*?)?/?>`,
  'g',
);

const TAG_NAME = /^<\/?([A-Za-z][A-Za-z0-9.:-]*)/;
const ATTRIBUTE_PAIR = new RegExp(
  String.raw`([A-Za-z_$][\w$.:-]*)(?:\s*=\s*("[^"]*"|'[^']*'|${braces(3)}))?`,
  'g',
);

/** HTML elements with no closing tag, which must not open a nesting level. */
const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

/**
 * @typedef {object} Attribute
 * @property {string | null} text The value when it is a string literal, `null` when it is an expression.
 * @property {string} raw The value as authored, braces included.
 */

/*
 * A prop is a string literal or an expression. `title="x"` and `title={"x"}`
 * are the same string and are read as one; anything else is an expression
 * whose value this pass cannot know, and is carried as raw source for the few
 * renderers that read the source rather than the value.
 */
/**
 * @param {string} raw
 * @returns {Attribute}
 */
function attributeOf(raw) {
  const value = raw.trim();
  if (value.startsWith('"') || value.startsWith("'")) {
    return { text: value.slice(1, -1), raw: value };
  }
  const inner = value.slice(1, -1).trim();
  const quoted =
    (inner.startsWith('"') && inner.endsWith('"')) ||
    (inner.startsWith("'") && inner.endsWith("'"));
  return { text: quoted ? inner.slice(1, -1) : null, raw: value };
}

/**
 * @param {string} tag
 * @returns {Record<string, Attribute>}
 */
function attributesOf(tag) {
  const inner = tag.replace(TAG_NAME, '').replace(/\/?>$/, '');
  /** @type {Record<string, Attribute>} */
  const attributes = {};

  for (const [, name, raw] of inner.matchAll(ATTRIBUTE_PAIR)) {
    attributes[name] =
      raw === undefined ? { text: null, raw: '' } : attributeOf(raw);
  }

  return attributes;
}

/**
 * @typedef {object} ElementNode
 * @property {'element'} type
 * @property {string} name
 * @property {Record<string, Attribute>} attributes
 * @property {TagNode[]} children
 */

/**
 * @typedef {object} TextNode
 * @property {'text'} type
 * @property {string} value
 */

/** @typedef {ElementNode | TextNode} TagNode */

/*
 * The tags and the text between them as a tree.
 *
 * A rendition is built one prose run at a time, and a fenced code block splits
 * a run, so an element whose children hold a fence arrives here with its
 * closing tag in another run. An unclosed element therefore takes the rest of
 * the run as its children, and a closing tag that matches nothing is dropped.
 */
/**
 * @param {string} text
 * @returns {TagNode[]}
 */
function parseTags(text) {
  /** @type {ElementNode} */
  const root = {
    type: 'element',
    name: '',
    attributes: {},
    children: [],
  };
  /** @type {ElementNode[]} */
  const stack = [root];
  let index = 0;

  for (const match of text.matchAll(TAG)) {
    const tag = match[0];
    /* The root is never popped, so the stack is never empty. */
    const open = /** @type {ElementNode} */ (stack.at(-1));
    if (match.index > index) {
      open.children.push({
        type: 'text',
        value: text.slice(index, match.index),
      });
    }
    index = match.index + tag.length;

    const name = TAG_NAME.exec(tag)?.[1] ?? '';
    if (tag.startsWith('</')) {
      const at = stack.findLastIndex((node) => node.name === name);
      if (at > 0) stack.length = at;
      continue;
    }

    /** @type {ElementNode} */
    const element = {
      type: 'element',
      name,
      attributes: attributesOf(tag),
      children: [],
    };
    open.children.push(element);
    if (!tag.endsWith('/>') && !VOID_TAGS.has(name.toLowerCase())) {
      stack.push(element);
    }
  }

  if (index < text.length) {
    /** @type {ElementNode} */ (stack.at(-1)).children.push({
      type: 'text',
      value: text.slice(index),
    });
  }

  return root.children;
}

const TRANSCRIPT_ENTRY = /\{([^{}]*)\}/g;
const ENTRY_TEXT = /\btext\s*:\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/;
const ENTRY_KIND = /\bkind\s*:\s*(?:'([^']*)'|"([^"]*)")/;
const ENTRY_PROMPT = /\bprompt\s*:\s*(?:'([^']*)'|"([^"]*)")/;

/**
 * @param {string} value
 * @returns {string}
 */
const unquoteJs = (value) =>
  value
    .slice(1, -1)
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\(['"\\])/g, '$1');

/*
 * `lines={[{ kind: 'command', text: 'npm run build' }]}` read back as the
 * transcript it renders, prompts included. Only the inline literal form: a
 * transcript imported from a module is not in this file, so there is nothing
 * to render and the component reduces to its children like any other.
 */
/**
 * @param {string | undefined} raw
 * @returns {string | null}
 */
function transcriptOf(raw) {
  if (raw === undefined) return null;
  const entries = [...raw.matchAll(TRANSCRIPT_ENTRY)];
  if (entries.length === 0) return null;

  /** @type {string[]} */
  const lines = [];
  for (const [, body] of entries) {
    const quoted = ENTRY_TEXT.exec(body)?.[1];
    if (quoted === undefined) return null;
    const kindMatch = ENTRY_KIND.exec(body);
    const kind = kindMatch?.[1] ?? kindMatch?.[2];
    const promptMatch = ENTRY_PROMPT.exec(body);
    const prompt = promptMatch?.[1] ?? promptMatch?.[2] ?? '$';
    const value = unquoteJs(quoted);
    lines.push(
      kind === 'command' && prompt !== '' ? `${prompt} ${value}` : value,
    );
  }

  return lines.join('\n');
}

/* ------------------------------------------------------------------ *
 * Rendition sidecars
 * ------------------------------------------------------------------ */

/**
 * One part's own Markdown, as it stated it in the built HTML.
 *
 * @typedef {object} RenditionSidecar
 * @property {RenditionKind} kind
 * @property {string} markdown
 */

const SIDECAR = new RegExp(
  String.raw`<script\b[^>]*\b${RENDITION_ATTRIBUTE}="([^"]*)"[^>]*>([\s\S]*?)</script>`,
  'gi',
);

/* The element the site shell wraps the rendered content in, matched as an element
   rather than as a run of characters: the class name is also in the stylesheet
   the page inlines in its head, which comes first and is not the content. */
const CONTENT_ELEMENT =
  /<([a-zA-Z][\w-]*)\b[^>]*\bclass="[^"]*\bsl-markdown-content\b[^"]*"[^>]*>/;

/*
 * The region of a page that is the page.
 *
 * A part the layout renders -- a header's button, a card in the footer -- is
 * not content the source pass was ever going to see, and reading one back
 * would leave the page with a sidecar more than its source has occurrences and
 * so turn the splice off for that kind. The region therefore ends where the
 * content element does, and `</main>` stands in if the depth walk runs past it.
 */
/**
 * @param {string} html
 * @returns {string}
 */
function contentRegion(html) {
  const open = CONTENT_ELEMENT.exec(html);
  if (!open) return html;

  const start = open.index + open[0].length;
  const nested = new RegExp(`<(/?)${open[1]}\\b`, 'gi');
  nested.lastIndex = start;

  let depth = 1;
  let end = html.length;
  let tag = nested.exec(html);
  while (tag !== null) {
    depth += tag[1] === '/' ? -1 : 1;
    if (depth === 0) {
      end = tag.index;
      break;
    }
    tag = nested.exec(html);
  }

  const main = html.indexOf('</main>', start);
  return html.slice(start, main === -1 ? end : Math.min(end, main));
}

/**
 * The sidecars a built page carries, in document order.
 *
 * @param {string} html
 * @returns {RenditionSidecar[]}
 */
export function collectSidecars(html) {
  return [...contentRegion(html).matchAll(SIDECAR)].map(([, kind, body]) => ({
    kind: /** @type {RenditionKind} */ (kind),
    /* A control character reaches a prop from whatever produced the data
       behind it, and NUL is what the reduction masks inline code with. */
    markdown: stripBlockControl(unescapeRendition(body)).trim(),
  }));
}

/**
 * What the source pass hands each component occurrence, in source order.
 *
 * A kind is spliced only when the page rendered exactly as many sidecars of it
 * as the source has occurrences, because the sequence the two agree on is the
 * only thing that anchors one to the other: a card grid built by mapping over
 * a model is one tag in the source and ten cards on the page, and splicing
 * those in order would file the first card's line under the wrong heading.
 * Where they disagree the source-derived form stands, which loses nothing that
 * was not already lost. See AmbiqAI/helia-ui#167.
 *
 * @typedef {object} SidecarCursor
 * @property {(kind: RenditionKind) => string | null} take The next sidecar of this kind, or `null` to keep the source form.
 * @property {Map<RenditionKind, number>} counts How many occurrences of each kind the source pass has reached.
 * @property {ReadonlySet<string>} foreign Tag names the page imported from somewhere other than this package.
 */

/**
 * @param {readonly RenditionSidecar[]} sidecars
 * @param {ReadonlySet<string>} [foreign]
 * @returns {SidecarCursor}
 */
export function createSidecarCursor(sidecars, foreign = new Set()) {
  /** @type {Map<RenditionKind, string[]>} */
  const queues = new Map();
  /** @type {Map<RenditionKind, number>} */
  const counts = new Map();
  for (const sidecar of sidecars) {
    const queue = queues.get(sidecar.kind);
    if (queue) queue.push(sidecar.markdown);
    else queues.set(sidecar.kind, [sidecar.markdown]);
  }

  return {
    counts,
    foreign,
    take(kind) {
      counts.set(kind, (counts.get(kind) ?? 0) + 1);
      const next = queues.get(kind)?.shift();
      return next === undefined || next === '' ? null : next;
    },
  };
}

const PACKAGE_SPECIFIER = /^@ambiqai\/helia-ui(?:\/|$)/;
const IMPORT_BINDINGS =
  /\bimport\s+(?!type\b)([^;'"]+?)\s+from\s*['"]([^'"]+)['"]/g;

/**
 * The tag names a page bound to something other than one of these parts.
 *
 * `LinkCard` is Starlight's name as well as this package's, and the imports
 * are stripped before the tags are read, so without this a page writing
 * Starlight's card would have its own components counted as occurrences of a
 * part that states nothing, and the count guard would turn the splice off for
 * the whole page. Read off the body before anything is stripped from it.
 *
 * @param {string} body
 * @returns {Set<string>}
 */
export function foreignBindings(body) {
  /** @type {Set<string>} */
  const names = new Set();
  for (const [, clause, specifier] of body.matchAll(IMPORT_BINDINGS)) {
    if (PACKAGE_SPECIFIER.test(specifier)) continue;
    for (const binding of clause.replace(/[{}]/g, ' ').split(',')) {
      const name = binding
        .trim()
        .split(/\s+as\s+|\s+/)
        .pop();
      if (name && /^[A-Z]/.test(name)) names.add(name);
    }
  }
  return names;
}

/**
 * What an element reduced to, and how the text around it must be joined.
 *
 * @typedef {object} Reduction
 * @property {'inline' | 'item' | 'block'} kind `item` is one line of a list; `block` stands alone; `inline` is prose.
 * @property {string} text
 */

/**
 * @param {ElementNode} node
 * @param {string} name
 * @returns {string | undefined}
 */
const literal = (node, name) => node.attributes[name]?.text ?? undefined;

/*
 * A card's title is a heading in the package's own markup -- `LinkCard`
 * defaults to `h3` -- so it is one here too, rather than a level derived from
 * where the card happens to sit.
 */
const CARD_HEADING = '###';

/*
 * The parts that state their own rendition, and the source shape that stands
 * for each one. A component is asked for a sidecar only where it renders one,
 * so the source sequence and the page's stay in step.
 */
/**
 * @param {ElementNode} node
 * @param {SidecarCursor | null} cursor
 * @returns {RenditionKind | null}
 */
function sidecarKind(node, cursor) {
  if (cursor !== null && cursor.foreign.has(node.name)) return null;
  /* `rendition={false}` is a part telling the page that something around it
     states the whole card, so the header renders no block of its own. */
  const stating = node.attributes['rendition'];
  if (
    stating !== undefined &&
    !/^(?:\{true\}|["']?true["']?)$/.test(stating.raw.trim())
  ) {
    return null;
  }
  if (node.name === 'ReferenceBrowser') return 'reference-browser';
  if (node.name === 'AsciiTerminal') return 'terminal';
  if (node.name === 'LinkCard') return 'link-card';
  const linked = node.attributes['href'] !== undefined;
  if (node.name === 'CardHeader' && linked) return 'card';
  if (node.name === 'Button' && linked) return 'button';
  return null;
}

/* The parts whose label is their children rather than a `title` prop. A
   link-bearing one of these is a link, and reducing it to its children alone
   left a page's whole set of calls to action as prose. See
   AmbiqAI/helia-ui#156. */
const LABELED_BY_CHILDREN = new Set([
  'Button',
  'Card',
  'CardHeader',
  'LinkCard',
]);

/**
 * @param {ElementNode} node
 * @param {SidecarCursor | null} cursor
 * @returns {Reduction}
 */
function reduceElement(node, cursor) {
  const children = reduceNodes(node.children, true, cursor);
  const kind = sidecarKind(node, cursor);
  const stated = kind === null ? null : (cursor?.take(kind) ?? null);

  if (node.name === 'AsciiTerminal') {
    if (stated !== null) return { kind: 'block', text: stated };
    const transcript = transcriptOf(node.attributes['lines']?.raw);
    if (transcript !== null) {
      return { kind: 'block', text: codeFence(transcript) };
    }
    return children;
  }

  if (stated !== null) {
    if (kind === 'reference-browser') return { kind: 'block', text: stated };
    /* A button is a word in a sentence's place; a card is a line in a list. */
    return { kind: kind === 'button' ? 'inline' : 'item', text: stated };
  }

  const title = literal(node, 'title');
  const href = literal(node, 'href');
  /* A card's line is a prop as often as it is a child: Starlight's cards take
     `description`, the package's take the line as children. */
  const line = children.text.replace(/\s+/g, ' ').trim();
  const description = line === '' ? literal(node, 'description') : line;

  /* Whatever component carries both a name and a target is a link, whoever
     wrote it: the package's own parts, Starlight's, and a consuming site's
     alike. An element is not: `<a href title>` is already the link it makes,
     and `title` on it is a tooltip rather than the link's name. */
  if (/^[A-Z]/.test(node.name) && title !== undefined && href !== undefined) {
    /* The description here is a reduced run of the page's own markdown, links
       and code spans included, so only a tag opener is held in it. */
    const link = `- [${linkText(title)}](${linkTarget(href)})`;
    return {
      kind: 'item',
      text:
        description === undefined || description === ''
          ? link
          : `${link}: ${escapeMarkup(description)}`,
    };
  }

  /* A `title` prop that is an expression is a value this pass cannot have,
     and the children are the line rather than the name: only a part written
     with no title at all is named by what is inside it, and only where those
     children are text the source states outright. A label still carrying an
     expression is not a name: `{cta.label}` is dropped a pass later, and a
     link made of it would reach a reader as `[](href)`. */
  if (
    href !== undefined &&
    node.attributes['title'] === undefined &&
    LABELED_BY_CHILDREN.has(node.name) &&
    line !== '' &&
    !line.includes('{')
  ) {
    return node.name === 'Button'
      ? { kind: 'inline', text: inlineLink(line, href) }
      : { kind: 'item', text: linkItem(line, href) };
  }

  if (node.name === 'IconRow' && title !== undefined) {
    const titleAs = literal(node, 'titleAs');
    const level = titleAs === 'h2' ? 2 : titleAs === 'h4' ? 4 : 3;
    const heading = `${'#'.repeat(level)} ${stripControl(title)}`;
    const body = children.text.trim();
    return {
      kind: 'block',
      text: body === '' ? heading : `${heading}\n\n${body}`,
    };
  }

  if (node.name === 'Card' && title !== undefined) {
    const body = children.text.trim();
    const heading = `${CARD_HEADING} ${stripControl(title)}`;
    return {
      kind: 'block',
      text: body === '' ? heading : `${heading}\n\n${body}`,
    };
  }

  /* A block diagram is its labels and their nesting, and both are props: the
     children of a Block are more Blocks, never text. Each block is a list
     item and the blocks inside it are indented under it, so the hierarchy the
     page draws is the hierarchy a reader of the rendition gets. */
  if (node.name === 'Block') {
    const label = literal(node, 'label');
    if (label === undefined) return children;
    const sublabel = literal(node, 'sublabel');
    const name = linkText(label);
    const head = href === undefined ? name : `[${name}](${linkTarget(href)})`;
    const line =
      sublabel === undefined
        ? `- ${head}`
        : `- ${head}: ${stripControl(sublabel)}`;
    const inner = children.text.trim();
    const nested = inner === '' ? '' : `\n${inner.replace(/^/gm, '  ')}`;
    return { kind: 'item', text: `${line}${nested}` };
  }

  if (node.name === 'BlockDiagram') {
    const caption = literal(node, 'caption');
    const lead = [title, caption]
      .filter(/** @returns {value is string} */ (value) => value !== undefined)
      .map((value) => stripControl(value))
      .join(': ');
    let body = children.text.trim();
    if (literal(node, 'flow') === 'sequence') {
      let stage = 0;
      body = body
        .split('\n')
        .map((line) => {
          if (line.startsWith('- ')) return `${++stage}. ${line.slice(2)}`;
          return line.startsWith('  ')
            ? `${' '.repeat(String(stage).length)}${line}`
            : line;
        })
        .join('\n');
    }
    if (lead === '') return { kind: 'block', text: body };
    return { kind: 'block', text: body === '' ? lead : `${lead}\n\n${body}` };
  }

  return children;
}

/*
 * Children of an element are indented under it, and that indentation outlives
 * the tags: four spaces in front of a sentence is an indented code block in
 * plain markdown, so a card's title would reach a reader as code. A line
 * inside an element is therefore flattened to the margin.
 */
/**
 * @param {readonly TagNode[]} nodes
 * @param {boolean} inside
 * @param {SidecarCursor | null} cursor
 * @returns {Reduction}
 */
function reduceNodes(nodes, inside, cursor) {
  let out = '';
  /** @type {'none' | 'inline' | 'item' | 'block'} */
  let last = 'none';
  let standalone = false;

  for (const node of nodes) {
    if (node.type === 'text') {
      let value = node.value;
      if (inside) {
        value = value.replace(/\n[ \t]+/g, '\n');
        /* The line may have opened with a tag that is now gone, leaving its
           indentation in front of the first text of the line. */
        if (/(?:^|\n)[ \t]*$/.test(out)) value = value.replace(/^[ \t]+/, '');
      }
      if (value.trim() === '') {
        /* Between two blocks the whitespace is the authoring indentation and
           nothing else, so it goes with the tags it was laid out for. */
        if (last === 'none' || last === 'inline') out += value;
        continue;
      }
      if (last === 'item' || last === 'block') {
        out = `${out.replace(/\s+$/, '')}\n\n`;
      }
      out += value;
      last = 'inline';
      continue;
    }

    const reduced = reduceElement(node, cursor);
    if (reduced.text === '') continue;
    if (reduced.kind === 'inline') {
      out += reduced.text;
      last = 'inline';
      continue;
    }

    standalone = true;
    out = out.replace(/\s+$/, '');
    if (out !== '') {
      out += last === 'item' && reduced.kind === 'item' ? '\n' : '\n\n';
    }
    out += reduced.text;
    last = reduced.kind;
  }

  return { kind: standalone ? 'block' : 'inline', text: out };
}

/**
 * Reduces component and HTML tags to markdown.
 *
 * What a component renders is mostly its children, and dropping the tags is
 * the whole of it. What a card renders is its props: an attribute-only
 * `<LinkCard title href />` has no children at all, so stripping it publishes
 * nothing where the page shows a link and leaves a section index as a list of
 * orphan sentences. Anything carrying both a title and a target is
 * therefore emitted as a list item, and a titled `Card` as a heading over its
 * body. Nesting authored inside an element that renders as one of those goes
 * with it, which is the cheaper of the two losses.
 *
 * A prop whose value is an expression is a documented loss to this pass: its
 * value is the page's to compute and the source is all there is here. A part
 * that states its own rendition is handed back through `cursor`, which is what
 * recovers a transcript or a card built from a record. See AmbiqAI/helia-ui#143
 * and AmbiqAI/helia-ui#167.
 *
 * @param {string} text
 * @param {SidecarCursor | null} [cursor]
 * @returns {string}
 */
export function reduceTags(text, cursor = null) {
  return withoutInlineCode(text, (masked) => {
    /* An attribute list wraps, and the tag with it. A wrapped tag folds back
       onto one line so that a value broken across lines -- a title written
       over two of them -- is one line of markdown and not two. */
    const folded = masked.replace(TAG, (tag) =>
      tag.includes('\n') ? tag.replace(/\s*\n\s*/g, ' ') : tag,
    );
    return reduceNodes(parseTags(folded), false, cursor).text;
  });
}

/**
 * Rewrites a link target onto the deployed site.
 *
 * A relative target resolves against the page's own URL, a root-relative one
 * against the origin -- which already carries the base path, because the site
 * is served under one -- and a bare fragment against the page. Anything with a
 * scheme is left exactly as authored.
 *
 * @param {string} target
 * @param {string} pageUrl
 * @param {string} origin
 * @returns {string}
 */
function absolutize(target, pageUrl, origin) {
  const value = target.trim();
  if (value === '') return target;
  if (/^[a-zA-Z][\w+.-]*:/.test(value)) return target;
  if (value.startsWith('//')) return target;
  if (value.startsWith('#')) return `${pageUrl}${value}`;
  if (value.startsWith('/')) return new URL(value, origin).href;
  return new URL(value, pageUrl).href;
}

/* The pointy form is the one a target holding a parenthesis or a space is
   written in, and it still has to reach the deployed site. */
const INLINE_LINK = /(!?\[[^\]]*\]\()(<[^<>]*>|[^()\s]+)((?:\s+"[^"]*")?\))/g;
const REFERENCE_LINK = /^([ \t]{0,3}\[[^\]]+\]:[ \t]*)(\S+)(.*)$/gm;

/**
 * @param {string} text
 * @param {string} pageUrl
 * @param {string} origin
 * @returns {string}
 */
function resolveLinks(text, pageUrl, origin) {
  /** @type {string[]} */
  const spans = [];
  const masked = text.replace(INLINE_CODE, (match) => {
    spans.push(match);
    return `\u0000${spans.length - 1}\u0000`;
  });
  const linked = masked
    .replace(INLINE_LINK, (_, open, target, close) => {
      const pointy = target.startsWith('<') && target.endsWith('>');
      const value = pointy ? target.slice(1, -1) : target;
      const resolved = absolutize(value, pageUrl, origin);
      return `${open}${pointy ? `<${resolved}>` : resolved}${close}`;
    })
    .replace(
      REFERENCE_LINK,
      (_, open, target, rest) =>
        `${open}${absolutize(target, pageUrl, origin)}${rest}`,
    );
  return linked.replace(
    /\u0000(\d+)\u0000/g,
    (_, index) => spans[Number(index)],
  );
}

/**
 * What a kind turning itself off on one route is worth saying.
 *
 * @typedef {object} SidecarSkip
 * @property {RenditionKind} kind
 * @property {number} source Occurrences the source has.
 * @property {number} page Sidecars the built page carries.
 */

/**
 * The cursor for the splicing pass, once the two sequences are known to agree.
 *
 * The first pass counts what the source says rendered and hands nothing back;
 * a kind the page disagrees with about the count is dropped from the second,
 * so its components keep the form the source alone can prove. A kind that
 * drops out is reported rather than dropped quietly: a consumer whose page
 * lost its transcripts should hear it from the build and not from the
 * artifact.
 *
 * @param {(cursor: SidecarCursor | null) => string} compose
 * @param {readonly RenditionSidecar[]} sidecars
 * @param {ReadonlySet<string>} foreign
 * @param {(skip: SidecarSkip) => void} [onSkipped]
 * @returns {SidecarCursor | null}
 */
function spliceable(compose, sidecars, foreign, onSkipped) {
  if (sidecars.length === 0) return null;

  /** @type {Map<RenditionKind, number>} */

  const totals = new Map();
  for (const sidecar of sidecars) {
    totals.set(sidecar.kind, (totals.get(sidecar.kind) ?? 0) + 1);
  }

  const counted = createSidecarCursor([], foreign);
  compose(counted);

  /** @type {Set<RenditionKind>} */

  const agreed = new Set();
  for (const [kind, page] of totals) {
    const source = counted.counts.get(kind) ?? 0;
    if (source === page) agreed.add(kind);
    else onSkipped?.({ kind, source, page });
  }

  return createSidecarCursor(
    sidecars.filter((sidecar) => agreed.has(sidecar.kind)),
    foreign,
  );
}

/**
 * The markdown rendition of one page: frontmatter gone, links resolved.
 *
 * `mdx` says whether a brace is syntax or a character. In an MDX page it opens
 * an expression and a comment renders nothing; in a plain markdown page both
 * are ordinary text, and dropping them would delete the page's own prose. It
 * defaults to `false`, the answer that changes nothing for a caller that does
 * not know; the plugin passes the page's own extension.
 *
 * @param {string} body
 * @param {object} options
 * @param {string} options.pageUrl
 * @param {string} options.origin
 * @param {string} options.title
 * @param {boolean} [options.mdx]
 * @param {readonly RenditionSidecar[]} [options.sidecars] What the built page's parts stated, in document order.
 * @param {(skip: SidecarSkip) => void} [options.onSidecarSkipped] Told which kind turned itself off, and what the two counts were.
 * @returns {string}
 */
export function renderMarkdown(body, options) {
  const mdx = options.mdx ?? false;
  /** @param {SidecarCursor | null} cursor */
  const compose = (cursor) =>
    splitFences(body)
      .map(({ code, text }) => {
        /* A fenced block is quoted, not authored: a page documenting MDX shows
           a comment and an expression as the syntax they are. */
        if (code) return text;
        const reduced = reduceTags(
          stripEsm(mdx ? stripComments(text) : text),
          cursor,
        );
        return resolveLinks(
          mdx ? stripExpressions(reduced) : reduced,
          options.pageUrl,
          options.origin,
        );
      })
      .join('\n');

  const sidecars = options.sidecars ?? [];
  const rendered = compose(
    spliceable(
      compose,
      sidecars,
      sidecars.length === 0
        ? /** @type {Set<string>} */ (new Set())
        : foreignBindings(body),
      options.onSidecarSkipped,
    ),
  );

  const trimmed = rendered
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const heading = `# ${options.title}`;
  const withHeading = trimmed.startsWith('# ')
    ? trimmed
    : `${heading}\n\n${trimmed}`;
  return `${withHeading}\n`;
}

/**
 * ATX headings outside fenced code, in document order.
 *
 * @param {string} body
 * @returns {string[]}
 */
function headingsOf(body) {
  return splitFences(body)
    .filter(({ code }) => !code)
    .flatMap(({ text }) => text.split('\n'))
    .map((line) => /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line))
    .filter(
      /** @returns {match is RegExpExecArray} */ (match) => match !== null,
    )
    .map((match) => reduceTags(match[2]).trim())
    .filter((heading) => heading !== '');
}

/* ------------------------------------------------------------------ *
 * Open Graph image
 * ------------------------------------------------------------------ */

/*
 * An SVG card rather than a PNG one. Rasterizing text needs a font rasterizer
 * -- satori plus resvg, or a headless browser -- and none of those is in the
 * package's tree; adding one to emit a social preview is not a trade the
 * package makes. Consumers that need a raster card can turn `ogImage` off and
 * supply their own through Starlight's `head` config. See AmbiqAI/helia-ui#62.
 */
const { width: OG_WIDTH, height: OG_HEIGHT } = OG_IMAGE_SIZE;

/* The light token surface, stated literally: the card is served on its own and
   has no stylesheet to read custom properties from. */
const OG_PAPER = '#ffffff';
const OG_INK = '#111318';
const OG_HAIRLINE = '#dfe3e8';
const OG_BRAND = '#0047ba';

/** Roboto's average advance, close enough to break a headline in the right place. */
const OG_ADVANCE = 0.54;

/**
 * @param {string} text
 * @param {number} fontSize
 * @param {number} maxWidth
 * @param {number} maxLines
 * @returns {string[]}
 */
function wrapHeadline(text, fontSize, maxWidth, maxLines) {
  const words = text.split(/\s+/).filter(Boolean);
  /** @type {string[]} */
  const lines = [];
  let line = '';

  for (const word of words) {
    const candidate = line === '' ? word : `${line} ${word}`;
    if (candidate.length * fontSize * OG_ADVANCE <= maxWidth || line === '') {
      line = candidate;
      continue;
    }
    lines.push(line);
    line = word;
    if (lines.length === maxLines) break;
  }
  if (lines.length < maxLines && line !== '') lines.push(line);
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = `${last.replace(/[\s.,;:]+$/, '')}…`;
  }
  return lines;
}

/**
 * The Ambiq mark, re-wrapped as a nested `<svg>` so its own viewBox survives.
 *
 * @param {string} logo
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @returns {string}
 */
function markup(logo, x, y, width) {
  const viewBox = /viewBox="([^"]+)"/.exec(logo)?.[1] ?? '0 328 1280 366';
  const [, , boxWidth, boxHeight] = /** @type {number[]} */ (
    viewBox.split(/\s+/).map(Number)
  );
  const height = width * ((boxHeight ?? 366) / (boxWidth ?? 1280));
  const inner = logo
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '');
  return `<svg x="${x}" y="${y}" width="${width}" height="${height.toFixed(2)}" viewBox="${viewBox}">${inner}</svg>`;
}

/**
 * @param {{ title: string; siteTitle: string; logo: string }} options
 * @returns {string}
 */
export function renderOgImage(options) {
  const fontSize = options.title.length > 42 ? 62 : 76;
  const lines = wrapHeadline(options.title, fontSize, OG_WIDTH - 200, 3);
  const font =
    "Roboto, 'Roboto Variable', 'Helvetica Neue', Helvetica, Arial, sans-serif";
  const baseline = 340 - (lines.length - 1) * (fontSize * 0.6);

  const headline = lines
    .map(
      (line, index) =>
        `<text x="100" y="${(baseline + index * fontSize * 1.2).toFixed(0)}" font-family="${font}" font-size="${fontSize}" font-weight="700" fill="${OG_INK}">${xmlEscape(line)}</text>`,
    )
    .join('');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}" role="img" aria-label="${xmlEscape(`${options.title} — ${options.siteTitle}`)}">`,
    `<rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="${OG_PAPER}"/>`,
    `<rect x="0" y="0" width="${OG_WIDTH}" height="10" fill="${OG_BRAND}"/>`,
    markup(options.logo, 100, 92, 210),
    headline,
    `<rect x="100" y="470" width="${OG_WIDTH - 200}" height="1" fill="${OG_HAIRLINE}"/>`,
    `<text x="100" y="524" font-family="${font}" font-size="30" font-weight="500" fill="${OG_BRAND}">${xmlEscape(options.siteTitle)}</text>`,
    `</svg>`,
    '',
  ].join('\n');
}

/* ------------------------------------------------------------------ *
 * Site-wide artifacts
 * ------------------------------------------------------------------ */

/**
 * @param {string} directory
 * @returns {string[]}
 */
function collectSources(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return collectSources(path);
      return CONTENT_EXTENSIONS.some((extension) =>
        entry.name.endsWith(extension),
      )
        ? [path]
        : [];
    })
    .sort();
}

/**
 * The pages under `directory` whose frontmatter sets `draft: true`, as
 * absolute paths in sorted order.
 *
 * A production build leaves a draft out entirely: not only its route and the
 * artifacts written here, but its compiled module too, which a bundler would
 * otherwise ship as a chunk anyone can fetch. A site's content loader asks
 * this which files to leave out of its glob, so it reads frontmatter the same
 * way this writer does.
 *
 * @param {string} directory
 * @returns {string[]}
 */
export function draftSources(directory) {
  return collectSources(directory).filter(
    (path) => readFrontmatter(readFileSync(path, 'utf8')).data.draft === true,
  );
}

/**
 * @param {string} relativePath
 * @returns {string}
 */
function slugFor(relativePath) {
  let slug = toPosix(relativePath).replace(/\.(?:md|mdx|markdown)$/, '');
  if (slug === 'index') return '';
  if (slug.endsWith('/index')) slug = slug.slice(0, -'/index'.length);
  return slug;
}

/**
 * The commit date of each source file, in one `git log` pass.
 *
 * Per-file `git log` calls would be one process per page; a single walk of the
 * content directory's history costs one. A path outside a work tree, or a
 * checkout with no history, yields nulls rather than a build failure.
 *
 * @param {string} root
 * @param {string} directory
 * @returns {Map<string, string>}
 */
function lastModifiedDates(root, directory) {
  /** @type {Map<string, string>} */
  const dates = new Map();
  /** @type {string} */
  let output;
  /** @type {string} */
  let top;
  try {
    top = execFileSync('git', ['-C', root, 'rev-parse', '--show-toplevel'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    output = execFileSync(
      'git',
      ['-C', root, 'log', '--format=%x00%cI', '--name-only', '--', directory],
      {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        maxBuffer: 64 * 1024 * 1024,
      },
    );
  } catch {
    return dates;
  }

  /** @type {string | null} */
  let current = null;
  for (const line of output.split('\n')) {
    if (line.startsWith('\u0000')) {
      current = line.slice(1).trim();
      continue;
    }
    const path = line.trim();
    if (path === '' || current === null) continue;
    const absolute = toPosix(resolve(top, path));
    if (!dates.has(absolute)) dates.set(absolute, current);
  }
  return dates;
}

/**
 * The configured sidebar, flattened into the section path of each page.
 *
 * @typedef {object} SidebarTrails
 * @property {Map<string, string[]>} named Trail by slug, for a page the sidebar names outright.
 * @property {{ directory: string; trail: string[] }[]} autogenerated Trail by content directory, for pages Starlight expands off disk.
 */

/**
 * Flattens the configured sidebar into the section path of each page.
 *
 * @param {readonly SidebarItem[]} items
 * @param {string} base
 * @returns {SidebarTrails}
 */
export function sidebarTrails(items, base) {
  /** @type {Map<string, string[]>} */
  const named = new Map();
  /** @type {{ directory: string; trail: string[] }[]} */
  const autogenerated = [];
  const basePrefix = `/${trimSlashes(base)}`;

  /**
   * @param {readonly SidebarItem[]} entries
   * @param {string[]} trail
   */
  const walk = (entries, trail) => {
    for (const entry of entries) {
      /* An autogenerated entry carries no label of its own: since Starlight
       * 0.39 it is nested inside the group whose label it takes, and
       * `collapsed` is a display choice with nothing to say about sections. */
      if (typeof entry?.autogenerate?.directory === 'string') {
        autogenerated.push({
          directory: trimSlashes(entry.autogenerate.directory),
          trail,
        });
        continue;
      }
      if (Array.isArray(entry?.items)) {
        walk(entry.items, entry.label ? [...trail, entry.label] : trail);
        continue;
      }
      if (typeof entry?.slug === 'string') {
        named.set(trimSlashes(entry.slug), trail);
        continue;
      }
      if (typeof entry?.link === 'string' && entry.link.startsWith('/')) {
        const stripped = entry.link.startsWith(`${basePrefix}/`)
          ? entry.link.slice(basePrefix.length)
          : entry.link;
        named.set(trimSlashes(stripped), trail);
      }
    }
  };

  walk(items, []);
  return { named, autogenerated };
}

/**
 * The trail down to one page, by slug and by the file it was authored in.
 *
 * A page an autogenerated entry picks up is matched on its path under the
 * content directory, which is what Starlight matches on, and every directory
 * between that entry's own and the file becomes a label: Starlight names an
 * autogenerated subgroup after its directory. Without this a site that
 * declares a group as `{ autogenerate: { directory } }` has every page in it
 * land under the catch-all heading, whatever the sidebar calls the group.
 *
 * @param {{ slug: string; contentPath: string }} page
 * @param {SidebarTrails} trails
 * @returns {string[] | null}
 */
export function trailFor(page, trails) {
  const own = trails.named.get(page.slug);
  if (own) return own;

  const path = toPosix(page.contentPath);
  const withoutExtension = path.replace(/\.[^./]+$/, '');
  const directory = path.includes('/')
    ? path.slice(0, path.lastIndexOf('/'))
    : '';

  /** @type {{ directory: string; trail: string[] } | undefined} */
  let best;
  for (const group of trails.autogenerated) {
    const contains =
      group.directory === '' ||
      withoutExtension === group.directory ||
      path.startsWith(`${group.directory}/`);
    if (!contains) continue;
    /* The deepest entry wins, the way the nested group does in the sidebar. */
    if (!best || group.directory.length > best.directory.length) best = group;
  }
  if (!best) return null;

  const nested = directory
    .split('/')
    .slice(best.directory === '' ? 0 : best.directory.split('/').length)
    .filter(Boolean);
  return [...best.trail, ...nested];
}

const OTHER_SECTION = 'Other pages';

/**
 * The heading a page sits under in llms.txt.
 *
 * `null` is a page the sidebar never names, which is a different thing from a
 * page it names at the top level: the first belongs under a catch-all, the
 * second under the site's own name. A repeated label is collapsed, because a
 * workspace and its only section often carry the same one and "Platform /
 * Platform" names nothing twice.
 *
 * @param {string[] | null} sections
 * @param {string} siteTitle
 * @returns {string}
 */
function sectionName(sections, siteTitle) {
  if (sections === null) return OTHER_SECTION;
  const labels = sections.filter(
    (label, index) => index === 0 || label !== sections[index - 1],
  );
  return labels.length > 0 ? labels.join(' / ') : siteTitle;
}

/**
 * @param {readonly PageRecord[]} pages
 * @param {string} siteTitle
 * @returns {[string, PageRecord[]][]}
 */
function groupBySection(pages, siteTitle) {
  /** @type {Map<string, PageRecord[]>} */
  const groups = new Map();
  for (const page of pages) {
    const name = sectionName(page.sections, siteTitle);
    const bucket = groups.get(name);
    if (bucket) bucket.push(page);
    else groups.set(name, [page]);
  }
  return [...groups];
}

/**
 * @param {readonly PageRecord[]} pages
 * @param {{ title: string; description: string | undefined }} site
 * @returns {string}
 */
function llmsIndex(pages, site) {
  const lines = [`# ${site.title}`, ''];
  if (site.description) lines.push(`> ${site.description}`, '');

  for (const [section, entries] of groupBySection(pages, site.title)) {
    lines.push(`## ${section}`, '');
    for (const page of entries) {
      const description = page.description ? `: ${page.description}` : '';
      lines.push(`- [${page.title}](${page.url}index.md)${description}`);
    }
    lines.push('');
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

/**
 * @param {readonly PageRecord[]} pages
 * @param {string} origin
 * @param {(page: PageRecord) => (skip: SidecarSkip) => void} onSkipped
 * @returns {string}
 */
function llmsFull(pages, origin, onSkipped) {
  return `${pages
    .map((page) => {
      const rendition = renderMarkdown(page.body, {
        pageUrl: page.url,
        origin,
        title: page.title,
        mdx: page.sourcePath.endsWith('.mdx'),
        sidecars: page.sidecars,
        onSidecarSkipped: onSkipped(page),
      });
      return `<!-- ${page.url} -->\n\n${rendition.trimEnd()}`;
    })
    .join('\n\n---\n\n')}\n`;
}

/**
 * @param {readonly PageRecord[]} posts
 * @param {{ title: string; description: string | undefined }} site
 * @param {string} feedUrl
 * @returns {string}
 */
function rssFeed(posts, site, feedUrl) {
  const items = posts
    .map((post) =>
      [
        '    <item>',
        `      <title>${xmlEscape(post.title)}</title>`,
        `      <link>${xmlEscape(post.url)}</link>`,
        `      <guid isPermaLink="true">${xmlEscape(post.url)}</guid>`,
        post.description
          ? `      <description>${xmlEscape(post.description)}</description>`
          : '',
        post.lastModified
          ? `      <pubDate>${new Date(post.lastModified).toUTCString()}</pubDate>`
          : '',
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${xmlEscape(site.title)}</title>`,
    `    <link>${xmlEscape(feedUrl.replace(/rss\.xml$/, ''))}</link>`,
    `    <description>${xmlEscape(site.description ?? site.title)}</description>`,
    `    <atom:link href="${xmlEscape(feedUrl)}" rel="self" type="application/rss+xml"/>`,
    items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}

/*
 * The built page for a route, under either build format: a directory with an
 * index in it, or a file named for the slug.
 */
/**
 * @param {string} outDir
 * @param {string} slug
 * @returns {string | null}
 */
function readRouteHtml(outDir, slug) {
  const parts = slug.split('/').filter(Boolean);
  const candidates = [join(outDir, ...parts, 'index.html')];
  if (parts.length > 0) {
    candidates.push(
      join(outDir, ...parts.slice(0, -1), `${parts.at(-1)}.html`),
    );
  }
  for (const candidate of candidates) {
    if (existsSync(candidate)) return readFileSync(candidate, 'utf8');
  }
  return null;
}

/**
 * @param {string} directory
 * @param {string} name
 * @param {string} contents
 */
function write(directory, name, contents) {
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, name), contents, 'utf8');
}

/* Beside this module in source, one directory up in the compiled copy a
   release carries for Node to load from node_modules. */
/** @returns {URL} */
function packagedLogo() {
  const beside = new URL('./ambiq-logo.svg', import.meta.url);
  return existsSync(beside)
    ? beside
    : new URL('../ambiq-logo.svg', import.meta.url);
}

/**
 * @typedef {object} DiscoverabilityBuild
 * @property {string} root The project root, for the source paths and the git history.
 * @property {string} contentDir The directory of the docs pages.
 * @property {string} outDir The built site.
 * @property {string} site The deploy origin or any absolute URL on it.
 * @property {string} base The base path, `/helia-ui`.
 * @property {string} siteTitle
 * @property {string} [siteDescription]
 * @property {readonly SidebarItem[]} sidebar
 * @property {ResolvedDiscoverability} [resolved]
 * @property {(body: string) => string} [readBody] Puts an authored body into the MDX form the rendition logic reads. A framework whose pages are written in another dialect (mdsvex) supplies it.
 * @property {(sourcePath: string) => boolean} [mdx] Whether a source is read as MDX. By extension when unset.
 * @property {boolean} [sitemap] Writes `sitemap-index.xml` and `sitemap-0.xml`. Off for Starlight, which installs `@astrojs/sitemap` and runs it after this step.
 * @property {string} [blogDir] A blog collection, published as `rss.xml` when the directory exists.
 * @property {string} [logo] SVG markup for the Open Graph card. The Ambiq logo when unset.
 * @property {(message: string) => void} [warn] Where a skipped sidecar is reported.
 */

/**
 * @typedef {object} DiscoverabilityResult
 * @property {number} routes
 * @property {boolean} rss
 */

/**
 * Writes the Markdown renditions, Open Graph cards, `llms.txt`,
 * `llms-full.txt`, `content-index.json`, `robots.txt` and, where asked, the
 * sitemap and the RSS feed into a built site.
 *
 * @param {DiscoverabilityBuild} options
 * @returns {DiscoverabilityResult}
 */
export function writeDiscoverability(options) {
  const resolved = options.resolved ?? resolveDiscoverability(undefined);
  const { root, contentDir, outDir } = options;
  const origin = new URL(options.site).origin;
  const base = `${options.base.replace(/\/+$/, '')}/`;
  const site = {
    title: options.siteTitle,
    description: options.siteDescription,
  };
  const warn = options.warn ?? ((message) => console.warn(message));
  const readBody = options.readBody ?? ((body) => body);
  const isMdx = options.mdx ?? ((sourcePath) => sourcePath.endsWith('.mdx'));

  const dates = lastModifiedDates(root, contentDir);
  const trails = sidebarTrails(options.sidebar, base);
  /* The sidecars are only read for the artifacts that carry a rendition; a
     site that turns both off pays nothing for the pass over the HTML. */
  const renditions = resolved.markdown || resolved.llms;

  /** @type {string[]} */
  const undocumented = [];
  /** @type {PageRecord[]} */
  const pages = [];

  for (const path of collectSources(contentDir)) {
    const source = readFileSync(path, 'utf8');
    const { data, body: authored } = readFrontmatter(source);

    // A production build drops drafts, so an artifact that named one would
    // advertise a route the deploy does not serve.
    if (data.draft === true) continue;

    const body = readBody(authored);
    const contentPath = toPosix(relative(contentDir, path));
    const slug =
      typeof data.slug === 'string' && data.slug !== ''
        ? trimSlashes(data.slug)
        : slugFor(contentPath);
    const route = slug === '' ? base : `${base}${slug}/`;
    const sourcePath = toPosix(relative(root, path));
    const title =
      typeof data.title === 'string' ? data.title : slug || site.title;
    const description =
      typeof data.description === 'string' ? data.description : undefined;

    if (!description && data.descriptionOptional !== true)
      undocumented.push(sourcePath);

    const html = renditions ? readRouteHtml(outDir, slug) : null;

    pages.push({
      slug,
      route,
      url: `${origin}${route}`,
      title,
      description,
      headings: headingsOf(body),
      sourcePath,
      lastModified: dates.get(toPosix(path)) ?? null,
      body,
      sections: trailFor({ slug, contentPath }, trails),
      sidecars: html === null ? [] : collectSidecars(html),
    });
  }

  if (undocumented.length > 0) {
    throw new Error(
      `${undocumented.length} page${undocumented.length === 1 ? ' has' : 's have'} no ` +
        '`description` frontmatter. A page with no description has no search result and ' +
        'no llms.txt line. Add one, or set `descriptionOptional: true` on a page whose ' +
        'title is the whole of it:\n' +
        undocumented.map((path) => `  - ${path}`).join('\n'),
    );
  }

  /* One line per route and kind, however many artifacts are rendered from it:
     a kind that turns itself off is one fact about the page. */
  /** @type {Set<string>} */
  const warned = new Set();
  /**
   * @param {PageRecord} page
   * @returns {(skip: SidecarSkip) => void}
   */
  const reportSkips =
    (page) =>
    ({ kind, source, page: rendered }) => {
      const key = `${page.route} ${kind}`;
      if (warned.has(key)) return;
      warned.add(key);
      warn(
        `${page.route} carries ${rendered} ${kind} rendition sidecar${rendered === 1 ? '' : 's'} ` +
          `where its source has ${source}, so its ${kind} components keep the form the source alone can prove. ` +
          'A set of them built from a model is the usual reason: compose that part of the rendition in the site.',
      );
    };

  // Sidebar order first, then anything the sidebar does not name, by slug:
  // both halves are stable, so the artifacts are byte-stable.
  const ordered = [...trails.named.keys()]
    .map((slug) => pages.find((page) => page.slug === slug))
    .filter(/** @returns {page is PageRecord} */ (page) => page !== undefined);
  const remaining = pages
    .filter((page) => !ordered.includes(page))
    .sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  const routes = [...ordered, ...remaining];

  if (resolved.markdown) {
    for (const page of routes) {
      write(
        join(outDir, ...page.slug.split('/').filter(Boolean)),
        'index.md',
        renderMarkdown(page.body, {
          pageUrl: page.url,
          origin,
          title: page.title,
          mdx: isMdx(page.sourcePath),
          sidecars: page.sidecars,
          onSidecarSkipped: reportSkips(page),
        }),
      );
    }
  }

  if (resolved.ogImage) {
    const logo = options.logo ?? readFileSync(packagedLogo(), 'utf8');
    for (const page of routes) {
      write(
        join(outDir, ...page.slug.split('/').filter(Boolean)),
        'og.svg',
        renderOgImage({ title: page.title, siteTitle: site.title, logo }),
      );
    }
  }

  if (resolved.llms) {
    write(outDir, 'llms.txt', llmsIndex(routes, site));
    write(outDir, 'llms-full.txt', llmsFull(routes, origin, reportSkips));
    write(
      outDir,
      'content-index.json',
      `${JSON.stringify(
        {
          site: origin,
          base,
          title: site.title,
          description: site.description ?? null,
          routes: routes.map((page) => ({
            route: page.route,
            url: page.url,
            title: page.title,
            description: page.description ?? null,
            section: sectionName(page.sections, site.title),
            headings: page.headings,
            markdown: `${page.route}index.md`,
            sourcePath: page.sourcePath,
            lastModified: page.lastModified,
          })),
        },
        null,
        2,
      )}\n`,
    );
  }

  if (options.sitemap) {
    /* @astrojs/sitemap's shape, one index and one chunk, so the URL every
       page links to is the same whichever framework built the site. */
    const urls = routes.map((page) => page.url).sort();
    write(
      outDir,
      'sitemap-0.xml',
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">' +
        urls.map((url) => `<url><loc>${xmlEscape(url)}</loc></url>`).join('') +
        '</urlset>',
    );
    write(
      outDir,
      'sitemap-index.xml',
      `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${origin}${base}sitemap-0.xml</loc></sitemap></sitemapindex>`,
    );
  }

  /*
   * GitHub Pages reads robots.txt from the root of the uploaded artifact
   * rather than from under the base path, which is also where a site that
   * writes its own puts it. One that already has one keeps it.
   */
  const robots = join(outDir, 'robots.txt');
  if (!existsSync(robots)) {
    write(
      outDir,
      'robots.txt',
      `User-agent: *\nAllow: /\n\nSitemap: ${origin}${base}sitemap-index.xml\n`,
    );
  }

  const rss = options.blogDir !== undefined && existsSync(options.blogDir);
  if (rss) {
    const blogDir = /** @type {string} */ (options.blogDir);
    const posts = collectSources(blogDir).map((path) => {
      const { data, body } = readFrontmatter(readFileSync(path, 'utf8'));
      const slug = `blog/${slugFor(relative(blogDir, path))}`;
      return /** @satisfies {PageRecord} */ ({
        slug,
        route: `${base}${slug}/`,
        url: `${origin}${base}${slug}/`,
        title: typeof data.title === 'string' ? data.title : slug,
        description:
          typeof data.description === 'string' ? data.description : undefined,
        headings: [],
        sourcePath: toPosix(relative(root, path)),
        lastModified: dates.get(toPosix(path)) ?? null,
        body,
        sections: ['Blog'],
        sidecars: [],
      });
    });
    write(outDir, 'rss.xml', rssFeed(posts, site, `${origin}${base}rss.xml`));
  }

  return { routes: routes.length, rss };
}
