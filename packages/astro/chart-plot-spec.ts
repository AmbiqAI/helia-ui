// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
/**
 * The Observable Plot lane of the HELIA chart contract.
 *
 * The contract itself (the spec, the palette, the scale and label arithmetic)
 * is `@ambiqai/helia-ui-core/chart-plot-spec`, shared with the Svelte package,
 * and is re-exported here so `@ambiqai/helia-ui/chart-plot-spec` keeps every
 * name it had. What stays in this package is what needs Plot:
 * `astro/Chart.astro` runs these options at build against a headless DOM and
 * ships the SVG, and `react/chart-plot.tsx` runs them in the browser.
 */
import * as Plot from '@observablehq/plot';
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
  chartCategories,
  chartCategoryMargin,
  chartMeasures,
  chartSeriesNames,
  chartSeriesRange,
  chartValueLabelsFit,
  chartValueScale,
  formatChartValue,
  type ChartRecord,
  type ChartSpec as ContractSpec,
  type SparklineSpec as ContractSparklineSpec,
} from '@ambiqai/helia-ui-core/chart-plot-spec';

export * from '@ambiqai/helia-ui-core/chart-plot-spec';

/** Plot builds against a DOM. Omitted in the browser, where there is one. */
interface PlotDocument {
  document?: Document;
}

export interface ChartSpec extends ContractSpec, PlotDocument {}

export interface SparklineSpec extends ContractSparklineSpec, PlotDocument {}

/**
 * The Plot options for a spec. An axis carries ticks and, unless `axis` says
 * otherwise, no title: the subtitle says what is plotted against what, so an
 * axis title is usually the same sentence written twice, once in Plot's type
 * and once in ours. A ratio or a log axis is the exception, which is what
 * `axis` is for.
 *
 * `x`, `y` and `series` stay the keys they always were. `orientation` moves the
 * drawing, not the data contract: a horizontal bar chart still names its
 * categories with `x` and its measure with `y`.
 */
