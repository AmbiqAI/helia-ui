<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The client counterpart of the `Chart` part: the same props, the same frame,
  the same marks, drawn in the browser instead of at build.

  Reach for it where the data is not known at build: a filter, a live feed, a
  range the reader picks. Everywhere else `Chart` is the cheaper answer,
  because it ships no JavaScript at all.

  It measures its column and redraws at that width, so the type stays the size
  it was drawn at. helia-ui's version also redrew on a theme change, because
  Plot sized its margins from ticks it measured in the current face; the d3
  renderer measures nothing, so the `var()` palette is all a theme flip needs.
-->
<script lang="ts">
  import { onMount } from 'svelte';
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
  import { chartSvg } from '../../chart-svg.js';

  interface Props {
    /** The chart's heading. Also the accessible name of the SVG. */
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
    /** The height, in pixels. */
    height?: number;
    /** The width the chart is laid out at until the container has been measured. */
    width?: number;
    /** Moves the margins and the tick count. */
    density?: ChartDensity;
    /** `auto` names the series when there is more than one; `none` never does. */
    legend?: ChartLegend;
    /** Which way the bars run. `horizontal` puts the categories on the y axis. */
    orientation?: ChartOrientation;
    /** The measure's scale. Linear and anchored at zero when unset. */
    scale?: ChartScale;
    /** Axis titles, for the chart whose unit will not fit in the subtitle. */
    axis?: ChartAxisTitles;
    /** Writes each bar's value at its end, where the bands leave room for it. */
    valueLabels?: boolean;
    /** How a value is written, on a bar and on a titled or logarithmic axis. */
    valueFormat?: (value: number) => string;
    /** Rules across the measure: a baseline, a target, a budget. */
    referenceLines?: readonly ChartReferenceLine[];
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
  }: Props = $props();

  let host: HTMLDivElement;
  /* Zero until mounted: the figure is drawn in the browser only, as the
     React island was, so the server sends the frame and an empty plot. */
  let measured = $state(0);
  let mounted = $state(false);

  onMount(() => {
    mounted = true;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) measured = Math.round(entry.contentRect.width);
    });
    observer.observe(host);
    return () => observer.disconnect();
  });

  const svg = $derived(
    mounted
      ? chartSvg({
          title,
          subtitle,
          kind,
          data,
          x,
          y,
          series,
          height,
          width: measured > 0 ? measured : width,
          density,
          orientation,
          scale,
          axis,
          valueLabels,
          valueFormat,
          referenceLines,
        })
      : '',
  );
  const entries = $derived(chartLegendEntries({ data, series }, legend));
</script>

<figure class={['helia-chart not-content', className]} data-chart-kind={kind}>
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
  <div class="helia-chart__plot" bind:this={host}>{@html svg}</div>
  {#if caption}<figcaption class="helia-chart__caption">
      {caption}
    </figcaption>{/if}
</figure>
