// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/**
 * A HELIA chart drawn with d3's scales and shapes, as an SVG string.
 *
 * helia-ui drew these with Observable Plot against a headless DOM. This is the
 * same drawing without the chart library: d3-scale places every mark, d3-shape
 * writes the lines and areas, and the markup is assembled as text, so the one
 * function runs at build (no DOM) and in the browser alike.
 *
 * The layout follows Plot's own defaults to the pixel, because a page that
 * moves from one renderer to the other should not reflow: band scales pad 0.1
 * and round, facets pad 0.1 between and nothing outside, a vertical axis aims
 * for a tick every 35 pixels and a horizontal one every 80, and tick labels sit
 * 9 pixels off the frame. Where a number below looks arbitrary, it is Plot's.
 *
 * Colors stay `var()` references in inline styles, so the theme toggle moves a
 * chart that is never redrawn.
 */
import { ascending, extent } from 'd3-array';
import {
  scaleBand,
  scaleLinear,
  scaleLog,
  scalePoint,
  type ScaleBand,
  type ScaleLinear,
  type ScaleLogarithmic,
  type ScalePoint,
} from 'd3-scale';
import { area, curveMonotoneX, line } from 'd3-shape';

import {
  AREA_FILL_OPACITY,
  AXIS_TITLE_ROOM,
  CHART_FRAME,
  CHART_GRID,
  CHART_INK,
  CHART_SERIES_COLORS,
  REFERENCE_DASH,
  SPARKLINE_INSET,
  SPARKLINE_MARKER_RADIUS,
  SPARKLINE_STROKE_WIDTH,
  STROKE_WIDTH,
  TICK_CHAR_WIDTH,
  TICK_FONT_SIZE,
  VALUE_LABEL_GAP,
  chartCategoryMargin,
  chartSeriesNames,
  chartValueLabelsFit,
  chartValueScale,
  formatChartValue,
  type ChartRecord,
  type ChartSpec,
  type SparklineSpec,
} from '@ambiqai/helia-ui-core/chart-plot-spec';

const GRID = CHART_GRID;
const INK = CHART_INK;
const FRAME = CHART_FRAME;

/* Plot's spacing targets, in pixels per tick. */
const TICK_SPACING_X = 80;
const TICK_SPACING_Y = 35;
/* Tick length plus padding: where a tick label sits off the frame. */
const TICK_OFFSET = 9;

/** Plot's own stylesheet for the root, carried so the SVG sizes the same. */
const rootStyle = (className: string) =>
  `<style>:where(.${className}) {
  --plot-background: white;
  display: block;
  height: auto;
  height: intrinsic;
  max-width: 100%;
}
:where(.${className} text),
:where(.${className} tspan) {
  white-space: pre;
}</style>`;

const escape = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

type Attributes = Record<string, string | number | undefined | null | false>;

function attrs(attributes: Attributes): string {
  let out = '';
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === null || value === false) continue;
    out += ` ${name}="${escape(String(value))}"`;
  }
  return out;
}

const el = (tag: string, attributes: Attributes, children = '') =>
  `<${tag}${attrs(attributes)}>${children}</${tag}>`;
const leaf = (tag: string, attributes: Attributes) =>
  `<${tag}${attrs(attributes)} />`;
const translate = (x: number, y: number) => `translate(${x},${y})`;

/* Plot's line-anchor offsets for a single line of text. */
const LINE_ANCHOR = { top: '0.71em', middle: '0.32em', bottom: undefined };

type Continuous =
  ScaleLinear<number, number> | ScaleLogarithmic<number, number>;
type Position = Continuous | ScalePoint<string>;

const isBand = (scale: unknown): scale is ScaleBand<string> =>
  typeof (scale as ScaleBand<string>).bandwidth === 'function' &&
  typeof (scale as ScaleBand<string>).paddingInner === 'function';

function band(domain: string[], range: [number, number], outer = 0.1) {
  return scaleBand<string>()
    .domain(domain)
    .range(range)
    .paddingInner(0.1)
    .paddingOuter(outer)
    .align(0.5)
    .round(true);
}

