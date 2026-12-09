#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Runs every parity check, then prints one summary across them: passes,
 * failures and allowlisted differences per check, and each failure by id.
 * Both runners run whatever the first one found, so one report covers all
 * four checks; the exit status is a failure if either runner failed.
 *
 *   pnpm --filter @ambiqai/helia-ui-parity run parity
 */
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const reports = join(root, 'reports');
rmSync(reports, { recursive: true, force: true });

const run = (args) =>
  spawnSync('pnpm', ['exec', ...args], { cwd: root, stdio: 'inherit' }).status;
const statuses = [
  run(['vitest', 'run']),
  run(['playwright', 'test', '--project', 'parity']),
];

const byCheck = new Map();
for (const file of readdirSync(reports).filter((name) =>
  name.endsWith('.json'),
)) {
  const check = file.split('.')[0];
  if (!byCheck.has(check)) byCheck.set(check, []);
  byCheck
    .get(check)
    .push(...JSON.parse(readFileSync(join(reports, file), 'utf8')));
}

const lines = ['# Parity summary', ''];
lines.push('| Check | Pass | Fail | Allowed |', '| --- | ---: | ---: | ---: |');
for (const [check, outcomes] of [...byCheck].sort()) {
  const count = (status) => outcomes.filter((o) => o.status === status).length;
  lines.push(
    `| ${check} | ${count('pass')} | ${count('fail')} | ${count('allowed')} |`,
  );
}
for (const [check, outcomes] of [...byCheck].sort()) {
  const failed = outcomes.filter((o) => o.status === 'fail');
  if (!failed.length) continue;
  lines.push('', `## ${check}: ${failed.length} failing`, '');
  for (const outcome of failed) {
    lines.push(`- \`${outcome.id}\``);
    if (outcome.detail)
      lines.push(
        ...outcome.detail
          .split('\n')
          .slice(0, 12)
          .map((line) => `    ${line}`),
      );
  }
}
const summary = `${lines.join('\n')}\n`;
writeFileSync(join(reports, 'summary.md'), summary);
process.stdout.write(`\n${summary}`);
process.exit(statuses.every((status) => status === 0) ? 0 : 1);
