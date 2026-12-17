// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The one thing the reference index shares with the Astro renderer: the anchor
 * a row links to. The index's own contract is asserted in packages/core.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildRefIndex } from '../ref-index-model.ts';
import { buildIndex } from './lib/reference-render.mjs';

const symbol = (name, overrides = {}) => ({
  id: name,
  name,
  kind: 'function',
  language: 'c',
  signature: `void ${name}(void)`,
  summary: `Summary for ${name}.`,
  description: '',
  params: [],
  returns: [],
  raises: [],
  examples: [],
  source: { path: 'Include/arm_nnfunctions.h', line: 10 },
  members: [],
  ...overrides,
});

const MODEL = {
  name: 'heliaCORE',
  language: 'c',
  modules: [
    {
      path: 'heliaCORE',
      name: 'heliaCORE',
      summary: 'The library.',
      description: '',
      symbols: [
        symbol('arm_convolve_s8'),
        symbol('arm_convolve_fp16', {
          source: { path: 'Include/arm_nnfunctions_flt.h', line: 22 },
        }),
        symbol('arm_relu_s16'),
        symbol('arm_q7_to_q15'),
        symbol('arm_nn_types', {
          kind: 'struct',
          members: [symbol('dims', { kind: 'attribute' })],
        }),
      ],
      submodules: [
        {
          path: 'heliaCORE.NN Support',
          name: 'NN Support',
          summary: 'Helpers.',
          description: '',
          symbols: [
            symbol('arm_convolve_wrapper_s8', {
              source: { path: 'Include/arm_nnsupportfunctions.h', line: 4 },
            }),
          ],
          submodules: [],
        },
      ],
    },
  ],
};

test('every row links where the renderer put the symbol', () => {
  const options = { base: '/ns-cmsis-nn/', routePrefix: 'reference/api' };
  const index = buildIndex(MODEL, { ...options, base: '/ns-cmsis-nn/' });
  for (const row of buildRefIndex(MODEL, {
    ...options,
    kinds: [],
    includeMembers: true,
  })) {
    assert.equal(row.href, index.url(row.id), `${row.name} links elsewhere`);
  }
});