export function chartPlotOptions(spec: ChartSpec): Plot.PlotOptions {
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
  } = spec;
  const frame = CHART_FRAME[density];
  const names = chartSeriesNames(data, series);
  const rows = data as ChartRecord[];
  const bars = kind === 'bar';
  /* Only bars turn: a line or an area plots a measure against a run, and a run
     that reads bottom to top is a chart nobody asked for. */
  const horizontal = bars && orientation === 'horizontal';
  const grouped = bars && Boolean(series);
  const bands = chartCategories(rows, x);
  const format = valueFormat ?? formatChartValue;

  const value = chartValueScale(rows, y, scale, bars || kind === 'area');
  /* The build log is where this belongs: the page still draws, and the author
     is the only one who can decide whether linear was acceptable. */
  if (value.warning) console.warn(value.warning);
  const baseline = value.domain ? value.domain[0] : 0;
  /* A bar on a log axis has no zero to stand on, and one on a raised linear
     floor would be drawn from a baseline that is not on the chart. Both start
     at the bottom of the axis instead. */
  const anchored = bars && baseline !== 0;

  const written = chartMeasures(rows, y).map((one) => format(one));
  const longest = written.reduce((most, one) => Math.max(most, one.length), 0);

  const marginLeft = horizontal
    ? chartCategoryMargin(bands, width)
    : frame.left;
  let marginTop = frame.top;
  let marginRight = frame.right;
  let marginBottom = frame.bottom;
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

  const showValues =
    valueLabels &&
    bars &&
    chartValueLabelsFit({
      horizontal,
      bands: bands.length * Math.max(names.length, 1),
      extent: horizontal
        ? height - marginTop - marginBottom
        : width - marginLeft - marginRight,
      longest,
    });

  /* Gridlines run across the measure, because that is the direction a reader
     compares in. Only a scatter has a measure on both axes, so only a scatter
     gets the second set. */
  const grid = { stroke: CHART_GRID, strokeOpacity: 1 };
  const marks: Plot.Markish[] = [
    horizontal ? Plot.gridX(grid) : Plot.gridY(grid),
  ];
  if (kind === 'scatter') {
    marks.push(Plot.gridX(grid));
  }

  const single = CHART_SERIES_COLORS[0];

  if (kind === 'line') {
    marks.push(
      Plot.lineY(rows, {
        x,
        y,
        stroke: series ?? single,
        strokeWidth: STROKE_WIDTH,
        curve: 'monotone-x',
      }),
    );
  } else if (kind === 'area') {
    marks.push(
      Plot.areaY(rows, {
        x,
        y,
        fill: series ?? single,
        fillOpacity: AREA_FILL_OPACITY,
        curve: 'monotone-x',
      }),
      Plot.lineY(rows, {
        x,
        y,
        stroke: series ?? single,
        strokeWidth: STROKE_WIDTH,
        curve: 'monotone-x',
      }),
      Plot.ruleY([0], { stroke: CHART_GRID }),
    );
  } else if (kind === 'bar') {
    /* Grouped bars are a facet per category with the series inside it, which
       is what puts the category labels beside the group rather than beside
       every bar in it. Without a series there is nothing to group and the band
       is the category itself. */
    const band = series ?? x;
    const facet = series ? x : undefined;
    marks.push(
      horizontal
        ? Plot.barX(rows, {
            y: band,
            fy: facet,
            ...(anchored ? { x1: baseline, x2: y } : { x: y }),
            fill: series ?? single,
          })
        : Plot.barY(rows, {
            x: band,
            fx: facet,
            ...(anchored ? { y1: baseline, y2: y } : { y }),
            fill: series ?? single,
          }),
      horizontal
        ? Plot.ruleX([baseline], { stroke: CHART_GRID })
        : Plot.ruleY([baseline], { stroke: CHART_GRID }),
    );
    if (showValues) {
      marks.push(
        horizontal
          ? Plot.text(rows, {
              y: band,
              fy: facet,
              x: y,
              text: (row: ChartRecord) => format(Number(row[y])),
              textAnchor: 'start',
              dx: VALUE_LABEL_GAP / 2,
              fill: CHART_INK,
            })
          : Plot.text(rows, {
              x: band,
              fx: facet,
              y,
              text: (row: ChartRecord) => format(Number(row[y])),
              lineAnchor: 'bottom',
              dy: -VALUE_LABEL_GAP / 2,
              fill: CHART_INK,
            }),
      );
    }
  } else {
    marks.push(
      Plot.dot(rows, {
        x,
        y,
        fill: series ?? single,
        r: frame.dot,
        stroke: 'none',
      }),
    );
  }

  if (referenceLines.length > 0) {
    const rule = horizontal ? Plot.ruleX : Plot.ruleY;
    marks.push(
      rule(
        referenceLines.map((line) => line.value),
        { stroke: CHART_INK, strokeDasharray: REFERENCE_DASH },
      ),
    );
    /* The rule repeats across the facets, because a faceted mark has to; the
       label does not, so it is given the first category and written once. */
    const labeled = referenceLines.filter((line) => line.label);
    if (labeled.length > 0) {
      const placed = labeled.map((line) => ({
        value: line.value,
        label: line.label,
        [x]: bands[0],
      }));
      marks.push(
        horizontal
          ? Plot.text(placed, {
              x: 'value',
              fy: grouped ? x : undefined,
              text: 'label',
              frameAnchor: 'top',
              textAnchor: 'start',
              dx: 3,
              dy: 2,
              fill: CHART_INK,
            })
          : Plot.text(placed, {
              y: 'value',
              fx: grouped ? x : undefined,
              text: 'label',
              frameAnchor: 'left',
              textAnchor: 'start',
              lineAnchor: 'bottom',
              dx: 3,
              dy: -3,
              fill: CHART_INK,
            }),
      );
    }
  }

  /* The inner band takes its domain from the series list rather than from the
     sort Plot would apply, so the bars in a group run in the order the legend
     names them. See AmbiqAI/helia-ui#82. */
  const innerBand = { axis: null, domain: names };
  const categoryScale = {
    label: axis?.categoryLabel ?? null,
    labelArrow: 'none' as const,
    ...(bars ? { domain: bands } : {}),
  };
  const valueScale = {
    label: axis?.valueLabel ?? null,
    labelArrow: 'none' as const,
    ...(value.type === 'log' ? { type: 'log' as const } : {}),
    ...(value.domain ? { domain: value.domain } : { nice: true }),
    ticks: value.ticks ?? frame.ticks,
    ...(valueFormat ? { tickFormat: valueFormat } : {}),
  };

  return {
    document: spec.document,
    width,
    height,
    marginTop,
    marginRight,
    marginBottom,
    marginLeft,
    /* A stable class rather than the hash Plot derives from the style: two
       charts drawn the same way should produce the same markup, so a build is
       reproducible and a diff of the output is readable. */
    className: 'helia-plot',
    style: {
      background: 'transparent',
      color: CHART_INK,
      fontFamily: 'var(--helia-font-sans)',
    },
    x: horizontal ? valueScale : grouped ? innerBand : categoryScale,
    fx: !horizontal && grouped ? categoryScale : undefined,
    y: horizontal ? (grouped ? innerBand : categoryScale) : valueScale,
    fy: horizontal && grouped ? categoryScale : undefined,
    color: series
      ? { domain: names, range: chartSeriesRange(names.length) }
      : undefined,
    marks,
  } satisfies Plot.PlotOptions & { document?: Document };
}

