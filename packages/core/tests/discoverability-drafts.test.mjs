// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Which pages a production build leaves out. A site's content loader leaves
 * these files out of its bundle, and the writer leaves them out of every
 * artifact, so both have to read `draft` the same way.
 */

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

import { draftSources } from '../discoverability.js';

function withContent(files, use) {
  const dir = mkdtempSync(join(tmpdir(), 'drafts-'));
  try {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    return use(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('only pages whose frontmatter sets draft: true are drafts', () => {
  const drafts = withContent(
    {
      'index.md': '---\ntitle: Home\n---\n',
      'guides/secret.md': '---\ntitle: Secret\ndraft: true\n---\nBody\n',
      'guides/open.mdx': '---\ntitle: Open\ndraft: false\n---\n',
      'notes.md': 'No frontmatter.\n\ndraft: true\n',
      'later.markdown': '---\ndraft: true\n---\n',
      'image.png': 'not a page',
    },
    (dir) => draftSources(dir).map((path) => path.slice(dir.length + 1)),
  );
  assert.deepEqual(
    drafts.map((path) => path.split('\\').join('/')),
    ['guides/secret.md', 'later.markdown'],
  );
});

test('a missing directory has no drafts', () => {
  assert.deepEqual(draftSources(join(tmpdir(), 'no-such-content-dir')), []);
});
