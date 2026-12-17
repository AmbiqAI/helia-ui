<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  The worked example behind the charts section of the migration guide.

  MkDocs carries this series as data attributes on an empty div, which
  `chart-init.js` reads at load and hands to Plotly. The numbers are the same
  numbers here; the difference is a typed module the build can see, drawn by
  LayerChart inside the package's shadcn chart container.

  The series is illustrative, not measured: it exists to show the shape of the
  conversion, not to state anything about a part.
-->
<script lang="ts">
  import { LineChart } from 'layerchart';
  import * as Chart from '#lib/ui/chart/index.js';

  const windows = [
    { window: 0, rt: 5.4, aot: 4.9 },
    { window: 1, rt: 5.2, aot: 4.8 },
    { window: 2, rt: 5.6, aot: 4.7 },
    { window: 3, rt: 5.1, aot: 4.9 },
    { window: 4, rt: 5.3, aot: 4.6 },
    { window: 5, rt: 5.2, aot: 4.8 },
  ];

  /* A Plotly `trace.name` and a hand-picked hex per trace become one config
     entry per series. The color is a token, so the chart follows the theme
     instead of carrying a palette of its own. */
  const config = {
    rt: { label: 'heliaRT', color: 'var(--chart-1)' },
    aot: { label: 'heliaAOT', color: 'var(--chart-2)' },
  } satisfies Chart.ChartConfig;
</script>

<Chart.Container {config}>
  <LineChart
    data={windows}
    x="window"
    series={[
      { key: 'rt', label: config.rt.label, color: 'var(--color-rt)' },
      { key: 'aot', label: config.aot.label, color: 'var(--color-aot)' },
    ]}
    axis
    grid={{ x: false, y: true }}
    rule={false}
    padding={{ top: 8, right: 12, bottom: 36, left: 40 }}
    props={{
      spline: { strokeWidth: 2 },
      xAxis: {
        tickMarks: false,
        ticks: windows.map((row) => row.window),
        format: (value: number) => String(value),
        label: 'Window',
        labelPlacement: 'middle',
      },
      yAxis: { tickMarks: false, format: (value: number) => `${value}ms` },
    }}
  >
    {#snippet tooltip()}
      <Chart.Tooltip />
    {/snippet}
  </LineChart>
</Chart.Container>
