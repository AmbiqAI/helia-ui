#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Starts a gallery's dev server, requests one page, and fails on what the dev
 * server reports and a build never does: Vite's dependency scan reads every
 * file the routes import, markup included, and a page that builds cleanly can
 * still fail it. The server keeps running after such a failure, so the only
 * evidence is its output.
 *
 *   node scripts/check-dev-server.mjs --filter @ambiqai/helia-ui-svelte --path /helia-ui/svelte/ --dev-arg=--force
 *   node scripts/check-dev-server.mjs --filter @ambiqai/helia-ui-docs --path /helia-ui/ --dev-arg=--ignore-lock
 *
 * `--dev-arg` passes a flag through to the dev server. Vite's `--force` scans
 * and optimizes again rather than reuse a cache, which is the run that fails.
 * `astro dev` detaches into the background when it detects a coding agent
 * unless it is given `--ignore-lock`, and a detached server's output never
 * reaches this check.
 */
import { spawn } from 'node:child_process';
import process from 'node:process';
import { parseArgs } from 'node:util';

export const FAILURES = [
  /Failed to run dependency scan/,
  /\[PARSE_ERROR\]/,
  /Internal server error/,
  /Error while loading config/,
];

/* CI forces color, and the dev servers then wrap the URL and the error lines
   in escape sequences that would split every pattern here. */
const ANSI = /\u001b\[[0-9;]*[A-Za-z]/g;

/** A dev server's output with its color escapes removed. */
export function plain(output) {
  return output.replace(ANSI, '');
}

/** The failure lines in a dev server's output, in order. */
export function failuresIn(output) {
  return plain(output)
    .split(/\r?\n/)
    .filter((line) => FAILURES.some((pattern) => pattern.test(line)));
}

const LOCAL_URL = /Local:?\s+(http:\/\/localhost:\d+)/;

/** The origin a dev server says it is listening on, once it has said so. */
export function localOrigin(output) {
  return LOCAL_URL.exec(plain(output))?.[1];
}

/**
 * Requests `url` and reads its body, both within `deadline` (a time in ms).
 * A stalled answer would otherwise hold the check until CI's own timeout, so
 * running out of time, like a refused request, is an answer: a string that
 * says what happened in place of a status.
 *
 * @param {URL | string} url
 * @param {number} deadline
 * @returns {Promise<number | string>}
 */
export async function requestPage(url, deadline) {
  const remaining = Math.max(0, deadline - Date.now());
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(remaining),
    });
    await response.arrayBuffer();
    return response.status;
  } catch (error) {
    return error?.name === 'TimeoutError'
      ? 'no answer within the timeout'
      : `no answer (${error?.cause?.code ?? error?.message ?? error})`;
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      filter: { type: 'string' },
      path: { type: 'string', default: '/' },
      timeout: { type: 'string', default: '120' },
      'dev-arg': { type: 'string', multiple: true, default: [] },
    },
  });
  if (!values.filter) {
    console.error('check-dev-server: --filter <package> is required.');
    process.exit(2);
  }

  const server = spawn(
    'pnpm',
    ['--filter', values.filter, 'run', 'dev', ...values['dev-arg']],
    { detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: process.env },
  );
  let output = '';
  const collect = (chunk) => {
    output += chunk.toString();
  };
  server.stdout.on('data', collect);
  server.stderr.on('data', collect);
  const stop = () => {
    try {
      process.kill(-server.pid, 'SIGTERM');
    } catch {
      /* already gone */
    }
  };

  const deadline = Date.now() + Number(values.timeout) * 1000;
  let status = 'no server';
  try {
    let origin;
    while (!origin && Date.now() < deadline && server.exitCode === null) {
      origin = localOrigin(output);
      if (!origin) await new Promise((resolve) => setTimeout(resolve, 250));
    }
    if (origin) {
      status = await requestPage(new URL(values.path, origin), deadline);
      /* The scan runs beside the first request; give its report time to land. */
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  } finally {
    stop();
  }

  const failures = failuresIn(output);
  if (status !== 200 || failures.length > 0) {
    console.error(plain(output));
    console.error(
      `check-dev-server: ${values.filter} ${values.path} answered ${status}` +
        (failures.length
          ? `, and its output reports:\n  ${failures.join('\n  ')}`
          : '.'),
    );
    process.exit(1);
  }
  console.log(
    `check-dev-server: ${values.filter} served ${values.path} with a clean startup.`,
  );
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
