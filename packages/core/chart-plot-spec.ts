// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/**
 * The one description of a HELIA chart, shared by every lane that draws it.
 *
 * The Astro package turns a spec into Observable Plot options (its
 * `chart-plot-spec.ts`), the Svelte package draws it with d3 (`chart-svg.ts`),
 * and both interactive charts read the same value scale. None of them owns the
 * mapping from `kind` to marks, because a bar that groups one way on a page
 * and another way in an app is two charts, not one part.
 *
 * Nothing here draws a title, a subtitle, a legend or a caption: the parts set
 * them in HTML so they come off the package type scale like every other
 * heading on the page. What remains is the contract and the arithmetic every
 * renderer shares, which is why this module imports no renderer.
 */
export type ChartKind = 'line' | 'area' | 'bar' | 'scatter' | 'dot';
export type ChartDensity = 'default' | 'compact' | 'comfortable';
export type ChartLegend = 'auto' | 'none';
export type ChartOrientation = 'vertical' | 'horizontal';
export type ChartScaleType = 'linear' | 'log';

/**
 * The value axis: the measure, wherever the orientation has put it.
 *
 * `min` and `max` are the reader's, not the data's. Given neither, a linear
 * axis is still anchored at zero and nicely rounded, because a bar read
 * against a floating baseline lies.
 */
export interface ChartScale {
  type: ChartScaleType;
  min?: number;
  max?: number;
}

/**
 * Axis titles, for the chart whose subtitle cannot carry the unit -- a ratio,
 * a log axis, anything the reader has to know the units of to read a tick.
 * Left unset, no axis is titled and the subtitle does the work.
 */
export interface ChartAxisTitles {
  /** Titles the measure. */
  valueLabel?: string;
  /** Titles the categories. */
  categoryLabel?: string;
}

/** A rule drawn across the plot at one value on the measure. */
export interface ChartReferenceLine {
  value: number;
  /** Named once, in the first band, rather than once per group. */
  label?: string;
}

/** One row of the chart's data. Keys are the `x`, `y` and `series` props. */
export type ChartRecord = Record<string, unknown>;

/**
 * The series palette, as custom properties rather than resolved colors: an
 * SVG that carries `var()` follows the theme toggle without being redrawn,
 * which is the only way a chart rendered at build can change with the theme.
 *
 * Six is the ceiling the tokens define, and it is already generous -- past
 * three or four hues a legend becomes something the reader has to memorise.
 */
export const CHART_SERIES_COLORS = [
  'var(--helia-chart-1)',
  'var(--helia-chart-2)',
  'var(--helia-chart-3)',
  'var(--helia-chart-4)',
  'var(--helia-chart-5)',
  'var(--helia-chart-6)',
] as const;

export const CHART_GRID = 'var(--helia-chart-grid)';
export const CHART_INK = 'var(--helia-chart-ink)';

/*
 * Plot lays a figure out in pixels, so a build-time render has to pick a width
 * before it knows one. The SVG then scales to whatever box it lands in and
 * keeps this aspect ratio, which is why `width` is part of the contract rather
 * than an implementation detail: pick a width near the one the chart is shown
 * at and the type stays the size it was drawn.
 */
export const CHART_WIDTH = 720;
export const CHART_HEIGHT = 260;

/** Margins and tick counts per density step. */
export const CHART_FRAME = {
  compact: { top: 8, right: 10, bottom: 24, left: 34, ticks: 4, dot: 3 },
  default: { top: 10, right: 12, bottom: 28, left: 42, ticks: 5, dot: 4 },
  comfortable: { top: 14, right: 16, bottom: 34, left: 52, ticks: 6, dot: 5 },
} as const satisfies Record<
  ChartDensity,
  {
    top: number;
    right: number;
    bottom: number;
    left: number;
    ticks: number;
    dot: number;
  }
>;

export const STROKE_WIDTH = 2;
export const AREA_FILL_OPACITY = 0.16;

/*
 * Plot lays out at font-size 10 and the stylesheet sets the tick type from
 * `--helia-text-label`, which is larger. Every measurement taken here -- the
 * left margin a category label needs, the room a value label wants -- is taken
 * at the drawn size rather than Plot's, so a label that fits by this arithmetic
 * fits on the page.
 */
export const TICK_FONT_SIZE = 11;
export const TICK_CHAR_WIDTH = 6.6;
/** Gap between the longest category label and the plot area. */
const CATEGORY_LABEL_GAP = 12;
/** The share of the width the category labels may take before they are cut. */
const CATEGORY_MARGIN_SHARE = 0.45;
/** Room an axis title needs beyond the ticks. */
export const AXIS_TITLE_ROOM = 16;
/** Room a value label needs past the end of its bar. */
export const VALUE_LABEL_GAP = 6;
/** Beyond this many, log ticks are thinned to the decades. */
const MAX_LOG_TICKS = 10;
/** The 1, 2, 5 sequence a log axis is read in. */
const LOG_STEPS = [1, 2, 5];

