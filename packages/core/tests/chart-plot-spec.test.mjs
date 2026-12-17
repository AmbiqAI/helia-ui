// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The chart contract's arithmetic, shared by both renderers: what a log axis
 * ticks at, how wide the category margin grows, when value labels fit, and how
 * a value is written.
 *
 * The fixture is shaped like the benchmark chart the options were written for
 * -- many categories with long names, three series, ratios spanning more than
 * a decade -- because every one of these decisions was made in that shape and
 * a three-bar fixture would pass them all without exercising any of them.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  chartCategoryMargin,
  chartLegendEntries,
  chartLogTicks,
  chartValueLabelsFit,
  chartValueScale,
  formatChartValue,
} from '../chart-plot-spec.ts';

const KERNELS = [
  'packing_rescale_s8',
  'packing_rescale_s16',
  'window_fold_s8',
  'window_fold_s16',
  'stride_gather_s8',
  'stride_gather_s16',
  'accumulate_wide_s8',
  'accumulate_wide_s16',
  'saturate_narrow_s8',
  'saturate_narrow_s16',
  'transpose_block_s8',
  'transpose_block_s16',
  'reduce_rows_s8',
  'reduce_rows_s16',
];

/* Deliberately not alphabetical: the series order is the author's and the
   chart has to keep it. */
const PATHS = ['vector path', 'scalar path', 'baseline'];

const rows = KERNELS.flatMap((kernel, index) =>
  PATHS.map((path, seat) => ({
    kernel,
    path,
    speedup: seat === 2 ? 1 : 0.8 + ((index * 3 + seat * 5) % 12),
  })),
);

const base = {
  kind: 'bar',
  data: rows,
  x: 'kernel',
  y: 'speedup',
  series: 'path',
  width: 900,
  height: 640,
  density: 'default',
};

test('one runaway label cannot take most of the width', () => {
  assert.equal(chartCategoryMargin(['x'.repeat(400)], 900), 405);
});

test('log ticks run 1, 2 and 5 through each decade', () => {
  assert.deepEqual(chartLogTicks(0.5, 16), [0.5, 1, 2, 5, 10]);
  assert.deepEqual(chartLogTicks(1, 20), [1, 2, 5, 10, 20]);
});

test('log ticks thin to the decades when there are too many', () => {
  assert.deepEqual(chartLogTicks(1, 100000), [1, 10, 100, 1000, 10000, 100000]);
});

test('a log scale rounds its own ends to the tick sequence', () => {
  const scale = chartValueScale(rows, 'speedup', { type: 'log' }, true);
  assert.equal(scale.type, 'log');
  assert.deepEqual(scale.domain, [0.5, 20]);
  assert.deepEqual(scale.ticks, [0.5, 1, 2, 5, 10, 20]);
  assert.equal(scale.warning, undefined);
});

test('the reader can fix either end of a log axis', () => {
  const scale = chartValueScale(
    rows,
    'speedup',
    { type: 'log', min: 0.8, max: 16 },
    true,
  );
  assert.deepEqual(scale.domain, [0.8, 16]);
  assert.deepEqual(scale.ticks, [1, 2, 5, 10]);
});

test('a log axis over a zero is drawn linear and says why', () => {
  const zeroed = [
    { kernel: 'a', speedup: 0 },
    { kernel: 'b', speedup: 4 },
  ];
  const scale = chartValueScale(zeroed, 'speedup', { type: 'log' }, true);
  assert.equal(scale.type, 'linear');
  assert.match(scale.warning, /above zero/);
});

test('a log axis over a negative value is drawn linear', () => {
  const signed = [
    { kernel: 'a', speedup: -2 },
    { kernel: 'b', speedup: 4 },
  ];
  assert.equal(
    chartValueScale(signed, 'speedup', { type: 'log' }, true).type,
    'linear',
  );
});

test('value labels are dropped when the bands cannot hold them', () => {
  assert.equal(
    chartValueLabelsFit({
      horizontal: true,
      bands: 42,
      extent: 350,
      longest: 4,
    }),
    false,
  );
  assert.equal(
    chartValueLabelsFit({
      horizontal: true,
      bands: 28,
      extent: 480,
      longest: 4,
    }),
    true,
  );
  assert.equal(
    chartValueLabelsFit({
      horizontal: false,
      bands: 42,
      extent: 846,
      longest: 4,
    }),
    false,
  );
});

test('a value is written with enough decimals to tell two apart', () => {
  assert.equal(formatChartValue(0.82), '0.82');
  assert.equal(formatChartValue(12.25), '12.3');
  assert.equal(formatChartValue(1), '1');
  assert.equal(formatChartValue(1200), '1200');
});