/** The finite values of `key`, in data order. */
function numbers(rows: readonly ChartRecord[], key: string): number[] {
  const out: number[] = [];
  for (const row of rows) {
    const value = Number(row[key]);
    if (row[key] !== null && row[key] !== '' && Number.isFinite(value))
      out.push(value);
  }
  return out;
}

function distinct(rows: readonly ChartRecord[], key: string): string[] {
  const seen: string[] = [];
  for (const row of rows) {
    const name = String(row[key]);
    if (!seen.includes(name)) seen.push(name);
  }
  return seen;
}

/** Ticks and their labels on a continuous axis, the way Plot infers them. */
function axisTicks(
  scale: Continuous,
  log: boolean,
  ticks: number | number[],
  format: ((value: number) => string) | undefined,
): { values: number[]; label: (value: number) => string } {
  const values = Array.isArray(ticks) ? ticks : scale.ticks(ticks);
  /* Plot hands a custom format to a log scale's own tickFormat, which then
     decides which ticks are labeled; a linear axis uses the format as is. */
  const label =
    format && !log
      ? format
      : log
        ? (scale as ScaleLogarithmic<number, number>).tickFormat(
            Array.isArray(ticks) ? (undefined as unknown as number) : ticks,
            format as unknown as string,
          )
        : scale.tickFormat(Array.isArray(ticks) ? undefined : ticks);
  return { values, label };
}

const span = (range: number[]) => {
  const [low, high] = extent(range) as [number, number];
  return high - low;
};

export interface ChartSvgOptions extends Omit<ChartSpec, 'document'> {
  /** The accessible name: the title, with the subtitle when there is one. */
  title: string;
  subtitle?: string;
}

/**
 * The chart as SVG markup. The caller sets it inside `.helia-chart__plot`;
 * title, legend and caption are HTML around it, not part of the drawing.
 */
