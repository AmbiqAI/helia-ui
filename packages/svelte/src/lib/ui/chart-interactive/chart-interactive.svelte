<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The interactive chart: the data contract of the `Chart` parts, drawn by
  LayerChart so the reader can hover, zoom, toggle a series and select.

  helia-ui drew this lane with Apache ECharts. The port draws it with
  LayerChart, which is Svelte and d3 underneath, so the interactive layer
  speaks the same scales as the static `Chart` and `ChartPlot` lanes rather
  than a second charting engine. Reach for this part only when an interaction
  is the point; the static lanes are cheaper.

  The frame is this file's HTML: the title, subtitle, legend and caption are
  the same elements and classes the static parts use, so the lanes are one
  figure drawn different ways. The legend is buttons, because a button carries
  its pressed state to a screen reader and a drawn legend carries nothing.
-->
<script lang="ts" module>
  /** Where the reader can move the view. */
  export type ChartZoom = 'none' | 'inside' | 'slider';

  /** Which of LayerChart's layers draws the plot area. */
  export type ChartRenderer = 'svg' | 'canvas';
</script>

<script lang="ts">
  import { scaleBand, scaleLinear, scaleLog } from 'd3-scale';
  import { curveMonotoneX } from 'd3-shape';
  import {
    Area,
    AreaChart,
    BarChart,
    LineChart,
    Points,
    ScatterChart,
    Spline,
    type ChartAnnotations,
  } from 'layerchart';
  import {
    CHART_SERIES_COLORS,
    chartLegendEntries,
    chartSeriesNames,
    chartValueScale,
    formatChartValue,
    type ChartAxisTitles,
    type ChartKind,
    type ChartLegend,
    type ChartOrientation,
    type ChartRecord,
    type ChartReferenceLine,
    type ChartScale,
  } from '@ambiqai/helia-ui-core/chart-plot-spec';
  import * as Chart from '../chart/index.js';

  interface Props {
    /** The chart's heading. Also the accessible name of the plot area. */
    title: string;
    /** What is plotted against what. Stands in for the axis titles. */
    subtitle?: string;
    /** A note under the chart: provenance, units, a caveat. */
    caption?: string;
    /** Which marks to draw. */
    kind?: ChartKind;
    /** The rows. Every row carries the `x`, `y` and `series` keys. */
    data: readonly ChartRecord[];
    /** Key on each row for the horizontal position. */
    x: string;
    /** Key on each row for the vertical position. */
    y: string;
    /** Key whose distinct values split the rows into series. */
    series?: string;
    /** The height of the plot area, in pixels. Omitted, it follows the aspect. */
    height?: number;
    /** `auto` names the series when there is more than one; `none` never does. */
    legend?: ChartLegend;
    /** Which way the bars run. `horizontal` puts the categories on the y axis. */
    orientation?: ChartOrientation;
    /** The measure's scale. A `log` axis over a value at or below zero is drawn linear, and the console says so. */
    scale?: ChartScale;
    /** Axis titles, for the chart whose unit will not fit in the subtitle. */
    axis?: ChartAxisTitles;
    /** Writes each bar's value at its end. Overlapping labels are dropped. */
    valueLabels?: boolean;
    /** How a value is written, on a bar and on a titled or logarithmic axis. */
    valueFormat?: (value: number) => string;
    /** Rules across the measure: a baseline, a target, a budget. */
    referenceLines?: readonly ChartReferenceLine[];
    /** Whether the reader can move the view, and with what. */
    zoom?: ChartZoom;
    /** Whether hovering a mark reports its value. */
    tooltip?: boolean;
    /** Whether the reader can drag a rectangle over the marks to select them. */
    brush?: boolean;
    /** Whether marks animate into place. Reduced motion overrides it. */
    animate?: boolean;
    /** Called with the rows inside the brushed rectangle whenever it moves. */
    onSelect?: (rows: readonly ChartRecord[]) => void;
    /** SVG follows the type and the theme; canvas is for very many marks. */
    renderer?: ChartRenderer;
    class?: string;
  }

  const {
    title,
    subtitle,
    caption,
    kind = 'line',
    data,
    x,
    y,
    series,
    height,
    legend = 'auto',
    orientation = 'vertical',
    scale,
    axis,
    valueLabels = false,
    valueFormat,
    referenceLines = [],
    zoom = 'none',
    tooltip = true,
    brush = false,
    animate = false,
    onSelect,
    renderer = 'svg',
    class: className,
  }: Props = $props();

  /* The same box react/chart.tsx and the shadcn container use, so cards in a
     row have one shape whichever lane drew them. */
  const CHART_ASPECT = 'var(--chart-aspect, 16 / 9)';
  const CHART_MIN_HEIGHT = 'var(--chart-min-height, 10rem)';

  let hidden = $state<string[]>([]);

  const scatter = $derived(kind === 'scatter' || kind === 'dot');
  const horizontal = $derived(kind === 'bar' && orientation === 'horizontal');
  const format = $derived(valueFormat ?? formatChartValue);
  const names = $derived(chartSeriesNames(data, series));
  const groups = $derived(
    series && names.length > 0
      ? names.map((name, index) => ({
          name,
          color: CHART_SERIES_COLORS[index % CHART_SERIES_COLORS.length],
          rows: data.filter((row) => String(row[series]) === name),
        }))
      : [{ name: y, color: CHART_SERIES_COLORS[0], rows: [...data] }],
  );
  const value = $derived(
    chartValueScale(data, y, scale, kind === 'bar' || kind === 'area'),
  );
  $effect(() => {
    if (value.warning) console.warn(value.warning);
  });

  /* Lines and bars read one row per category with a column per series, the
     shape LayerChart's series stacks and groups on; a scatter keeps a row
     list per series, because its points share no x. */
  const categories = $derived.by(() => {
    const seen: string[] = [];
    for (const row of data) {
      const one = String(row[x]);
      if (!seen.includes(one)) seen.push(one);
    }
    return seen;
  });
  const wide = $derived(
    categories.map((category) => {
      const out: Record<string, unknown> = {
        [x]: data.find((row) => String(row[x]) === category)?.[x],
      };
      for (const group of groups) {
        const row = group.rows.find((one) => String(one[x]) === category);
        const number = row ? Number(row[y]) : NaN;
        out[group.name] = Number.isFinite(number) ? number : null;
      }
      return out;
    }),
  );
  const visible = $derived(
    groups.filter((group) => !hidden.includes(group.name)),
  );
  const layerSeries = $derived(
    visible.map((group) => ({
      key: group.name,
      label: group.name,
      color: group.color,
      ...(scatter
        ? { data: group.rows as Record<string, unknown>[] }
        : { value: group.name }),
    })),
  );
  const config = $derived(
    Object.fromEntries(
      groups.map((group) => [
        group.name,
        { label: group.name, color: group.color },
      ]),
    ) satisfies Chart.ChartConfig,
  );

  /* The value axis: the reader's domain or the data's, log where asked. */
  const valueScale = $derived(
    value.type === 'log' ? scaleLog() : scaleLinear(),
  );
  const valueDomain = $derived(value.domain ?? undefined);

  /* A scatter has no zero to anchor on, so both of its axes run over the
     data rounded out to tick values. Computed here rather than with
     LayerChart's xNice/yNice, which round the domain after the padding that
     keeps edge points inside the frame and so can still clip them. */
  function niceExtent(key: string): [number, number] | undefined {
    const values = data.map((row) => Number(row[key])).filter(Number.isFinite);
    if (values.length === 0) return undefined;
    const [low, high] = scaleLinear()
      .domain([Math.min(...values), Math.max(...values)])
      // Five ticks' worth of rounding, the step the axis labels land on.
      .nice(5)
      .domain();
    return [low, high];
  }
  const scatterX = $derived(scatter ? niceExtent(x) : undefined);
  const scatterY = $derived(
    scatter ? (valueDomain ?? niceExtent(y)) : undefined,
  );
  const valueAxisProps = $derived({
    tickMarks: false,
    ...(value.ticks ? { ticks: value.ticks } : {}),
    ...(valueFormat ? { format: (one: number) => format(one) } : {}),
    ...(axis?.valueLabel
      ? { label: axis.valueLabel, labelPlacement: 'middle' as const }
      : {}),
  });
  const categoryAxisProps = $derived({
    tickMarks: false,
    ...(axis?.categoryLabel
      ? { label: axis.categoryLabel, labelPlacement: 'middle' as const }
      : {}),
  });

  /* A continuous x is ticked about every 80 pixels, the spacing the static
     lanes use, so a narrow card gets fewer labels rather than overlapping
     ones. Weeks, runs, indexes: an x that only takes whole values keeps whole
     ticks when the reader zooms in, rather than labeling week 4.5. */
  type TickScale = {
    range: () => number[];
    ticks?: (count: number) => number[];
  };
  const wholeX = $derived(
    data.every((row) => Number.isInteger(Number(row[x]))),
  );
  function spacedTicks(scale: TickScale): number[] {
    const [start = 0, end = 0] = scale.range();
    const count = Math.max(2, Math.round(Math.abs(end - start) / 80));
    const ticks = scale.ticks?.(count) ?? [];
    return wholeX ? ticks.filter(Number.isInteger) : ticks;
  }
  const continuousXAxisProps = $derived({
    ...categoryAxisProps,
    ticks: spacedTicks,
    ...(wholeX ? { format: (one: number) => one.toLocaleString('en-US') } : {}),
  });

  const annotations = $derived(
    referenceLines.map((line) => ({
      type: 'line' as const,
      layer: 'above' as const,
      ...(horizontal || (scatter && false)
        ? { x: line.value }
        : { y: line.value }),
      label: line.label,
      labelPlacement: horizontal
        ? ('top-right' as const)
        : ('top-left' as const),
      props: {
        line: {
          class: 'helia-chart-interactive__reference',
          'stroke-dasharray': '4 3',
        },
        label: { class: 'helia-chart-interactive__reference-label' },
      },
    })) as ChartAnnotations,
  );

  /* ---- Zoom: the x domain the reader has narrowed to, if any. ---- */
  let xWindow = $state<[number, number] | null>(null);
  const numericX = $derived(
    !scatter &&
      kind !== 'bar' &&
      data.every((row) => Number.isFinite(Number(row[x]))),
  );
  const fullX = $derived.by((): [number, number] | null => {
    if (!numericX) return null;
    const values = data.map((row) => Number(row[x]));
    return [Math.min(...values), Math.max(...values)];
  });

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const motion = $derived(animate && !reducedMotion ? 'tween' : 'none');

  /* ---- Selection: the rows inside the brushed rectangle. ---- */
  function select(detail: { brush: { x: unknown; y: unknown } }) {
    if (!onSelect) return;
    const [x0, x1] = (detail.brush.x ?? []) as [number?, number?];
    const [y0, y1] = (detail.brush.y ?? []) as [number?, number?];
    if (
      x0 === undefined ||
      x1 === undefined ||
      y0 === undefined ||
      y1 === undefined
    ) {
      onSelect([]);
      return;
    }
    const picked: ChartRecord[] = [];
    for (const group of visible) {
      for (const row of group.rows) {
        const px = Number(row[x]);
        const py = Number(row[y]);
        if (
          px >= Math.min(x0, x1) &&
          px <= Math.max(x0, x1) &&
          py >= Math.min(y0, y1) &&
          py <= Math.max(y0, y1)
        ) {
          picked.push(row);
        }
      }
    }
    onSelect(picked);
  }

  const entries = $derived(chartLegendEntries({ data, series }, legend));
  const label = $derived(subtitle ? `${title}. ${subtitle}` : title);
  const plotStyle = $derived(
    `aspect-ratio: ${CHART_ASPECT}; min-block-size: ${CHART_MIN_HEIGHT};` +
      (height ? ` block-size: ${height}px; --chart-aspect: auto;` : ''),
  );

  const common = $derived({
    axis: true,
    grid: scatter
      ? true
      : horizontal
        ? { x: true, y: false }
        : { x: false, y: true },
    rule: false,
    legend: false,
    annotations,
    tooltipContext: tooltip ? undefined : false,
    padding: { top: 8, right: 12, bottom: 24, left: 36 },
  });