export const REFERENCE_DASH = '4 3';

export interface ChartSpec {
  kind: ChartKind;
  data: readonly ChartRecord[];
  /** Key on each record for the horizontal position. */
  x: string;
  /** Key on each record for the vertical position. */
  y: string;
  /** Key whose distinct values split the data into series. */
  series?: string;
  height: number;
  width: number;
  density: ChartDensity;
  /** Which way the bars run. `horizontal` puts the categories on the y axis. */
  orientation?: ChartOrientation;
  /** The measure's scale. Linear and anchored at zero when unset. */
  scale?: ChartScale;
  /** Axis titles. Untitled when unset. */
  axis?: ChartAxisTitles;
  /** Writes each bar's value at its end, where the bands leave room for it. */
  valueLabels?: boolean;
  /** How a value is written, on a bar and on a titled or logarithmic axis. */
  valueFormat?: (value: number) => string;
  /** Rules across the measure: a baseline, a target, a budget. */
  referenceLines?: readonly ChartReferenceLine[];
}

/**
 * The distinct values of `series`, in the order the data first mentions them.
 * Plot sorts a categorical domain unless it is given one, and a reader who
 * wrote the rows in a deliberate order meant it.
 */
export function chartSeriesNames(
  data: readonly ChartRecord[],
  series: string | undefined,
): string[] {
  if (!series) return [];
  const names: string[] = [];
  for (const row of data) {
    const value = row[series];
    if (value === undefined || value === null) continue;
    const name = String(value);
    if (!names.includes(name)) names.push(name);
  }
  return names;
}

/** The distinct values of `x`, in data order. The bar band domain. */
function categories(data: readonly ChartRecord[], x: string): string[] {
  const seen: string[] = [];
  for (const row of data) {
    const name = String(row[x]);
    if (!seen.includes(name)) seen.push(name);
  }
  return seen;
}

/**
 * The legend the part renders, or an empty list when there is nothing to name.
 * A chart with one series has a title that already says what the line is.
 */
export function chartLegendEntries(
  spec: Pick<ChartSpec, 'data' | 'series'>,
  legend: ChartLegend,
): { label: string; color: string }[] {
  if (legend === 'none') return [];
  const names = chartSeriesNames(spec.data, spec.series);
  if (names.length < 2) return [];
  return names.map((label, index) => ({
    label,
    color: CHART_SERIES_COLORS[index % CHART_SERIES_COLORS.length],
  }));
}

function seriesRange(count: number): string[] {
  return CHART_SERIES_COLORS.slice(0, Math.max(count, 1)).map(String);
}

/**
 * How a number is written when the spec does not say: enough decimals to tell
 * two neighboring values apart, and none that are only zeros.
 */
export function formatChartValue(value: number): string {
  const size = Math.abs(value);
  const digits = size >= 100 ? 0 : size >= 10 ? 1 : 2;
  const written = value.toFixed(digits);
  return written.includes('.') ? written.replace(/\.?0+$/, '') : written;
}

/** The finite values of `key`, in data order. */
function measures(data: readonly ChartRecord[], key: string): number[] {
  const found: number[] = [];
  for (const row of data) {
    const value = Number(row[key]);
    if (Number.isFinite(value)) found.push(value);
  }
  return found;
}

/* Floating point makes 5e-2 a number with a tail, and a tick labeled
   0.05000000000000001 is worse than any rounding this could hide. */
function exact(value: number): number {
  return Number(value.toPrecision(12));
}

/** The 1, 2 or 5 step at or below `value`, or at or above it. */
function logStep(value: number, direction: 'down' | 'up'): number {
  const decade = Math.pow(10, Math.floor(Math.log10(value)));
  const position = value / decade;
  if (direction === 'down') {
    const step = [...LOG_STEPS].reverse().find((one) => one <= position + 1e-9);
    return exact((step ?? 1) * decade);
  }
  const step = LOG_STEPS.find((one) => one >= position - 1e-9);
  return exact((step ?? 10) * decade);
}

/**
 * The ticks a log axis is read at: 1, 2 and 5 in every decade it spans, thinned
 * to the decades alone once there are more of them than a reader will follow.
 */
export function chartLogTicks(min: number, max: number): number[] {
  if (!(min > 0) || !(max > min)) return [];
  const first = Math.floor(Math.log10(min));
  const last = Math.ceil(Math.log10(max));
  const ticks: number[] = [];
  for (let decade = first; decade <= last; decade += 1) {
    for (const step of LOG_STEPS) {
      const tick = exact(step * Math.pow(10, decade));
      if (tick >= min * (1 - 1e-9) && tick <= max * (1 + 1e-9))
        ticks.push(tick);
    }
  }
  if (ticks.length <= MAX_LOG_TICKS) return ticks;
  return ticks.filter((tick) => {
    const decade = Math.log10(tick);
    return Math.abs(decade - Math.round(decade)) < 1e-9;
  });
}