export function chartSvg(spec: ChartSvgOptions): string {
  const {
    kind,
    data,
    x,
    y,
    series,
    height,
    width,
    density,
    orientation = 'vertical',
    scale,
    axis,
    valueLabels = false,
    valueFormat,
    referenceLines = [],
    title,
    subtitle,
  } = spec;
  const frame = FRAME[density];
  const rows = data as ChartRecord[];
  const names = chartSeriesNames(rows, series);
  const bars = kind === 'bar';
  const horizontal = bars && orientation === 'horizontal';
  const grouped = bars && Boolean(series);
  const bands = distinct(rows, x);
  const format = valueFormat ?? formatChartValue;
  const color = (row: ChartRecord) =>
    CHART_SERIES_COLORS[
      Math.max(0, names.indexOf(String(row[series ?? '']))) %
        CHART_SERIES_COLORS.length
    ];
  const single = CHART_SERIES_COLORS[0];

  const value = chartValueScale(rows, y, scale, bars || kind === 'area');
  if (value.warning) console.warn(value.warning);
  const baseline = value.domain ? value.domain[0] : 0;
  const anchored = bars && baseline !== 0;

  const written = numbers(rows, y).map((one) => format(one));
  const longest = written.reduce((most, one) => Math.max(most, one.length), 0);

  /* Margins: the same arithmetic as the Plot lane, so the frames agree. */
  const marginLeft = horizontal
    ? chartCategoryMargin(bands, width)
    : frame.left;
  let marginTop: number = frame.top;
  let marginRight: number = frame.right;
  let marginBottom: number = frame.bottom;
  if (axis?.valueLabel) {
    if (horizontal) marginBottom += AXIS_TITLE_ROOM;
    else marginTop += AXIS_TITLE_ROOM;
  }
  if (axis?.categoryLabel) {
    if (horizontal) marginTop += AXIS_TITLE_ROOM;
    else marginBottom += AXIS_TITLE_ROOM;
  }
  if (valueLabels && bars) {
    if (horizontal) {
      marginRight += Math.ceil(longest * TICK_CHAR_WIDTH) + VALUE_LABEL_GAP;
    } else {
      marginTop += TICK_FONT_SIZE;
    }
  }
  const left = marginLeft;
  const right = width - marginRight;
  const top = marginTop;
  const bottom = height - marginBottom;

  const showValues =
    valueLabels &&
    bars &&
    chartValueLabelsFit({
      horizontal,
      bands: bands.length * Math.max(names.length, 1),
      extent: horizontal ? bottom - top : right - left,
      longest,
    });

  /* ---- Facets: one subplot per category when bars are grouped. ---- */
  const facet = grouped
    ? band(bands, horizontal ? [top, bottom] : [left, right], 0)
    : undefined;
  const facetSize = facet ? facet.bandwidth() : 0;
  const offsets = facet
    ? bands.map((name) =>
        horizontal ? facet(name)! - top : facet(name)! - left,
      )
    : [0];
  /* The subplot's own frame: the whole plot, or one facet band of it. */
  const subRight = facet && !horizontal ? left + facetSize : right;
  const subBottom = facet && horizontal ? top + facetSize : bottom;
  const facetTransform = (offset: number) =>
    horizontal ? translate(0, offset) : translate(offset, 0);

  /* ---- The measure. ---- */
  const valueRange: [number, number] = horizontal
    ? [left, right]
    : [subBottom, top];
  let measure: Continuous;
  const log = value.type === 'log';
  if (log) {
    measure = scaleLog().domain(value.domain!).range(valueRange);
  } else {
    let domain: [number, number];
    if (value.domain) {
      domain = value.domain;
    } else {
      /* Bars and areas stack from zero in Plot, so zero is in the domain; a
         line or a dot spans only its data. Stacked areas sum per x. */
      const values = numbers(rows, y);
      let low = values.length ? Math.min(...values) : 0;
      let high = values.length ? Math.max(...values) : 1;
      if (kind === 'area' && series) {
        const sums = stackTotals(rows, x, y);
        low = Math.min(low, ...sums.negative);
        high = Math.max(high, ...sums.positive);
      }
      if (bars || kind === 'area') {
        low = Math.min(0, low);
        high = Math.max(0, high);
      }
      domain = [low, high];
    }
    measure = scaleLinear().domain(domain).range(valueRange);
    if (!value.domain) measure.nice();
  }

  /* ---- The categories or the run. ---- */
  const categoryRange: [number, number] = horizontal
    ? [top, subBottom]
    : [left, subRight];
  let position: Position | ScaleBand<string>;
  if (bars) {
    position = band(grouped ? names : bands, categoryRange);
  } else {
    const xs = numbers(rows, x);
    if (xs.length === rows.length && rows.length > 0) {
      position = scaleLinear()
        .domain(extent(xs) as [number, number])
        .range(categoryRange);
    } else {
      /* An ordinal run is sorted, as Plot sorts any domain it is not given;
         the bars are the exception, and they are given theirs. */
      position = scalePoint<string>()
        .domain([...bands].sort(ascending))
        .range(categoryRange)
        .padding(0.5)
        .align(0.5)
        .round(true);
    }
  }
  const at = (row: ChartRecord): number => {
    if (isBand(position)) {
      return position(String(row[grouped ? series! : x]))!;
    }
    if ('ticks' in position) return (position as Continuous)(Number(row[x]));
    return (position as ScalePoint<string>)(String(row[x]))!;
  };
  const bandwidth = isBand(position) ? position.bandwidth() : 0;

  const svg: string[] = [];
  const push = (markup: string) => svg.push(markup);

  /* ---- Axes: facets first, then y, then x, as Plot orders them. ---- */
  const valueTicks = axisTicks(
    measure,
    log,
    value.ticks ?? frame.ticks,
    valueFormat,
  );
  const tabular = 'tabular-nums';

  if (facet) {
    const labelAt = (name: string, index: number) =>
      el(
        'g',
        horizontal
          ? { transform: translate(0, offsets[index]!), 'text-anchor': 'end' }
          : { transform: translate(offsets[index]!, 0) },
        el(
          'text',
          {
            transform: horizontal
              ? translate(left, top + facetSize / 2)
              : translate(left + facetSize / 2, bottom),
            y: horizontal ? LINE_ANCHOR.middle : LINE_ANCHOR.top,
          },
          escape(name),
        ),
      );
    push(
      el(
        'g',
        {
          'data-plot-label': horizontal
            ? 'fy-axis tick label'
            : 'fx-axis tick label',
          transform: horizontal
            ? translate(-TICK_OFFSET, 0)
            : translate(0, TICK_OFFSET),
        },
        bands.map(labelAt).join(''),
      ),
    );
    if (axis?.categoryLabel) {
      push(categoryTitle(axis.categoryLabel, true));
    }
  }

  /* The value axis, and on unfaceted bars the category axis beside it. */
  const valueAxis = () => {
    const sub = facet
      ? horizontal
        ? offsets[offsets.length - 1]!
        : offsets[0]!
      : undefined;
    const ticks = valueTicks.values
      .map((tick) =>
        leaf('path', {
          d: horizontal ? 'M0,0L0,6' : 'M0,0L-6,0',
          transform: horizontal
            ? translate(measure(tick), subBottom)
            : translate(left, measure(tick)),
        }),
      )
      .join('');
    const labels = valueTicks.values
      .map((tick) =>
        el(
          'text',
          {
            transform: horizontal
              ? translate(measure(tick), subBottom)
              : translate(left, measure(tick)),
            y: horizontal ? LINE_ANCHOR.top : LINE_ANCHOR.middle,
          },
          escape(valueTicks.label(tick)),
        ),
      )
      .join('');
    const k = horizontal ? 'x' : 'y';
    const labelShift = horizontal
      ? translate(0, TICK_OFFSET)
      : translate(-TICK_OFFSET, 0);
    if (sub === undefined) {
      push(
        el(
          'g',
          {
            'data-plot-label': `${k}-axis tick`,
            stroke: 'currentColor',
            fill: 'none',
            'aria-hidden': 'true',
          },
          ticks,
        ),
      );
      push(
        el(
          'g',
          {
            'data-plot-label': `${k}-axis tick label`,
            transform: labelShift,
            'font-variant': tabular,
            'text-anchor': horizontal ? undefined : 'end',
          },
          labels,
        ),
      );
    } else {
      push(
        el(
          'g',
          { 'data-plot-label': `${k}-axis tick`, 'aria-hidden': 'true' },
          el(
            'g',
            {
              transform: facetTransform(sub),
              stroke: 'currentColor',
              fill: 'none',
            },
            ticks,
          ),
        ),
      );
      push(
        el(
          'g',
          { 'data-plot-label': `${k}-axis tick label`, transform: labelShift },
          el(
            'g',
            {
              transform: facetTransform(sub),
              'font-variant': tabular,
              'text-anchor': horizontal ? undefined : 'end',
            },
            labels,
          ),
        ),
      );
    }
    if (axis?.valueLabel) push(valueTitle(axis.valueLabel, sub));
  };

  /* The run or the categories, on the axis the measure is not on. */
  const categoryAxis = () => {
    if (facet) return;
    const k = horizontal ? 'y' : 'x';
    let positions: { at: number; label: string }[];
    let shift = 0;
    let numeric = false;
    if (isBand(position)) {
      positions = bands.map((name) => ({
        at: (position as ScaleBand<string>)(name)!,
        label: name,
      }));
      shift = bandwidth / 2;
    } else if ('ticks' in position) {
      const scale = position as ScaleLinear<number, number>;
      const count = span(scale.range()) / TICK_SPACING_X;
      const format = scale.tickFormat(count);
      positions = scale
        .ticks(count)
        .map((tick) => ({ at: scale(tick), label: format(tick) }));
      numeric = true;
    } else {
      const scale = position as ScalePoint<string>;
      positions = scale
        .domain()
        .map((name) => ({ at: scale(name)!, label: name }));
    }
    const tickAt = (one: number) =>
      horizontal ? translate(left, one) : translate(one, bottom);
    push(
      el(
        'g',
        {
          'data-plot-label': `${k}-axis tick`,
          transform: shift
            ? horizontal
              ? translate(0, shift)
              : translate(shift, 0)
            : undefined,
          stroke: 'currentColor',
          fill: 'none',
          'aria-hidden': 'true',
        },
        positions
          .map((one) =>
            leaf('path', {
              d: horizontal ? 'M0,0L-6,0' : 'M0,0L0,6',
              transform: tickAt(one.at),
            }),
          )
          .join(''),
      ),
    );
    push(
      el(
        'g',
        {
          'data-plot-label': `${k}-axis tick label`,
          transform: horizontal
            ? translate(-TICK_OFFSET, shift)
            : translate(shift, TICK_OFFSET),
          'font-variant': numeric ? tabular : undefined,
          'text-anchor': horizontal ? 'end' : undefined,
        },
        positions
          .map((one) =>
            el(
              'text',
              {
                transform: tickAt(one.at),
                y: horizontal ? LINE_ANCHOR.middle : LINE_ANCHOR.top,
              },
              escape(one.label),
            ),
          )
          .join(''),
      ),
    );
    if (axis?.categoryLabel) push(categoryTitle(axis.categoryLabel, false));
  };

  /* An axis title, placed where Plot's axis mark puts its label. */
  function valueTitle(label: string, sub: number | undefined): string {
    const wrap = (inner: string, attributes: Attributes) =>
      el(
        'g',
        {
          'data-plot-label': `${horizontal ? 'x' : 'y'}-axis label`,
          ...attributes,
        },
        inner,
      );
    if (horizontal) {
      /* Continuous x: anchored right, under the ticks. */
      /* Faceted, the title sits under the facet that carries the axis,
         moved by its offset rather than nested in it. */
      const text = el(
        'text',
        { transform: translate(right, subBottom + (sub ?? 0)) },
        escape(label),
      );
      return wrap(text, {
        transform: translate(marginRight - 3, marginBottom - 3),
        'text-anchor': 'end',
      });
    }
    /* Continuous y: anchored top, above the ticks. */
    const text = el(
      'text',
      { transform: translate(left + (sub ?? 0), top), y: LINE_ANCHOR.top },
      escape(label),
    );
    return wrap(text, {
      transform: translate(-(marginLeft - 3), 3 - marginTop),
      'text-anchor': 'start',
    });
  }

  function categoryTitle(label: string, faceted: boolean): string {
    const k = horizontal ? (faceted ? 'fy' : 'y') : faceted ? 'fx' : 'x';
    /* Plot centers a facet title on the facets themselves, which rounding
       can leave half a pixel off the frame's middle. */
    const middle = facet
      ? (facet(bands[0]!)! + facet(bands[bands.length - 1]!)! + facetSize) / 2
      : horizontal
        ? (top + bottom) / 2
        : (left + right) / 2;
    if (horizontal) {
      /* A band axis on the left: centered and turned to read upward. */
      return el(
        'g',
        {
          'data-plot-label': `${k}-axis label`,
          transform: translate(-(marginLeft - 3), 0),
        },
        el(
          'text',
          {
            transform: `${translate(left, middle)} rotate(-90)`,
            y: LINE_ANCHOR.top,
          },
          escape(label),
        ),
      );
    }
    if (
      !faceted &&
      !isBand(position) &&
      !(position as ScalePoint<string>).step
    ) {
      /* A continuous run is titled like a continuous measure: at the right
         end, under the ticks. */
      return el(
        'g',
        {
          'data-plot-label': `${k}-axis label`,
          transform: translate(marginRight - 3, marginBottom - 3),
          'text-anchor': 'end',
        },
        el('text', { transform: translate(right, bottom) }, escape(label)),
      );
    }
    return el(
      'g',
      {
        'data-plot-label': `${k}-axis label`,
        transform: translate(0, marginBottom - 3),
      },
      el('text', { transform: translate(middle, bottom) }, escape(label)),
    );
  }

  if (horizontal) {
    categoryAxis();
    valueAxis();
  } else {
    valueAxis();
    categoryAxis();
  }

  /* ---- Gridlines across the measure; a scatter also gets the run's. ---- */
  const gridLines = (k: 'x' | 'y', scale: Continuous) => {
    const count =
      span(scale.range()) / (k === 'y' ? TICK_SPACING_Y : TICK_SPACING_X);
    return scale
      .ticks(count)
      .map((tick) =>
        k === 'y'
          ? leaf('line', {
              x1: left,
              x2: subRight,
              y1: scale(tick),
              y2: scale(tick),
            })
          : leaf('line', {
              x1: scale(tick),
              x2: scale(tick),
              y1: top,
              y2: subBottom,
            }),
      )
      .join('');
  };
  const grid = (k: 'x' | 'y', scale: Continuous) => {
    const lines = gridLines(k, scale);
    if (!facet) {
      push(
        el(
          'g',
          {
            'data-plot-label': `${k}-grid`,
            style: `stroke: ${GRID}`,
            'aria-hidden': 'true',
          },
          lines,
        ),
      );
      return;
    }
    push(
      el(
        'g',
        { 'data-plot-label': `${k}-grid`, 'aria-hidden': 'true' },
        offsets
          .map((offset) =>
            el(
              'g',
              { style: `stroke: ${GRID}`, transform: facetTransform(offset) },
              lines,
            ),
          )
          .join(''),
      ),
    );
  };
  grid(horizontal ? 'x' : 'y', measure);
  if (kind === 'scatter' && 'ticks' in position) {
    grid('x', position as Continuous);
  }

  /* ---- Marks. ---- */
  const groups = (): ChartRecord[][] => {
    if (!series) return [rows];
    return names.map((name) =>
      rows.filter((row) => String(row[series]) === name),
    );
  };
  const defined = (row: ChartRecord) =>
    Number.isFinite(Number(row[y])) && row[y] !== null && row[y] !== '';

  const strokeLine = line<ChartRecord>()
    .curve(curveMonotoneX)
    .defined(defined)
    .x((row) => at(row))
    .y((row) => measure(Number(row[y])));

  if (kind === 'line' || kind === 'area') {
    if (kind === 'area') {
      /* Plot stacks areas from zero, series on series, in data order. */
      const stacked = stackRows(rows, x, y, series);
      const fill = area<ChartRecord>()
        .curve(curveMonotoneX)
        .defined(defined)
        .x((row) => at(row))
        .y0((row) => measure(stacked.get(row)![0]))
        .y1((row) => measure(stacked.get(row)![1]));
      const paths = groups().map((group) =>
        leaf('path', {
          style: series ? `fill: ${color(group[0]!)}` : undefined,
          d: fill(group) ?? '',
        }),
      );
      push(
        el(
          'g',
          {
            'data-plot-label': 'area',
            style: series ? undefined : `fill: ${single}`,
            'fill-opacity': AREA_FILL_OPACITY,
          },
          paths.join(''),
        ),
      );
    }
    push(
      el(
        'g',
        {
          'data-plot-label': 'line',
          style: series ? undefined : `stroke: ${single}`,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'stroke-width': STROKE_WIDTH,
          fill: 'none',
        },
        groups()
          .map((group) =>
            leaf('path', {
              style: series ? `stroke: ${color(group[0]!)}` : undefined,
              d: strokeLine(group) ?? '',
            }),
          )
          .join(''),
      ),
    );
    if (kind === 'area') {
      push(
        el(
          'g',
          { 'data-plot-label': 'rule', style: `stroke: ${GRID}` },
          leaf('line', { x1: left, x2: right, y1: measure(0), y2: measure(0) }),
        ),
      );
    }
  } else if (bars) {
    const rect = (row: ChartRecord) => {
      const a = measure(anchored ? baseline : 0);
      const b = measure(Number(row[y]));
      const slot = at(row);
      const fill = series ? `fill: ${color(row)}` : undefined;
      return horizontal
        ? leaf('rect', {
            style: fill,
            x: Math.min(a, b),
            width: Math.abs(b - a),
            y: slot,
            height: bandwidth,
          })
        : leaf('rect', {
            style: fill,
            x: slot,
            width: bandwidth,
            y: Math.min(a, b),
            height: Math.abs(b - a),
          });
    };
    const rule = (attributes: Attributes) => {
      const at = measure(baseline);
      return leaf(
        'line',
        horizontal
          ? { x1: at, x2: at, y1: top, y2: subBottom, ...attributes }
          : { x1: left, x2: subRight, y1: at, y2: at, ...attributes },
      );
    };
    if (facet) {
      push(
        el(
          'g',
          { 'data-plot-label': 'bar' },
          bands
            .map((name, index) =>
              el(
                'g',
                { transform: facetTransform(offsets[index]!) },
                rows
                  .filter((row) => String(row[x]) === name)
                  .map(rect)
                  .join(''),
              ),
            )
            .join(''),
        ),
      );
      push(
        el(
          'g',
          { 'data-plot-label': 'rule' },
          offsets
            .map((offset) =>
              el(
                'g',
                { style: `stroke: ${GRID}`, transform: facetTransform(offset) },
                rule({}),
              ),
            )
            .join(''),
        ),
      );
    } else {
      push(
        el(
          'g',
          { 'data-plot-label': 'bar', style: `fill: ${single}` },
          rows.map(rect).join(''),
        ),
      );
      push(
        el(
          'g',
          { 'data-plot-label': 'rule', style: `stroke: ${GRID}` },
          rule({}),
        ),
      );
    }
    if (showValues) {
      const textAt = (row: ChartRecord) =>
        el(
          'text',
          {
            transform: horizontal
              ? translate(measure(Number(row[y])), at(row))
              : translate(at(row), measure(Number(row[y]))),
            y: horizontal ? LINE_ANCHOR.middle : LINE_ANCHOR.bottom,
          },
          escape(format(Number(row[y]))),
        );
      const shift = horizontal
        ? translate(VALUE_LABEL_GAP / 2, bandwidth / 2)
        : translate(bandwidth / 2, -VALUE_LABEL_GAP / 2);
      const inner = {
        style: `fill: ${INK}`,
        'text-anchor': horizontal ? 'start' : undefined,
      };
      push(
        facet
          ? el(
              'g',
              { 'data-plot-label': 'text', transform: shift },
              bands
                .map((name, index) =>
                  el(
                    'g',
                    { ...inner, transform: facetTransform(offsets[index]!) },
                    rows
                      .filter((row) => String(row[x]) === name)
                      .map(textAt)
                      .join(''),
                  ),
                )
                .join(''),
            )
          : el(
              'g',
              { 'data-plot-label': 'text', ...inner, transform: shift },
              rows.map(textAt).join(''),
            ),
      );
    }
  } else {
    const dot = (row: ChartRecord) =>
      leaf('circle', {
        style: series ? `fill: ${color(row)}` : undefined,
        cx: at(row),
        cy: measure(Number(row[y])),
        r: frame.dot,
      });
    push(
      el(
        'g',
        {
          'data-plot-label': 'dot',
          style: series ? undefined : `fill: ${single}`,
        },
        rows.filter(defined).map(dot).join(''),
      ),
    );
  }

  /* ---- Reference lines: a dashed rule, labeled once in the first band. ---- */
  if (referenceLines.length > 0) {
    const ruleAt = (value: number) => {
      const at = measure(value);
      return horizontal
        ? leaf('line', { x1: at, x2: at, y1: top, y2: subBottom })
        : leaf('line', { x1: left, x2: subRight, y1: at, y2: at });
    };
    const lines = referenceLines.map((one) => ruleAt(one.value)).join('');
    const style = { style: `stroke: ${INK}` };
    push(
      facet
        ? el(
            'g',
            { 'data-plot-label': 'rule' },
            offsets
              .map((offset) =>
                el(
                  'g',
                  {
                    ...style,
                    transform: facetTransform(offset),
                    'stroke-dasharray': REFERENCE_DASH,
                  },
                  lines,
                ),
              )
              .join(''),
          )
        : el(
            'g',
            {
              'data-plot-label': 'rule',
              ...style,
              'stroke-dasharray': REFERENCE_DASH,
            },
            lines,
          ),
    );
    const labeled = referenceLines.filter((one) => one.label);
    if (labeled.length > 0) {
      const texts = labeled
        .map((one) =>
          el(
            'text',
            horizontal
              ? {
                  transform: translate(measure(one.value), top),
                  y: LINE_ANCHOR.top,
                }
              : { transform: translate(left, measure(one.value)) },
            escape(one.label!),
          ),
        )
        .join('');
      const shift = horizontal ? translate(3, 2) : translate(3, -3);
      const inner = { style: `fill: ${INK}`, 'text-anchor': 'start' };
      push(
        facet
          ? el(
              'g',
              { 'data-plot-label': 'text', transform: shift },
              el(
                'g',
                { ...inner, transform: facetTransform(offsets[0]!) },
                texts,
              ),
            )
          : el(
              'g',
              { 'data-plot-label': 'text', ...inner, transform: shift },
              texts,
            ),
      );
    }
  }

  return el(
    'svg',
    {
      'aria-label': subtitle ? `${title}. ${subtitle}` : title,
      role: 'img',
      style: `background:transparent;color:${INK};font-family:var(--helia-font-sans)`,
      viewBox: `0 0 ${width} ${height}`,
      height,
      width,
      'text-anchor': 'middle',
      'font-size': 10,
      'font-family': 'system-ui, sans-serif',
      fill: 'currentColor',
      class: 'helia-plot',
    },
    rootStyle('helia-plot') + svg.join(''),
  );
}

