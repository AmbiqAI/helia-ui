#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * helia-ui-svelte-tsref: the tsref reference generator, writing mdsvex pages that
 * compose this package's `Ref*` parts. The flags are helia-ui-tsref's; run with
 * --help for them.
 */

import { runReferenceCli } from '@ambiqai/helia-ui-core/reference/cli';

import { svelteTarget } from './mdsvex.js';

await runReferenceCli('tsref', svelteTarget());
