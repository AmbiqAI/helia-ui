<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  The live trace, as plain SVG: d3-scale maps values to pixels and d3-shape
  writes the path, and Svelte owns every element. Nothing here keeps state of
  its own, so a frame is one `d` attribute and nothing else that moves.
-->
<script lang="ts">
  import { scaleLinear } from 'd3-scale';
  import { line } from 'd3-shape';

  import { WINDOW_SECONDS, type StreamPoint } from '../stream/stream.svelte.ts';

  /* The simulated waveform is a normalized pulse; a real one needs the ADC range. */
  const Y_DOMAIN: [number, number] = [-2, 2];
  const X_TICKS = [-4, -3, -2, -1, 0];
  const Y_TICKS = [-2, -1, 0, 1, 2];
  const MARGIN = { top: 8, right: 16, bottom: 28, left: 40 };

  let { points }: { points: StreamPoint[] } = $props();

  let width = $state(0);
  let height = $state(0);

  /*
   * Fixed domains on both axes, so new samples slide the trace instead of
   * rescaling it every frame — a moving domain reads as a jitter. The scales
   * change only when the panel is resized.
   */
  const x = $derived(
    scaleLinear()
      .domain([-WINDOW_SECONDS, 0])
      .range([MARGIN.left, Math.max(MARGIN.left, width - MARGIN.right)]),
  );
  const y = $derived(
    scaleLinear()
      .domain(Y_DOMAIN)
      .range([Math.max(MARGIN.top, height - MARGIN.bottom), MARGIN.top]),
  );

  /*
   * The default linear curve, so path generation is linear in point count, and
   * no point marks or tooltip: hit-testing 240 points on a trace that moves
   * every frame costs more than it tells anyone. No transition either — a
   * tween would restart on every frame and never finish.
   */
  const path = $derived(
    line<StreamPoint>()
      .x((point) => x(point.t))
      .y((point) => y(point.value))(points) ?? '',
  );
</script>

{#if points.length === 0}
  <div
    class="flex h-full items-center justify-center text-small text-ink-muted"
    data-testid="chart-empty"
  >
    Connect a source to start the trace.
  </div>
{:else}
  <div
    class="h-full min-h-[20rem] w-full"
    bind:clientWidth={width}
    bind:clientHeight={height}
  >
    {#if width > 0 && height > 0}
      <svg
        class="signal-chart block"
        {width}
        {height}
        viewBox={`0 0 ${String(width)} ${String(height)}`}
        role="img"
        aria-label="Live PPG trace, the last four seconds"
      >
        <g class="signal-chart__grid">
          {#each Y_TICKS as tick (tick)}
            <line
              x1={MARGIN.left}
              x2={width - MARGIN.right}
              y1={y(tick)}
              y2={y(tick)}
            />
          {/each}
        </g>
        <g class="signal-chart__labels">
          {#each Y_TICKS as tick (tick)}
            <text
              x={MARGIN.left - 8}
              y={y(tick)}
              text-anchor="end"
              dominant-baseline="middle"
            >
              {tick}
            </text>
          {/each}
          {#each X_TICKS as tick (tick)}
            <text x={x(tick)} y={height - 8} text-anchor="middle">
              {tick.toFixed(0)}s
            </text>
          {/each}
        </g>
        <path class="signal-chart__trace" d={path} data-testid="signal-trace" />
      </svg>
    {/if}
  </div>
{/if}

<style>
  /* `--chart-1` is the package's ramp, aliased in shadcn.css to the same
     `--helia-chart-*` series the Chart part draws with, so the trace follows
     the theme flip without this file knowing a color. */
  .signal-chart__trace {
    fill: none;
    stroke: var(--chart-1);
    stroke-width: 2;
    stroke-linejoin: round;
  }

  .signal-chart__grid line {
    stroke: var(--border);
  }

  .signal-chart__labels text {
    fill: var(--muted-foreground);
    font-size: var(--helia-text-caption, 0.75rem);
    font-variant-numeric: tabular-nums;
  }
</style>
