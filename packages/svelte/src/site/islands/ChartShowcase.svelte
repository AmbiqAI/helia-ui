<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The Data display page's shadcn chart demo: a bar comparison and a scatter
  tradeoff, each in a card. Port of helia-ui's React `ChartShowcase`, which
  drew them with Recharts inside the shadcn `ChartContainer`; here the same
  container is shadcn-svelte's and LayerChart draws.

  `animate` holds the bars at zero until the cards scroll into view, so the
  entrance is seen rather than spent above the fold.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { BarChart, ScatterChart } from 'layerchart';
  import * as Card from '#lib/ui/card/index.js';
  import * as Chart from '#lib/ui/chart/index.js';

  const comparisonData = [
    { engine: 'heliaRT', latency: 5.2 },
    { engine: 'heliaAOT', latency: 4.8 },
    { engine: 'TFLM', latency: 7.9 },
  ];

  const footprintData = [
    { id: 'heliaRT', ram: 196, latency: 5.2 },
    { id: 'heliaAOT', ram: 184, latency: 4.8 },
    { id: 'TFLM', ram: 212, latency: 7.9 },
    { id: 'CMSIS-NN', ram: 204, latency: 6.7 },
    { id: 'Reference C', ram: 176, latency: 12.4 },
  ];

  const latencyConfig = {
    latency: { label: 'Latency', color: 'var(--chart-1)' },
  } satisfies Chart.ChartConfig;

  const footprintConfig = {
    latency: { label: 'Runtime', color: 'var(--chart-2)' },
  } satisfies Chart.ChartConfig;

  interface Props {
    animate?: boolean;
  }

  const { animate = false }: Props = $props();

  // svelte-ignore state_referenced_locally -- the flag is read once, at mount
  let motionReady = $state(!animate);
  let container: HTMLDivElement;

  onMount(() => {
    if (motionReady) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      motionReady = true;
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        motionReady = true;
        observer.disconnect();
      },
      { rootMargin: '160px 0px', threshold: 0.15 },
    );
    observer.observe(container);
    return () => observer.disconnect();
  });
</script>

<div
  bind:this={container}
  data-chart-motion-ready={motionReady ? 'true' : 'false'}
  class="not-content grid gap-3 md:grid-cols-2"
>
  <Card.Root>
    <Card.Header>
      <Card.Title>Runtime latency</Card.Title>
      <Card.Description>
        Median milliseconds per inference · lower is better
      </Card.Description>
    </Card.Header>
    <Card.Content>
      <Chart.Container config={latencyConfig}>
        <BarChart
          data={comparisonData}
          x="engine"
          y="latency"
          yDomain={[0, 9.25]}
          bandPadding={0.2}
          series={[
            {
              key: 'latency',
              label: latencyConfig.latency.label,
              color: 'var(--color-latency)',
            },
          ]}
          axis
          grid={{ x: false, y: true }}
          rule={false}
          labels={{
            placement: 'outside',
            format: (value: number) => `${value} ms`,
          }}
          props={{
            bars: {
              radius: 5,
              rounded: 'all',
              initialHeight: motionReady ? undefined : 0,
              motion: animate ? 'tween' : 'none',
            },
            xAxis: { tickMarks: false },
            // Recharts ticked the domain's ends plus even steps; the same
            // four values keep the card's top label at the domain ceiling.
            yAxis: {
              tickMarks: false,
              ticks: [0, 3, 6, 9.25],
              format: (value: number) => String(value),
            },
            highlight: { area: { fill: 'none' } },
          }}
        >
          {#snippet tooltip()}
            <Chart.Tooltip />
          {/snippet}
        </BarChart>
      </Chart.Container>
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>Memory and latency</Card.Title>
      <Card.Description>
        Runtime footprint tradeoff · lower-left is better
      </Card.Description>
    </Card.Header>
    <Card.Content>
      <Chart.Container config={footprintConfig}>
        <ScatterChart
          data={footprintData}
          x="ram"
          y="latency"
          xDomain={[168, 220]}
          yDomain={[4, 13]}
          series={[
            {
              key: 'latency',
              label: footprintConfig.latency.label,
              color: 'var(--color-latency)',
            },
          ]}
          axis
          grid={{
            x: true,
            y: true,
            xTicks: [168, 183, 198, 220],
            yTicks: [4, 7, 10, 13],
          }}
          padding={{ top: 8, right: 20, bottom: 28, left: 44 }}
          props={{
            points: { r: 5 },
            xAxis: {
              tickMarks: false,
              ticks: [168, 183, 198, 220],
              format: (value: number) => `${value} KB`,
            },
            yAxis: {
              tickMarks: false,
              ticks: [4, 7, 10, 13],
              format: (value: number) => `${value} ms`,
            },
          }}
        >
          {#snippet tooltip()}
            <Chart.Tooltip />
          {/snippet}
        </ScatterChart>
      </Chart.Container>
    </Card.Content>
  </Card.Root>
</div>
