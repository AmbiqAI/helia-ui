<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A trend at control size, drawn at build and shipped as inline SVG.

  It takes the same path as `Chart`: d3 draws the line on the server, the
  colors are written as custom properties rather than resolved, and no chart
  code reaches the browser. What it leaves out is the frame (no axes, no
  gridlines, no title) because a sparkline is read beside a figure that
  already says what the number is.

  One series only. The color is `--helia-chart-1` unless the composition sets
  `--accent`, which is how a sparkline in a product card takes the product's
  hue without a prop for it.

  `ariaLabel` is required: the drawing has no axis and no title, so the
  sentence a screen reader gets is the only reading of it there is.
-->
<script lang="ts" module>
  const CLIENT_PLACEHOLDER = ' ';
</script>

<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import {
    SPARKLINE_HEIGHT,
    SPARKLINE_WIDTH,
    type SparklineKind,
  } from '@ambiqai/helia-ui-core/chart-plot-spec';

  interface Props extends HTMLAttributes<HTMLSpanElement> {
    /** The series, in order. The index is the horizontal position. */
    values: readonly number[];
    /** What the trend says, as one sentence. The accessible name of the SVG. */
    ariaLabel: string;
    /** `line` draws the stroke alone; `area` fills under it as well. */
    kind?: SparklineKind;
    /** The width, in pixels, the sparkline is laid out at. It ships at that size. */
    width?: number;
    /** The height, in pixels, the sparkline is laid out at. */
    height?: number;
    /** Draws a dot on the last point, where a reader looks first. */
    marker?: boolean;
    /** The last point written out, set beside the line. The caller formats it, units and all. */
    lastValue?: string;
  }

  const {
    values,
    ariaLabel,
    kind = 'line',
    width = SPARKLINE_WIDTH,
    height = SPARKLINE_HEIGHT,
    marker = false,
    lastValue,
    class: className,
    ...rest
  }: Props = $props();

  async function render() {
    if (!import.meta.env.SSR) return CLIENT_PLACEHOLDER;
    const { sparklineSvg } = await import('../chart-svg.js');
    return sparklineSvg({
      kind,
      values,
      width,
      height,
      color: 'var(--accent, var(--helia-chart-1))',
      marker,
      ariaLabel,
    });
  }

  const svg = await render();
</script>

<span
  class={['helia-sparkline', className]}
  data-sparkline-kind={kind}
  {...rest}
>
  <span class="helia-sparkline__plot">
    <!-- svelte-ignore hydration_html_changed -->
    {@html svg}
  </span>
  {#if lastValue !== undefined}<span class="value">{lastValue}</span>{/if}
</span>

<style>
  .helia-sparkline {
    align-items: center;
    display: inline-flex;
    gap: var(--helia-space-2);
  }

  /* The drawing keeps the size it was laid out at: it is a control beside a
     figure, not a figure that scales into a column. The svg arrives through
     `{@html}`, so it carries no scope. */
  .helia-sparkline__plot :global(svg) {
    display: block;
    overflow: visible;
  }

  .value {
    color: var(--helia-ink-secondary);
    font-size: var(--helia-text-label);
    font-variant-numeric: tabular-nums;
    line-height: var(--helia-leading-tight);
  }
</style>
