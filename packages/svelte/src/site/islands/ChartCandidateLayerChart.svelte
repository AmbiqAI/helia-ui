<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  LayerChart drawing the shared dataset, with the interactions the d3 row
  does not have.

  These are the package's `ChartInteractive`, so the frame (title, subtitle,
  legend buttons) is the same HTML as the row above and only the plot area is
  LayerChart's. Each chart carries the interaction that suits it: the line
  zooms by slider and wheel, the bars compare on hover and drop a series from
  the legend, and the scatter selects the marks under a dragged rectangle.

  LayerChart is Svelte components over d3 scales and shapes, so the two rows
  agree on ticks and domains by construction; what this row adds is the
  runtime that turns pointer events into chart state.
-->
<script lang="ts">
  import { ChartInteractive } from '#lib/ui/chart-interactive/index.js';
  import { accuracyLong } from '#site/lib/chart-accuracy.js';
  import {
    accuracyFraming,
    energyFraming,
    energyLong,
    latencyFraming,
    latencyLong,
  } from '#site/lib/chart-data.js';
  import CandidateRow from '#site/charts/CandidateRow.svelte';

  const HEIGHT = 208;
  let selected = $state(0);
</script>

<CandidateRow library="layerchart">
  <ChartInteractive
    title={latencyFraming.title}
    subtitle={latencyFraming.subtitle}
    caption="Drag the slider or scroll over the plot to zoom."
    kind="line"
    data={latencyLong}
    x="inputLength"
    y="latency"
    series="runtime"
    height={HEIGHT}
    zoom="slider"
  />
  <ChartInteractive
    title={energyFraming.title}
    subtitle={energyFraming.subtitle}
    caption="Hover a target; use the legend to drop a series."
    kind="bar"
    data={energyLong}
    x="target"
    y="energy"
    series="runtime"
    height={HEIGHT}
  />
  <ChartInteractive
    title={accuracyFraming.title}
    subtitle={accuracyFraming.subtitle}
    caption={selected > 0
      ? `${selected} models in the selection.`
      : 'Drag across the marks to select.'}
    kind="scatter"
    data={accuracyLong}
    x="sizeMb"
    y="accuracy"
    series="precision"
    height={HEIGHT}
    brush
    onSelect={(rows) => (selected = rows.length)}
  />
</CandidateRow>