/** Per-x running totals, positive and negative apart, the way Plot stacks. */
function stackTotals(rows: readonly ChartRecord[], x: string, y: string) {
  const positive = new Map<string, number>();
  const negative = new Map<string, number>();
  for (const row of rows) {
    const value = Number(row[y]);
    if (!Number.isFinite(value)) continue;
    const key = String(row[x]);
    const into = value >= 0 ? positive : negative;
    into.set(key, (into.get(key) ?? 0) + value);
  }
  return { positive: [...positive.values()], negative: [...negative.values()] };
}

/** Each row's [y1, y2] once the series are stacked on one another. */
function stackRows(
  rows: readonly ChartRecord[],
  x: string,
  y: string,
  series: string | undefined,
): Map<ChartRecord, [number, number]> {
  const out = new Map<ChartRecord, [number, number]>();
  if (!series) {
    for (const row of rows) out.set(row, [0, Number(row[y])]);
    return out;
  }
  const positive = new Map<string, number>();
  const negative = new Map<string, number>();
  for (const row of rows) {
    const value = Number(row[y]);
    const key = String(row[x]);
    const into = value >= 0 ? positive : negative;
    const start = into.get(key) ?? 0;
    into.set(key, start + value);
    out.set(row, [start, start + value]);
  }
  return out;
}

