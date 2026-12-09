<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  The interactive chart over the same three datasets the static lane draws, so
  the two can be read against each other: the frame is identical and only the
  behavior is new.

  Each of the three carries a different interaction rather than all of them at
  once, because the question the page has to answer is which interaction is
  worth an island, not what the library can do.
-->
<script lang="ts">
  import { ChartInteractive } from '#lib/ui/chart-interactive/index.js';
  import {
    buildSeries,
    trafficSeries,
    weightSeries,
  } from '#site/lib/chart-gallery-data.js';

  let selected = $state(0);
</script>

<div data-chart-interactive-demo="" class="not-content grid gap-6">
  <ChartInteractive
    title="Weekly page views"
    subtitle="Page views against week of the quarter, by section"
    caption="Drag the slider or scroll over the plot to narrow the weeks. Synthetic series."
    kind="line"
    data={trafficSeries}
    x="week"
    y="views"
    series="section"
    height={280}
    zoom="slider"
  />
  <ChartInteractive
    title="Build time by stage"
    subtitle="Wall-clock seconds against build stage, by cache profile"
    caption="Hover a stage to compare the profiles; use the legend to drop one."
    kind="bar"
    data={buildSeries}
    x="stage"
    y="seconds"
    series="profile"
    height={260}
  />
  <!-- ECharts needed a toolbox button to arm the brush; LayerChart's brush is
       always armed, so the caption drops that step. -->
  <ChartInteractive
    title="Page weight against performance"
    subtitle="Lighthouse score against transferred kilobytes, by template"
    caption={selected > 0
      ? `${selected} pages in the selection.`
      : 'Drag across the marks to select pages.'}
    kind="scatter"
    data={weightSeries}
    x="transferKb"
    y="score"
    series="template"
    height={260}
    brush
    onSelect={(rows) => (selected = rows.length)}
  />
</div>