</script>

<figure
  class={['helia-chart not-content', className]}
  data-chart-kind={kind}
  data-chart-interactive=""
>
  <div class="helia-chart__head">
    <p class="helia-chart__title">{title}</p>
    {#if subtitle}<p class="helia-chart__subtitle">{subtitle}</p>{/if}
  </div>
  {#if entries.length > 0}
    <ul class="helia-chart__legend">
      {#each entries as entry (entry.label)}
        <li>
          <button
            type="button"
            class="helia-chart__toggle"
            aria-pressed={!hidden.includes(entry.label)}
            onclick={() =>
              (hidden = hidden.includes(entry.label)
                ? hidden.filter((name) => name !== entry.label)
                : [...hidden, entry.label])}
          >
            <span
              class="helia-chart__swatch"
              style={`--helia-chart-swatch: ${entry.color}`}
            ></span>
            {entry.label}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  <div
    class="helia-chart__plot"
    role="img"
    aria-label={label}
    style={plotStyle}
  >
    <Chart.Container {config} class="h-full w-full" style="aspect-ratio: auto;">
      {#if kind === 'bar'}
        <BarChart
          data={wide}
          {x}
          series={layerSeries}
          seriesLayout="group"
          orientation={horizontal ? 'horizontal' : 'vertical'}
          xScale={horizontal ? valueScale : scaleBand()}
          yScale={horizontal ? scaleBand() : valueScale}
          xDomain={horizontal ? valueDomain : undefined}
          yDomain={horizontal ? undefined : valueDomain}
          bandPadding={0.2}
          groupPadding={0.05}
          labels={valueLabels
            ? { placement: 'outside', format: (one: number) => format(one) }
            : false}
          {...common}
          props={{
            bars: { radius: 3, rounded: 'edge', motion },
            xAxis: horizontal ? valueAxisProps : categoryAxisProps,
            yAxis: horizontal ? categoryAxisProps : valueAxisProps,
            highlight: { area: true },
          }}
        >
          {#snippet tooltip()}<Chart.Tooltip />{/snippet}
        </BarChart>
      {:else if scatter}
        <ScatterChart
          {x}
          {y}
          series={layerSeries}
          yScale={valueScale}
          xDomain={scatterX}
          yDomain={scatterY}
          {...common}
          grid={{ x: true, y: true, xTicks: spacedTicks }}
          brush={brush
            ? {
                axis: 'both',
                // ScatterChart zooms to a brushed box by default; here the box is
                // a selection the reader keeps, so it must stay drawn.
                zoomOnBrush: false,
                classes: { range: 'helia-chart-interactive__brush' },
                onBrushEnd: select,
                onChange: select,
              }
            : false}
          props={{
            points: { r: 4.5, motion },
            xAxis: continuousXAxisProps,
            yAxis: valueAxisProps,
          }}
        >
          {#snippet tooltip()}<Chart.Tooltip labelKey={x} />{/snippet}
        </ScatterChart>
      {:else}
        {@const LaneChart = kind === 'area' ? AreaChart : LineChart}
        <LaneChart
          data={wide}
          {x}
          series={layerSeries}
          xScale={numericX ? scaleLinear() : scaleBand()}
          xDomain={xWindow ?? undefined}
          yScale={valueScale}
          yDomain={valueDomain}
          yNice
          {...common}
          transform={zoom !== 'none' && numericX
            ? { mode: 'domain', axis: 'x' }
            : undefined}
          props={{
            xAxis: numericX ? continuousXAxisProps : categoryAxisProps,
            yAxis: valueAxisProps,
            highlight: { points: true, lines: true },
          }}
        >
          <!-- The marks are drawn here rather than by LineChart's default so each
               observation gets a point, as the ECharts original did: with
               twelve weeks, the reader reads values off points, not off the
               curve between them. -->
          {#snippet marks({ context })}
            {#each context.series.visibleSeries as one (one.key)}
              {#if kind === 'area'}
                <Area
                  seriesKey={one.key}
                  curve={curveMonotoneX}
                  fillOpacity={0.16}
                  fill={one.color}
                  {motion}
                />
              {/if}
              <Spline
                seriesKey={one.key}
                curve={curveMonotoneX}
                strokeWidth={2}
                {motion}
              />
              <Points
                seriesKey={one.key}
                r={3}
                fill={one.color}
                class="helia-chart-interactive__point"
              />
            {/each}
          {/snippet}
          {#snippet tooltip()}<Chart.Tooltip />{/snippet}
        </LaneChart>
      {/if}
    </Chart.Container>
  </div>
  {#if zoom === 'slider' && numericX && fullX}
    <!-- The slider: the whole run in miniature, with a brush that sets the
         window the plot above draws. -->
    <div class="helia-chart-interactive__slider">
      <LineChart
        data={wide}
        {x}
        series={layerSeries}
        xScale={scaleLinear()}
        axis={false}
        grid={false}
        rule={false}
        tooltipContext={false}
        padding={{ top: 2, right: 0, bottom: 2, left: 0 }}
        brush={{
          axis: 'x',
          // The window stays drawn on the miniature: it is the slider's thumb.
          zoomOnBrush: false,
          classes: { range: 'helia-chart-interactive__brush' },
          onChange: (detail: { brush: { x: unknown } }) => {
            const range = detail.brush.x as [number, number] | null;
            xWindow = range && range[0] !== range[1] ? range : null;
          },
        }}
        props={{ spline: { strokeWidth: 1, opacity: 0.6 } }}
      />
    </div>
  {/if}
  {#if caption}<figcaption class="helia-chart__caption">
      {caption}
    </figcaption>{/if}
</figure>

<style>
  /* A track behind the miniature, so the strip reads as a control rather
     than a second, smaller chart. */
  .helia-chart-interactive__slider {
    block-size: 2rem;
    margin-block-start: var(--helia-space-2);
    margin-inline-start: 36px;
    margin-inline-end: 12px;
    border: 1px solid var(--helia-chart-grid, var(--border));
    border-radius: 4px;
    cursor: ew-resize;
  }

  /* A ring in the page color, so points that meet a crossing line stay
     legible. */
  :global(.helia-chart-interactive__brush) {
    background: color-mix(
      in oklab,
      var(--helia-chart-ink, currentColor) 14%,
      transparent
    );
    border: 1px solid
      color-mix(in oklab, var(--helia-chart-ink, currentColor) 45%, transparent);
  }

  :global(.helia-chart-interactive__point) {
    stroke: var(--background);
    stroke-width: 1;
  }

  :global(.helia-chart-interactive__reference) {
    stroke: var(--helia-chart-ink);
  }

  :global(.helia-chart-interactive__reference-label) {
    fill: var(--helia-chart-ink);
    font-size: var(--helia-text-label);
  }
</style>
