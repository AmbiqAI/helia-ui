// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The command line the reference generators share: `pyref`, `doxyref` and
 * `tsref`, each reading its tool's dump, mapping it onto the reference model
 * and writing pages and artifacts.
 *
 * Each renderer package ships its own bins over this, naming the page dialect
 * it writes: `helia-ui-pyref` writes Starlight MDX, `helia-ui-svelte-pyref`
 * writes mdsvex. Everything else -- the flags, the manifest, `--check`, the
 * artifacts -- is the same code, so the two never disagree about what a run
 * did. The bins take separate names rather than a `--target` flag because a
 * site installs one renderer package, and a flag whose only valid value is the
 * package it came from is a flag that can only be wrong.
 *
 * `--check` renders in memory and compares against what is on disk, which is
 * the CI gate against a reference that has drifted from the source it
 * documents.
 *
 * No dependencies: this runs from a product repository's CI with nothing
 * installed but the package itself, so it is JavaScript that plain Node loads
 * from node_modules.
 */

import { mkdir, readFile, rm, rmdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

import * as doxygen from './doxyref-extract.js';
import * as griffe from './pyref-extract.js';
import * as typedoc from './tsref-extract.js';
import {
  REFERENCE_MODEL_SCHEMA,
  RENDER_DEFAULTS,
  buildSidebar,
  renderReference,
} from './render.js';

/**
 * @typedef {object} CliTarget
 * @property {string} prefix What the bins are called before the tool name,
 *   such as `helia-ui` for `helia-ui-pyref`.
 * @property {string} sidebar The shell the `--sidebar` fragment is for, as the
 *   usage names it.
 * @property {import('./render.js').PageDialect} dialect How the pages are
 *   spelled.
 * @property {import('./render.js').SidebarLink} [sidebarLink] How the shell
 *   spells a sidebar link; Starlight's by default.
 */

/**
 * The record of what the last run wrote.
 *
 * `--out` used to be emptied before every run, which quietly deleted anything
 * a repository kept in the same directory -- a hand-written index page, a
 * partial in `_`. The manifest means a run removes what it made and nothing
 * else. A directory with no manifest is treated as never generated, so the
 * first run after this change adopts it without deleting a thing.
 */
const MANIFEST_VERSION = 1;

/** The flags every tool takes, ahead of its own. */
const COMMON = {
  out: { type: 'string' },
  public: { type: 'string' },
  base: { type: 'string' },
  site: { type: 'string' },
  sidebar: { type: 'string' },
  'source-root': { type: 'string' },
  'source-url': { type: 'string' },
  commit: { type: 'string' },
  check: { type: 'boolean', default: false },
  quiet: { type: 'boolean', default: false },
  help: { type: 'boolean', default: false },
  'show-root-heading': { type: 'boolean' },
  'heading-level': { type: 'string' },
  'no-separate-signature': { type: 'boolean' },
  'no-show-signature': { type: 'boolean' },
  'route-prefix': { type: 'string' },
};

/** The usage lines every tool shares, between its input and its own options. */
const commonLines = (
  target,
  extension,
  own,
) => `  --out <dir>           directory to write <module path>/index.${extension} into
  --public <dir>        directory to write the JSON and text artifacts into (default public)
  --base <path>         site base path, for cross-reference URLs (default /)
  --site <origin>       origin for the absolute URLs in llms.txt
${own}  --sidebar <file>      write a ${target.sidebar} sidebar fragment as JSON
  --source-root <dir>   strip this prefix from source paths in the model
  --source-url <tmpl>   link template for source, with {path} and {line}
  --commit <sha>        commit of the documented source, recorded in the model
  --check               compare against what is on disk and exit 1 on drift
  --quiet               suppress the per-warning report`;

const renderingLines = (
  defaults,
) => `  --show-root-heading           default ${defaults.showRootHeading}
  --heading-level <n>           default ${defaults.headingLevel}`;

const signatureLines = (
  defaults,
) => `  --no-separate-signature       default separate_signature ${defaults.separateSignature}
  --no-show-signature           default show_signature ${defaults.showSignature}`;

const prefixLine = (defaults) =>
  `  --route-prefix <path>         default ${defaults.routePrefix}\n`;

/**
 * What differs between the three tools: the input they read, the options
 * that belong to their extractor, and how a dump becomes a model.
 */
const TOOLS = {
  pyref: {
    input: 'input',
    source: (values) => resolve(values.input),
    options: {
      input: { type: 'string' },
      package: { type: 'string' },
      'docstring-style': { type: 'string' },
      'no-merge-init-into-class': { type: 'boolean' },
      'members-order': { type: 'string' },
      filter: { type: 'string', multiple: true },
      'no-signature-annotations': { type: 'boolean' },
    },
    usage(target, extension) {
      const d = { ...griffe.DEFAULTS, ...RENDER_DEFAULTS };
      return `${target.prefix}-pyref --input <griffe.json> --out <dir> --base <site base path>

  --input <file>        griffe dump JSON (griffe ${griffe.GRIFFE_VERSION})
${commonLines(
  target,
  extension,
  '  --package <name>      which package in the dump to render\n',
)}

mkdocstrings options, defaulting to the HELIA product-site settings:

  --docstring-style <s>         default ${d.docstringStyle}
${renderingLines(d)}
  --no-merge-init-into-class    default merge_init_into_class ${d.mergeInitIntoClass}
  --members-order <source|alphabetical>  default ${d.membersOrder}
  --filter <pattern>            repeatable; default ${d.filters.join(' ')}
${signatureLines(d)}
  --no-signature-annotations    default show_signature_annotations ${d.showSignatureAnnotations}
${prefixLine(d)}`;
    },
    async prepare(values, die) {
      const DEFAULTS = griffe.DEFAULTS;
      const membersOrder = values['members-order'] ?? DEFAULTS.membersOrder;
      if (!['source', 'alphabetical'].includes(membersOrder)) {
        die('--members-order must be "source" or "alphabetical".');
      }
      const extractOptions = {
        docstringStyle: values['docstring-style'] ?? DEFAULTS.docstringStyle,
        mergeInitIntoClass: !values['no-merge-init-into-class'],
        membersOrder,
        filters: values.filter ?? DEFAULTS.filters,
        showSignatureAnnotations: !values['no-signature-annotations'],
        sourceRoot: values['source-root'] ? resolve(values['source-root']) : '',
        sourceUrl: values['source-url'] ?? '',
      };
      return { extractOptions };
    },
    async read(values, extractOptions, die) {
      if (extractOptions.docstringStyle !== 'google') {
        die(
          `--docstring-style ${extractOptions.docstringStyle} is not supported: the dump is already parsed, so re-dump with "griffe dump <package> --docstyle ${extractOptions.docstringStyle} -f" and the sections will follow.`,
        );
      }
      const inputPath = resolve(values.input);
      let dump;
      try {
        dump = JSON.parse(await readFile(inputPath, 'utf8'));
      } catch (error) {
        die(`Could not read ${inputPath} as JSON: ${error.message}`);
      }
      try {
        return griffe.parseDump(dump, values.package).root;
      } catch (error) {
        if (error instanceof griffe.PyrefSchemaError) die(error.message);
        throw error;
      }
    },
    extractModel: griffe.extractModel,
  },

  doxyref: {
    input: 'xml',
    source: (values) => resolve(values.xml),
    options: {
      xml: { type: 'string' },
      name: { type: 'string' },
      language: { type: 'string' },
    },
    usage(target, extension) {
      const d = { ...doxygen.DEFAULTS, ...RENDER_DEFAULTS };
      return `${target.prefix}-doxyref --xml <dir> --out <dir> --base <site base path>

  --xml <dir>           Doxygen XML output directory (doxygen ${doxygen.DOXYGEN_VERSION})
${commonLines(
  target,
  extension,
  '  --name <library>      the library the reference documents (default PROJECT_NAME)\n  --language <c|cpp>    override the language read from the dump\n',
)}

Rendering options, shared with ${target.prefix}-pyref:

${renderingLines(d)}
${signatureLines(d)}
${prefixLine(d)}`;
    },
    async prepare(values, die) {
      if (values.language && !['c', 'cpp'].includes(values.language)) {
        die('--language must be "c" or "cpp".');
      }
      const extractOptions = {
        language: values.language ?? doxygen.DEFAULTS.language,
        name: values.name ?? doxygen.DEFAULTS.name,
        sourceRoot: values['source-root'] ? resolve(values['source-root']) : '',
        sourceUrl: values['source-url'] ?? '',
      };
      return { extractOptions };
    },
    async read(values, _extractOptions, die) {
      try {
        return await doxygen.readDoxygenXml(resolve(values.xml));
      } catch (error) {
        if (error instanceof doxygen.DoxyrefSchemaError) die(error.message);
        throw error;
      }
    },
    extractModel: doxygen.extractModel,
  },

  tsref: {
    input: 'json',
    source: (values) => resolve(values.json),
    options: {
      json: { type: 'string' },
      name: { type: 'string' },
    },
    usage(target, extension) {
      const d = { ...typedoc.DEFAULTS, ...RENDER_DEFAULTS };
      return `${target.prefix}-tsref --json <file> --out <dir> --base <site base path>

  --json <file>         TypeDoc JSON dump (schema ${typedoc.TYPEDOC_SCHEMA_VERSION}), from typedoc --json
${commonLines(
  target,
  extension,
  '  --name <library>      the library the reference documents (default the package name)\n',
)}

Rendering options, shared with ${target.prefix}-pyref and ${target.prefix}-doxyref:

${renderingLines(d)}
${signatureLines(d)}
${prefixLine(d)}`;
    },
    async prepare(values) {
      const extractOptions = {
        name: values.name ?? typedoc.DEFAULTS.name,
        sourceRoot: values['source-root'] ? resolve(values['source-root']) : '',
        sourceUrl: values['source-url'] ?? '',
      };
      return { extractOptions };
    },
    async read(values, _extractOptions, die) {
      try {
        return await typedoc.readTypedocJson(resolve(values.json));
      } catch (error) {
        if (error instanceof typedoc.TsrefSchemaError) die(error.message);
        throw error;
      }
    },
    extractModel: typedoc.extractModel,
  },
};

/** A file the last run wrote is removed, then any directories it emptied. */
async function removeGenerated(root, relPath) {
  const target = join(root, relPath);
  await rm(target, { force: true });
  let dir = dirname(target);
  while (dir.startsWith(root) && dir !== root) {
    try {
      await rmdir(dir);
    } catch {
      return;
    }
    dir = dirname(dir);
  }
}

/* A path outside the working directory reads better absolute than as a stack
 * of `..` segments, and CI logs are the main reader here. */
const show = (path) => {
  const rel = relative(process.cwd(), path);
  return rel.startsWith('..') ? path : rel;
};

/**
 * Run one generator as a command.
 *
 * @param {'pyref' | 'doxyref' | 'tsref'} name Which generator.
 * @param {CliTarget} target The renderer package the bin belongs to.
 * @param {string[]} [args] The arguments, without the node and script paths.
 */
export async function runReferenceCli(
  name,
  target,
  args = process.argv.slice(2),
) {
  const tool = TOOLS[name];
  if (!tool) throw new Error(`No reference generator named ${name}.`);
  const { dialect } = target;
  const bin = `${target.prefix}-${name}`;
  const MANIFEST = `.${name}-manifest.json`;
  const USAGE = tool.usage(target, dialect.extension);

  const { values } = parseArgs({
    args,
    options: { ...tool.options, ...COMMON },
    allowPositionals: false,
  });

  /** @type {(message: string) => never} */
  const die = (message) => {
    console.error(message);
    process.exit(1);
  };

  if (values.help) {
    console.log(USAGE);
    process.exit(0);
  }
  if (!values[tool.input] || !values.out)
    die(`--${tool.input} and --out are required.\n\n${USAGE}`);

  const headingLevel = Number(
    values['heading-level'] ?? RENDER_DEFAULTS.headingLevel,
  );
  if (!Number.isInteger(headingLevel) || headingLevel < 1 || headingLevel > 4) {
    die('--heading-level must be an integer between 1 and 4.');
  }
  const { extractOptions } = await tool.prepare(values, die);

  const renderOptions = {
    base: values.base ?? RENDER_DEFAULTS.base,
    site: values.site ?? RENDER_DEFAULTS.site,
    routePrefix: values['route-prefix'] ?? RENDER_DEFAULTS.routePrefix,
    headingLevel,
    showRootHeading:
      values['show-root-heading'] ?? RENDER_DEFAULTS.showRootHeading,
    separateSignature: !values['no-separate-signature'],
    showSignature: !values['no-show-signature'],
  };

  const sourcePath = tool.source(values);
  const dump = await tool.read(values, extractOptions, die);
  const { model, warnings: extractWarnings } = tool.extractModel(
    dump,
    extractOptions,
    {
      schema: REFERENCE_MODEL_SCHEMA,
      sourceCommit: values.commit,
    },
  );
  const {
    pages,
    artifacts,
    options: resolvedOptions,
    warnings: renderWarnings,
  } = renderReference(model, renderOptions, dialect);
  const warnings = [...extractWarnings, ...renderWarnings];

  const outDir = resolve(values.out);
  const publicDir = resolve(values.public ?? 'public');

  /** The files a run produces, keyed by the root they are written under. */
  const generated = {
    out: new Map(pages.map((page) => [page.path, page.contents])),
    public: new Map(
      artifacts.map((artifact) => [artifact.path, artifact.contents]),
    ),
  };

  async function readManifest(dir) {
    try {
      const raw = JSON.parse(await readFile(join(dir, MANIFEST), 'utf8'));
      if (raw?.version !== MANIFEST_VERSION) return null;
      return raw;
    } catch {
      return null;
    }
  }

  async function emit(outRoot, publicRoot) {
    const previous = await readManifest(outRoot);
    if (previous) {
      for (const relPath of previous.out ?? []) {
        if (!generated.out.has(relPath))
          await removeGenerated(outRoot, relPath);
      }
      for (const relPath of previous.public ?? []) {
        if (!generated.public.has(relPath))
          await removeGenerated(publicRoot, relPath);
      }
    }

    for (const [root, files] of [
      [outRoot, generated.out],
      [publicRoot, generated.public],
    ]) {
      for (const [relPath, contents] of files) {
        const path = join(root, relPath);
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, contents, 'utf8');
      }
    }

    await mkdir(outRoot, { recursive: true });
    await writeFile(
      join(outRoot, MANIFEST),
      `${JSON.stringify(
        {
          version: MANIFEST_VERSION,
          out: [...generated.out.keys()].sort(),
          public: [...generated.public.keys()].sort(),
        },
        null,
        2,
      )}\n`,
      'utf8',
    );
  }

  async function drifted(root, files) {
    const out = [];
    for (const [relPath, contents] of files) {
      const path = join(root, relPath);
      if (!existsSync(path)) out.push(`missing:  ${relPath}`);
      else if ((await readFile(path, 'utf8')) !== contents)
        out.push(`stale:    ${relPath}`);
    }
    return out;
  }

  if (values.check) {
    const previous = await readManifest(outDir);
    const drift = [
      ...(await drifted(outDir, generated.out)),
      ...(await drifted(publicDir, generated.public)),
    ];
    for (const relPath of previous?.out ?? []) {
      if (!generated.out.has(relPath)) drift.push(`orphaned: ${relPath}`);
    }
    for (const relPath of previous?.public ?? []) {
      if (!generated.public.has(relPath)) drift.push(`orphaned: ${relPath}`);
    }
    if (previous === null) drift.push(`missing:  ${MANIFEST}`);

    if (drift.length > 0) {
      console.error(`${show(outDir)} has drifted from ${show(sourcePath)}:\n`);
      for (const line of drift.slice(0, 50)) console.error(`  ${line}`);
      if (drift.length > 50)
        console.error(`  ... and ${drift.length - 50} more`);
      console.error(`\nRe-run ${bin} without --check and commit.`);
      process.exit(1);
    }
    console.log(
      `${name}: ${pages.length} pages and ${artifacts.length} artifacts up to date.`,
    );
  } else {
    await emit(outDir, publicDir);
    if (values.sidebar) {
      const file = resolve(values.sidebar);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(
        file,
        `${JSON.stringify(buildSidebar(model, resolvedOptions, target.sidebarLink), null, 2)}\n`,
        'utf8',
      );
    }
    console.log(
      `${name}: ${pages.length} pages written to ${show(outDir)}, ${artifacts.length} artifacts to ${show(publicDir)}.`,
    );
  }

  if (warnings.length > 0) {
    const shown = values.quiet ? [] : warnings;
    for (const warning of shown) console.warn(`${name} warning: ${warning}`);
    console.warn(`${name}: ${warnings.length} warnings.`);
  }
}