/** A value scale resolved against the data: what Plot and ECharts both need. */
export interface ChartValueScale {
  type: ChartScaleType;
  /** Set when the reader or the scale type fixed an end of the axis. */
  domain?: [number, number];
  /** The tick values, when the scale type chose them. */
  ticks?: number[];
  /** Why a log axis was refused, for the build log. Set only on a fallback. */
  warning?: string;
}

/**
 * Resolves the value axis.
 *
 * A log scale cannot draw a zero and has no sign, so data that reaches either
 * is drawn linear instead and the caller is told why. Refusing to draw at all
 * would lose a chart over an axis option, and drawing a log axis over a series
 * with a zero in it silently drops the row.
 */
export function chartValueScale(
  data: readonly ChartRecord[],
  key: string,
  scale: ChartScale | undefined,
  zeroBaseline: boolean,
): ChartValueScale {
  const values = measures(data, key);
  const low = values.length > 0 ? Math.min(...values) : 0;
  const high = values.length > 0 ? Math.max(...values) : 1;

  const linear = (warning?: string): ChartValueScale => {
    if (scale?.min === undefined && scale?.max === undefined) {
      return { type: 'linear', ...(warning ? { warning } : {}) };
    }
    const floor = scale.min ?? (zeroBaseline ? Math.min(0, low) : low);
    return {
      type: 'linear',
      domain: [floor, scale.max ?? high],
      ...(warning ? { warning } : {}),
    };
  };

  if (scale?.type !== 'log') return linear();

  const nonPositive = values.some((value) => value <= 0);
  const floor = scale.min ?? (low > 0 ? logStep(low, 'down') : 0);
  if (nonPositive || !(floor > 0)) {
    return linear(
      `chart: a logarithmic ${key} axis needs every value above zero; drawing it linear instead.`,
    );
  }
  const ceiling = scale.max ?? logStep(high, 'up');
  return {
    type: 'log',
    domain: [floor, ceiling],
    ticks: chartLogTicks(floor, ceiling),
  };
}

/**
 * The left margin a horizontal chart's category labels need, from the longest
 * of them. Capped: one runaway label should cost the plot area some of its
 * width, not most of it.
 */
export function chartCategoryMargin(
  labels: readonly string[],
  width: number,
): number {
  const longest = labels.reduce(
    (most, label) => Math.max(most, label.length),
    0,
  );
  const wanted = Math.ceil(longest * TICK_CHAR_WIDTH) + CATEGORY_LABEL_GAP;
  return Math.min(wanted, Math.floor(width * CATEGORY_MARGIN_SHARE));
}

/**
 * Whether the bands are big enough to write a value in.
 *
 * A vertical bar's label is limited by the band's width and a horizontal one's
 * by its height, which is why the two are asked different questions. Labels
 * that do not fit are dropped as a set rather than individually: half a chart
 * labeled reads as a chart with missing data.
 */
export function chartValueLabelsFit({
  horizontal,
  bands,
  extent,
  longest,
}: {
  horizontal: boolean;
  /** Bars across the measure: categories times series. */
  bands: number;
  /** The plot area along the band direction, in pixels. */
  extent: number;
  /** Characters in the longest written value. */
  longest: number;
}): boolean {
  if (bands <= 0) return false;
  const band = extent / bands;
  return horizontal
    ? band >= TICK_FONT_SIZE + 2
    : band >= longest * TICK_CHAR_WIDTH + 4;
}

/** The default box a sparkline is laid out in: a control, not a figure. */
export const SPARKLINE_WIDTH = 120;
export const SPARKLINE_HEIGHT = 32;

export type SparklineKind = 'line' | 'area';

export const SPARKLINE_STROKE_WIDTH = 1.5;
export const SPARKLINE_MARKER_RADIUS = 2.5;
/* Room for the stroke and the end marker, which are drawn on the frame edge
   and would otherwise be halved by it. */
export const SPARKLINE_INSET = 3;

export interface SparklineSpec {
  kind: SparklineKind;
  /** The series, in order. The index is the horizontal position. */
  values: readonly number[];
  width: number;
  height: number;
  /** The one series color, as a `var()` so the drawing follows the theme. */
  color: string;
  /** Draws a dot on the last point. */
  marker: boolean;
}

/* Helpers a renderer needs to stay in step with the arithmetic above: the
   Plot lane in the Astro package builds its scales from the same values. */
export {
  categories as chartCategories,
  measures as chartMeasures,
  seriesRange as chartSeriesRange,
};