/** A sparkline as SVG markup: one series, no axes, no gridlines. */
export function sparklineSvg(
  spec: Omit<SparklineSpec, 'document'> & { ariaLabel: string },
): string {
  const { kind, values, width, height, color, marker, ariaLabel } = spec;
  const min = values.length > 0 ? Math.min(...values) : 0;
  const max = values.length > 0 ? Math.max(...values) : 0;
  const domain: [number, number] =
    min === max ? [min - 1, max + 1] : [min, max];
  const x = scaleLinear()
    .domain(values.length > 1 ? [0, values.length - 1] : [0, 0])
    .range([SPARKLINE_INSET, width - SPARKLINE_INSET]);
  const y = scaleLinear()
    .domain(domain)
    .range([height - SPARKLINE_INSET, SPARKLINE_INSET]);
  const points = values.map((value, index) => [x(index), y(value)] as const);

  const marks: string[] = [];
  if (kind === 'area') {
    const fill = area<readonly [number, number]>()
      .curve(curveMonotoneX)
      .x((point) => point[0])
      .y0(y(0))
      .y1((point) => point[1]);
    marks.push(
      el(
        'g',
        {
          'data-plot-label': 'area',
          style: `fill: ${color}`,
          'fill-opacity': AREA_FILL_OPACITY,
        },
        leaf('path', { d: fill(points) ?? '' }),
      ),
    );
  }
  const stroke = line<readonly [number, number]>()
    .curve(curveMonotoneX)
    .x((point) => point[0])
    .y((point) => point[1]);
  marks.push(
    el(
      'g',
      {
        'data-plot-label': 'line',
        style: `stroke: ${color}`,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'stroke-width': SPARKLINE_STROKE_WIDTH,
        fill: 'none',
      },
      leaf('path', { d: stroke(points) ?? '' }),
    ),
  );
  if (marker && points.length > 0) {
    const last = points[points.length - 1]!;
    marks.push(
      el(
        'g',
        { 'data-plot-label': 'dot', style: `fill: ${color}` },
        leaf('circle', {
          cx: last[0],
          cy: last[1],
          r: SPARKLINE_MARKER_RADIUS,
        }),
      ),
    );
  }

  return el(
    'svg',
    {
      'aria-label': ariaLabel,
      role: 'img',
      style: 'background:transparent',
      viewBox: `0 0 ${width} ${height}`,
      height,
      width,
      'text-anchor': 'middle',
      'font-size': 10,
      'font-family': 'system-ui, sans-serif',
      fill: 'currentColor',
      class: 'helia-sparkline-plot',
    },
    rootStyle('helia-sparkline-plot') + marks.join(''),
  );
}