/**
 * The Plot options for a sparkline: one series, no axes, no gridlines.
 *
 * The vertical domain is the data's own extent rather than a zero baseline. A
 * sparkline is read for shape and not for level -- it has no axis to read a
 * level off -- and anchoring at zero flattens a series that moves inside a
 * narrow band, which is the series a sparkline is usually there to show.
 */
export function sparklinePlotOptions(spec: SparklineSpec): Plot.PlotOptions {
  const { kind, values, width, height, color, marker } = spec;
  const points = values.map((value, index) => ({ index, value }));
  const min = points.length > 0 ? Math.min(...values) : 0;
  const max = points.length > 0 ? Math.max(...values) : 0;
  /* A flat series has no extent to scale into, so it is given one and draws
     down the middle of the box rather than on its floor. */
  const domain: [number, number] =
    min === max ? [min - 1, max + 1] : [min, max];

  const marks: Plot.Markish[] = [];
  if (kind === 'area') {
    marks.push(
      Plot.areaY(points, {
        x: 'index',
        y: 'value',
        fill: color,
        fillOpacity: AREA_FILL_OPACITY,
        curve: 'monotone-x',
      }),
    );
  }
  marks.push(
    Plot.lineY(points, {
      x: 'index',
      y: 'value',
      stroke: color,
      strokeWidth: SPARKLINE_STROKE_WIDTH,
      curve: 'monotone-x',
    }),
  );
  if (marker && points.length > 0) {
    marks.push(
      Plot.dot([points[points.length - 1]], {
        x: 'index',
        y: 'value',
        fill: color,
        r: SPARKLINE_MARKER_RADIUS,
        stroke: 'none',
      }),
    );
  }

  return {
    document: spec.document,
    width,
    height,
    marginTop: SPARKLINE_INSET,
    marginRight: SPARKLINE_INSET,
    marginBottom: SPARKLINE_INSET,
    marginLeft: SPARKLINE_INSET,
    className: 'helia-sparkline-plot',
    style: { background: 'transparent' },
    x: { axis: null },
    y: { axis: null, domain },
    marks,
  } satisfies Plot.PlotOptions & { document?: Document };
}

/*
 * `var()` in a presentation attribute is a CSS declaration by specification,
 * but an inline style is the form every engine has substituted for years, and
 * a chart whose series render black on one browser is not worth the smaller
 * markup. The move is safe because Plot writes no inline styles of its own
 * below the root.
 */
const THEMED_ATTRIBUTES = ['fill', 'stroke', 'color'];

/** Rewrites the `var()` colors Plot set as attributes into inline styles. */
export function inlineChartColors(root: Element): void {
  const elements = [root, ...Array.from(root.querySelectorAll('*'))];
  for (const element of elements) {
    for (const name of THEMED_ATTRIBUTES) {
      const value = element.getAttribute(name);
      if (!value || !value.includes('var(')) continue;
      element.removeAttribute(name);
      const existing = element.getAttribute('style');
      const declaration = `${name}: ${value}`;
      element.setAttribute(
        'style',
        existing ? `${existing};${declaration}` : declaration,
      );
    }
  }
}

/**
 * Names the figure for assistive technology, as one image.
 *
 * A screen reader reading out eleven axis ticks is reading noise, so the whole
 * SVG is a single labeled image and nothing inside it carries ARIA. Plot
 * labels its mark and axis groups, which is a prohibited attribute on a `g`
 * with no role; the labels move to `data-plot-label`, where the stylesheet can
 * still find the gridlines and the accessibility tree cannot see them.
 */
export function labelChartSvg(
  svg: Element,
  title: string,
  subtitle?: string,
): void {
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', subtitle ? `${title}. ${subtitle}` : title);
  for (const element of Array.from(svg.querySelectorAll('[aria-label]'))) {
    const label = element.getAttribute('aria-label');
    element.removeAttribute('aria-label');
    if (label) element.setAttribute('data-plot-label', label);
  }
}
