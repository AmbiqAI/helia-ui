// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * Every parity check records its outcome here as well as failing its test, so
 * one run leaves a count per check and a list of what differs in
 * reports/<check>.json, whichever runner ran it.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Check } from './allowlist.ts';

export interface Outcome {
  id: string;
  status: 'pass' | 'fail' | 'allowed';
  detail?: string;
}

const DIR = join(import.meta.dirname, 'reports');

/**
 * Appends the outcomes recorded since the last call and empties the list.
 * Safe across workers because each writes its own file; a worker's afterAll
 * runs once per batch of tests it is given, so the list is drained rather
 * than written whole each time, which counted earlier batches again.
 */
export function record(
  check: Check,
  worker: string,
  outcomes: Outcome[],
): void {
  mkdirSync(DIR, { recursive: true });
  const file = join(DIR, `${check}.${worker}.json`);
  const previous: Outcome[] = existsSync(file)
    ? JSON.parse(readFileSync(file, 'utf8'))
    : [];
  writeFileSync(
    file,
    JSON.stringify([...previous, ...outcomes.splice(0)], null, 2),
  );
}
