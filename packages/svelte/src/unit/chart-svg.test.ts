// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/*
 * The Svelte renderer's half of the chart tests. The contract's arithmetic
 * (log ticks, margins, when value labels fit, how a value is written) is
 * asserted once, in packages/core; these assert that the drawing honors it:
 * which axis the categories landed on, the order the bars run in inside a
 * group, and where the axis titles go. They mirror the Astro package's
 * chart-plot-spec tests, which assert the same decisions on Plot's options.
 *
 * The fixture is the benchmark shape those tests use -- many categories with
 * long names, three series, ratios spanning more than a decade -- because a
 * three-bar fixture would pass every one of these without exercising it.
 */
import { describe, expect, test } from 'vitest';
import {
  CHART_SERIES_COLORS,
  chartCategoryMargin,
  chartLegendEntries,
} from '@ambiqai/helia-ui-core/chart-plot-spec';
import {
  chartSvg,
  sparklineSvg,
  type ChartSvgOptions,
} from '../lib/chart-svg.ts';

const KERNELS = [
  'packing_rescale_s8',
  'packing_rescale_s16',
  'window_fold_s8',
  'window_fold_s16',
  'stride_gather_s8',
  'stride_gather_s16',
  'accumulate_wide_s8',
  'accumulate_wide_s16',
];

/* Deliberately not alphabetical: the series order is the author's. */
const PATHS = ['vector path', 'scalar path', 'baseline'];

const rows = KERNELS.flatMap((kernel, index) =>
  PATHS.map((path, seat) => ({
    kernel,
    path,
    speedup: seat === 2 ? 1 : 0.8 + ((index * 3 + seat * 5) % 12),
  })),
);

const base: ChartSvgOptions = {
  kind: 'bar',
  data: rows,
  x: 'kernel',
  y: 'speedup',
  series: 'path',
  width: 900,
  height: 640,
  density: 'default',
  title: 'Speedup by kernel',
};

/** The markup of the first `<g data-plot-label="…">` group, nested groups included. */
function group(svg: string, label: string): string {
  const open = svg.indexOf(`<g data-plot-label="${label}"`);
  if (open < 0) return '';
  let depth = 0;
  const tag = /<(\/?)g\b[^>]*?(\/?)>/g;
  tag.lastIndex = open;
  for (let match = tag.exec(svg); match; match = tag.exec(svg)) {
    if (match[2]) continue;
    depth += match[1] ? -1 : 1;
    if (depth === 0) return svg.slice(open, tag.lastIndex);
  }
  throw new Error(`unclosed group ${label}`);
}

const texts = (markup: string) =>
  [...markup.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);

const fills = (markup: string) =>
  [...markup.matchAll(/<rect style="fill: ([^"]+)"/g)].map((m) => m[1]);

const translateX = (text: string) =>
  [...text.matchAll(/<text transform="translate\(([\d.]+),/g)].map((m) =>
    Number(m[1]),
  );

describe('orientation', () => {
  test('a vertical bar chart keeps the categories on the horizontal axis', () => {
    const svg = chartSvg(base);
    expect(texts(group(svg, 'fx-axis tick label'))).toEqual(KERNELS);
    expect(group(svg, 'fy-axis tick label')).toBe('');
    /* The measure is on y and nothing titles it. */
    expect(group(svg, 'y-axis tick label')).not.toBe('');
    expect(group(svg, 'y-axis label')).toBe('');
  });

  test('horizontal moves the categories to the vertical axis', () => {
    const svg = chartSvg({ ...base, orientation: 'horizontal' });
    expect(texts(group(svg, 'fy-axis tick label'))).toEqual(KERNELS);
    expect(group(svg, 'fx-axis tick label')).toBe('');
    expect(group(svg, 'x-axis tick label')).not.toBe('');
  });

  test('a horizontal chart takes its left margin from the longest label', () => {
    const svg = chartSvg({ ...base, orientation: 'horizontal' });
    /* Category labels are right-aligned against the margin, so they all
       sit at the margin's x. */
    const margin = chartCategoryMargin(KERNELS, 900);
    expect(new Set(translateX(group(svg, 'fy-axis tick label')))).toEqual(
      new Set([margin]),
    );
    const longest = Math.max(...KERNELS.map((one) => one.length));
    expect(margin).toBeGreaterThan(longest * 6);
  });

  test('orientation moves the bars only', () => {
    const svg = chartSvg({ ...base, kind: 'line', orientation: 'horizontal' });
    expect(group(svg, 'fx-axis tick label')).toBe('');
    expect(group(svg, 'fy-axis tick label')).toBe('');
    expect(group(svg, 'line')).not.toBe('');
  });
});

describe('series order', () => {
  test('the bars in a group run in series order, not sorted order', () => {
    const bars = group(chartSvg(base), 'bar');
    const first = bars.slice(0, bars.indexOf('</g>'));
    expect(fills(first)).toEqual(CHART_SERIES_COLORS.slice(0, PATHS.length));
    expect(PATHS).not.toEqual([...PATHS].sort());
  });

  test('the legend names the series in the color order of the bands', () => {
    const entries = chartLegendEntries({ data: rows, series: 'path' }, 'auto');
    expect(entries.map((entry) => entry.label)).toEqual(PATHS);
    const bars = group(chartSvg(base), 'bar');
    const first = bars.slice(0, bars.indexOf('</g>'));
    expect(entries.map((entry) => entry.color)).toEqual(fills(first));
  });

  test('a horizontal group takes the same band order', () => {
    const bars = group(chartSvg({ ...base, orientation: 'horizontal' }), 'bar');
    const first = bars.slice(0, bars.indexOf('</g>'));
    expect(fills(first)).toEqual(CHART_SERIES_COLORS.slice(0, PATHS.length));
  });
});

describe('axes', () => {
  test('an axis title is set only where one was asked for', () => {
    const plain = chartSvg(base);
    expect(group(plain, 'y-axis label')).toBe('');
    expect(group(plain, 'fx-axis label')).toBe('');

    const titled = chartSvg({
      ...base,
      axis: { valueLabel: 'Speedup', categoryLabel: 'Routine' },
    });
    expect(texts(group(titled, 'y-axis label')).join('')).toContain('Speedup');
    expect(texts(group(titled, 'fx-axis label')).join('')).toContain('Routine');
  });

  test('a log axis ticks along the 1, 2, 5 sequence from a raised floor', () => {
    const svg = chartSvg({
      ...base,
      scale: { type: 'log', min: 0.5, max: 16 },
    });
    /* d3's log tick format writes the floor in SI notation. */
    expect(texts(group(svg, 'y-axis tick label'))).toEqual([
      '500m',
      '1',
      '2',
      '5',
      '10',
    ]);
  });

  test('the drawing is named for assistive technology', () => {
    const svg = chartSvg({ ...base, subtitle: 'Higher is better' });
    expect(svg).toMatch(/^<svg [^>]*role="img"/);
    expect(svg).toContain('aria-label="Speedup by kernel. Higher is better"');
  });
});

describe('sparkline', () => {
  test('a sparkline is one series with no axes', () => {
    const svg = sparklineSvg({
      kind: 'line',
      values: [1, 3, 2, 5],
      width: 120,
      height: 32,
      color: 'var(--helia-chart-1)',
      marker: true,
      ariaLabel: 'Trend',
    });
    expect(svg).toContain('aria-label="Trend"');
    expect(group(svg, 'line')).not.toBe('');
    expect(svg).not.toContain('axis');
  });
});
