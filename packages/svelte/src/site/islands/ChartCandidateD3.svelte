<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  d3 drawing the shared dataset, through the package's own renderer.

  These are the `Chart` part: `chart-svg.ts` builds each figure from d3's
  scales, ticks and path generators as a string at build, so the HTML holds
  the finished SVG and the row ships no JavaScript at all. Every color is a
  `var()`, which is why the figures follow the theme toggle without being
  drawn again.

  What d3 does not give is behavior. d3-zoom and d3-brush supply the gestures,
  but turning a gesture into a redrawn axis, a tooltip or a toggled series is
  island code, and this row deliberately has none: it is the cost floor the
  LayerChart row is measured against.
-->
<script lang="ts">
  import Chart from '#lib/parts/Chart.svelte';
  import { accuracyLong } from '#site/lib/chart-accuracy.js';
  import {
    accuracyFraming,
    energyFraming,
    energyLong,
    latencyFraming,
    latencyLong,
  } from '#site/lib/chart-data.js';
  import CandidateRow from '#site/charts/CandidateRow.svelte';

  /* The width the cards are near at three across; the SVG keeps its aspect
     and scales to the card. */
  const WIDTH = 240;
  const HEIGHT = 208;
</script>

<CandidateRow library="d3">
  <Chart
    title={latencyFraming.title}
    subtitle={latencyFraming.subtitle}
    kind="line"
    data={latencyLong}
    x="inputLength"
    y="latency"
    series="runtime"
    width={WIDTH}
    height={HEIGHT}
    density="compact"
  />
  <Chart
    title={energyFraming.title}
    subtitle={energyFraming.subtitle}
    kind="bar"
    data={energyLong}
    x="target"
    y="energy"
    series="runtime"
    width={WIDTH}
    height={HEIGHT}
    density="compact"
  />
  <Chart
    title={accuracyFraming.title}
    subtitle={accuracyFraming.subtitle}
    kind="scatter"
    data={accuracyLong}
    x="sizeMb"
    y="accuracy"
    series="precision"
    width={WIDTH}
    height={HEIGHT}
    density="compact"
  />
</CandidateRow>
