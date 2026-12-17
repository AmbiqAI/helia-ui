---
title: Data display
description: The static data table, the d3 chart, the interactive LayerChart chart, and the shadcn chart wrapper over LayerChart.
---

<script>
  import DataTable from '#lib/parts/DataTable.svelte';
  import RefIndex from '#lib/parts/RefIndex.svelte';
  import ChartInteractiveShowcase from '#site/islands/ChartInteractiveShowcase.svelte';
  import ChartPlotShowcase from '#site/islands/ChartPlotShowcase.svelte';
  import ChartShowcase from '#site/islands/ChartShowcase.svelte';
  import MkDocsChartMigration from '#site/islands/MkDocsChartMigration.svelte';
  import { INDEX_GROUPS, INDEX_MODEL, INDEX_OVERLAY } from '#site/lib/ref-index-gallery-model.js';
</script>

## Dense data table

Tables are for comparison and dense structured data—not primary navigation.

<DataTable
  caption="Representative engine comparison"
  columns={['Engine', 'Latency', 'Peak RAM', 'Flash', 'Status']}
  rows={[
    ['heliaRT', '5.2 ms', '196 KB', '412 KB', 'Released'],
    ['heliaAOT', '4.8 ms', '184 KB', '286 KB', 'Beta'],
    ['TFLM', '7.9 ms', '212 KB', '438 KB', 'Reference'],
    ['CMSIS-NN', '6.7 ms', '204 KB', '354 KB', 'Reference'],
    ['Reference C', '12.4 ms', '176 KB', '248 KB', 'Baseline'],
  ]}
  pageSize={3}
/>

A table that becomes a tool rather than a comparison belongs with the Svelte
components instead: the shadcn-svelte table primitives draw it, TanStack drives
the sorting and the paging, and the page pays for the script that runs it.

## Symbol index

`RefIndex` is the searchable half of a generated API reference. The rows are
built at build time from the same `reference.json` the reference pages are a
view of, and the rows arrive in the prerendered HTML, so a Markdown page writes
one tag and the reader gets a filter over the whole library.

It is the only part whose job starts after the page loads. A filter is the one
thing on a reference page that has to happen in the reader's hands, and the
alternative is every consuming site writing the same component itself.

```svelte
<script>
  import { RefIndex } from '@ambiqai/helia-ui-svelte';
  import reference from '../../static/reference/api/reference.json';
  import { groups } from '../../reference.config.json';
</script>

<RefIndex {reference} base="/my-product/" {groups} />
```

Facets are derived, not declared: the data type comes off the name suffix a
kernel library already encodes, the header off the declaring file, and the
group off a config of name patterns. A facet with no values renders no control,
which is why the path filter below exists only because the manifest supplies
it. Search matches the name, the summary, the module and every facet value.

Prerequisites, the buffer-size rule, tolerances and supported paths are not in
any declaration. They come from an overlay keyed by symbol name, which is the
shape a kernel manifest takes, and a row that the overlay covers gains a
disclosure. Two of the fourteen rows below are covered.

The library is invented and so are the routes: the links are the anchors a
generated reference serves, and this site publishes no such reference, so they
are here to be read rather than followed.

<RefIndex
  reference={INDEX_MODEL}
  groups={INDEX_GROUPS}
  overlay={INDEX_OVERLAY}
  base="/helia-ui/svelte/"
  label="Kernel index"
  placeholder="Filter kernels by name"
  height="24rem"
/>

## Charts

`ChartPlot` is the client counterpart of the `Chart` part: the same props, the
same frame, the same marks, drawn in the browser instead of at build. Reach
for it when the data is not known until the page runs — a filter, a range the
reader picks, a live feed. When the data is known at build, use the `Chart`
part instead and the page ships no chart JavaScript at all.

Both lay their figures out with d3's scales, ticks and path generators, and
both write plain SVG, so the two are indistinguishable except that this one
resizes with the column. d3 is the default for new charts. The shadcn chart
wrapper further down stays for the shadcn compatibility path: it is the
registry component, so a shadcn block that expects `Chart.Container` keeps
working.

```ts
import { ChartPlot } from '@ambiqai/helia-ui-svelte/ui/chart-plot';
```

<ChartPlotShowcase/>

## Interactive charts

`ChartInteractive` takes the same props as `ChartPlot` and draws them with
LayerChart, which is the interactive layer: a tooltip on hover, a legend that
toggles a series, a zoom on the axis, a brush that hands the selected rows back
through `onSelect`. The title, subtitle, legend and caption are the same HTML
and the same classes as the d3 parts, so the two are one figure with different
behavior; LayerChart is given the plot area and nothing else.

Reach for `Chart` first. The part ships inline SVG and zero JavaScript, and
`ChartPlot` redraws the same figure in the browser when the data is not known
until the page runs. `ChartInteractive` costs a charting runtime, so it earns
its place only when the reader has to do something to the chart to get the
answer — narrow a range, drop a series, select a group. The
[charting candidates](/helia-ui/svelte/components/charts-candidates/) page puts the two
lanes side by side with what each costs.

```ts
import { ChartInteractive } from '@ambiqai/helia-ui-svelte/ui/chart-interactive';
```

<ChartInteractiveShowcase/>

## Plots

These standard examples use the shadcn-svelte chart wrapper over LayerChart.
Use bars for direct comparison and scatter plots for tradeoffs between two
measures; keep the framing compact and the number of series restrained.

<ChartShowcase animate />

## A converted MkDocs chart

The worked example behind the
[charts section of the migration guide](/helia-ui/svelte/migrating-from-mkdocs/#charts).
On the MkDocs side this is two Plotly traces carried as data attributes on an
empty div and drawn by `chart-init.js` at load. Here the series are a typed
module the build can see, the renderer is the package's shadcn chart wrapper over LayerChart, and the two
colors are `--chart-1` and `--chart-2` rather than hexes, so the lines follow
the theme.

The series is illustrative and not a measurement of any part.

<MkDocsChartMigration/>
