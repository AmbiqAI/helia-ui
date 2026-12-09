<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A chart drawn at build and shipped as inline SVG. No client script.

  The drawing is d3's scales and shapes, assembled as text on the server
  (`chart-svg.ts`); the browser build keeps the prerendered markup and never
  loads d3. What comes out carries the palette as `var(--helia-chart-*)`
  rather than resolved colors, so the theme toggle moves a chart that will
  never be redrawn.

  The title, the subtitle, the legend and the caption are this part's HTML,
  not the SVG's: they are page type and belong on the package type scale. The
  subtitle is where "Y against X" goes, so an axis is titled only where the
  unit will not fit in that sentence (a ratio, a log axis) through `axis`.

  The chart carries no frame of its own. Put it in a `Card` where the page
  wants one.
-->
<script lang="ts" module>
  /* The client value: non-empty, so the `{@html}` block claims the server's
     nodes on hydration and keeps them. */
  const CLIENT_PLACEHOLDER = ' ';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import {
    CHART_HEIGHT,
    CHART_WIDTH,
    chartLegendEntries,
    type ChartAxisTitles,
    type ChartDensity,
    type ChartKind,
    type ChartLegend,
    type ChartOrientation,
    type ChartRecord,
    type ChartReferenceLine,
    type ChartScale,
  } from '@ambiqai/helia-ui-core/chart-plot-spec';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
    /** The chart's heading. Also the accessible name of the SVG. */
    title: string;
    /** What is plotted against what. Stands in for the axis titles. */
    subtitle?: string;
    /** A note under the chart: provenance, units, a caveat. */
    caption?: string;
    /** Which marks to draw. `dot` and `scatter` draw the same mark; only `scatter` grids both axes. */
    kind?: ChartKind;
    /** The rows. Every row carries the `x`, `y` and `series` keys. */
    data: readonly ChartRecord[];
    /** Key on each row for the horizontal position. */
    x: string;
    /** Key on each row for the vertical position. */
    y: string;
    /** Key whose distinct values split the rows into series. Omit it for one series. */
    series?: string;
    /** The height, in pixels, the chart is laid out at. */
    height?: number;
    /** The width, in pixels, the chart is laid out at. The SVG then scales to its container and keeps that aspect ratio, so pick a width near the one it is shown at. */
    width?: number;
    /** Moves the margins and the tick count. */
    density?: ChartDensity;
    /** `auto` names the series when there is more than one; `none` never does. */
    legend?: ChartLegend;
    /** Which way the bars run. `horizontal` puts the categories on the y axis and takes the left margin from the longest label. */
    orientation?: ChartOrientation;
    /** The measure's scale. A `log` axis over a value at or below zero is drawn linear, and the build says so. */
    scale?: ChartScale;
    /** Axis titles, for the chart whose unit will not fit in the subtitle. */
    axis?: ChartAxisTitles;
    /** Writes each bar's value at its end, where the bands leave room for it. */
    valueLabels?: boolean;
    /** How a value is written, on a bar and on a titled or logarithmic axis. */
    valueFormat?: (value: number) => string;
    /** Rules across the measure: a baseline, a target, a budget. */
    referenceLines?: readonly ChartReferenceLine[];
    /** Anything that belongs under the chart and above the caption. */
    children?: Snippet;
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
    height = CHART_HEIGHT,
    width = CHART_WIDTH,
    density = 'default',
    legend = 'auto',
    orientation = 'vertical',
    scale,
    axis,
    valueLabels = false,
    valueFormat,
    referenceLines,
    class: className,
    children,
    ...rest
  }: Props = $props();

  const entries = $derived(chartLegendEntries({ data, series }, legend));

  async function render() {
    /* First, so the browser build drops the rest, d3 and all. */
    if (!import.meta.env.SSR) return CLIENT_PLACEHOLDER;
    const { chartSvg } = await import('../chart-svg.js');
    return chartSvg({
      title,
      subtitle,
      kind,
      data,
      x,
      y,
      series,
      height,
      width,
      density,
      orientation,
      scale,
      axis,
      valueLabels,
      valueFormat,
      referenceLines,
    });
  }

  const svg = await render();
</script>

<figure class={['helia-chart', className]} data-chart-kind={kind} {...rest}>
  <div class="helia-chart__head">
    <p class="helia-chart__title">{title}</p>
    {#if subtitle}<p class="helia-chart__subtitle">{subtitle}</p>{/if}
  </div>
  {#if entries.length > 0}
    <ul class="helia-chart__legend">
      {#each entries as entry (entry.label)}
        <li>
          <span
            class="helia-chart__swatch"
            style={`--helia-chart-swatch: ${entry.color}`}
          ></span>
          {entry.label}
        </li>
      {/each}
    </ul>
  {/if}
  <div class="helia-chart__plot">
    <!-- svelte-ignore hydration_html_changed -->
    {@html svg}
  </div>
  {@render children?.()}
  {#if caption}<figcaption class="helia-chart__caption">
      {caption}
    </figcaption>{/if}
</figure>
