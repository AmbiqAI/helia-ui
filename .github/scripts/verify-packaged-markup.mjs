#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Compares each component a consumer installed from the Svelte package with
 * the source it was packaged from:
 *
 *   node .github/scripts/verify-packaged-markup.mjs --consumer /tmp/consumer
 *
 * svelte-package rewrites a component as it copies it, and one of its
 * rewrites strips a `type` or `lang` attribute from anything that reads as a
 * `<script` or `<style` tag, strings in the component's code included. A
 * shell built its structured data's `<script type="application/ld+json">`
 * from a string and shipped without the type: the gallery, which compiles
 * the source, was fine, and every consuming site ran the JSON as JavaScript.
 * So every `type=` and `lang=` the source writes has to reach the installed
 * file.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

const ATTRIBUTE = /\b(?:type|lang)=(["'])[^"'\n]*\1/g;

/** Each `type=` and `lang=` written in a file, with how often. */
function attributes(text) {
  const counts = new Map();
  for (const [match] of text.matchAll(ATTRIBUTE))
    counts.set(match, (counts.get(match) ?? 0) + 1);
  return counts;
}

function svelteFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return svelteFiles(full);
    return entry.name.endsWith('.svelte') ? [full] : [];
  });
}

/**
 * The attributes the packaged components lost, one line per file and
 * attribute; none when every one arrived.
 *
 * @param {string} distDir the installed package's `dist/`
 * @param {string} sourceDir the package's `src/lib/`
 * @returns {string[]}
 */
export function lostAttributes(distDir, sourceDir) {
  const problems = [];
  for (const shipped of svelteFiles(distDir)) {
    const path = relative(distDir, shipped);
    const source = join(sourceDir, path);
    if (!existsSync(source)) continue;
    const before = attributes(readFileSync(source, 'utf8'));
    const after = attributes(readFileSync(shipped, 'utf8'));
    for (const [attribute, count] of before) {
      const kept = after.get(attribute) ?? 0;
      if (kept < count)
        problems.push(
          `${path.split('\\').join('/')}: ${attribute} written ${count} time(s), shipped ${kept}.`,
        );
    }
  }
  return problems;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { values } = parseArgs({
    options: { consumer: { type: 'string' } },
  });
  if (!values.consumer) {
    console.error('verify-packaged-markup: --consumer <dir> is required.');
    process.exit(2);
  }
  const dist = resolve(
    values.consumer,
    'node_modules',
    '@ambiqai',
    'helia-ui-svelte',
    'dist',
  );
  const source = join(
    import.meta.dirname,
    '..',
    '..',
    'packages',
    'svelte',
    'src',
    'lib',
  );
  if (!existsSync(dist)) {
    console.error(`verify-packaged-markup: no installed dist/ at ${dist}.`);
    process.exit(1);
  }
  const problems = lostAttributes(dist, source);
  if (problems.length > 0) {
    console.error('svelte-package dropped attributes the source writes:');
    for (const problem of problems) console.error(`  ${problem}`);
    process.exit(1);
  }
  console.log(
    `verify-packaged-markup: ${svelteFiles(dist).length} components keep every type and lang attribute.`,
  );
}
