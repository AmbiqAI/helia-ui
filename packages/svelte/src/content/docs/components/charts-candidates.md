---
title: Charting candidates
description: The shipped series palette against three candidates, and d3 against LayerChart drawing the same charts, so both choices can be made by eye and by cost.
---

<script>
  import ChartPaletteCandidate from '#site/charts/ChartPaletteCandidate.svelte';
  import ChartCandidateD3 from '#site/islands/ChartCandidateD3.svelte';
  import ChartCandidateLayerChart from '#site/islands/ChartCandidateLayerChart.svelte';
  import {
    candidates,
    formatBytes,
    interactionKeys,
    interactionLabels,
  } from '#site/lib/chart-candidates.js';
  import { paletteById } from '#site/lib/chart-palettes.js';
</script>

Two choices are open on this page, and both are made here rather than argued.
The first is the series palette: which six colors a chart takes, and in what
order. The second is the library: two candidates, the same three charts, the
same numbers, the same card.

The series are synthetic. Nothing on this page is a measurement of any part.

## Palette candidates

`--helia-chart-1` through `--helia-chart-6` used to alias the advisory tones,
so the first two series were the green and the blue that a callout uses to mean
success and information, and a chart wore the status vocabulary whether or not
it meant any of it. The shipped palette below replaces all six: a light modern
blue, the page ink, and a slate ramp. It is what the tokens resolve to today,
and the gallery charts and the interactive chart follow it without being touched.

The three candidates after it are kept for the record. They are the other
directions the palette could take, drawn the same way so the shipped one can be
read against them. None of the four uses a green, and none uses a blue that
could be read as a status color.

Every step is derived from the brand scale in the package sheets: the slate
ramp is the OKLCH hue and chroma of `--helia-accent-slate` with the lightness
stepped, and the chromatic steps take the hue and chroma of
`--helia-accent-cyan`, `--helia-accent-orange`, `--helia-accent-purple` and
`--helia-accent-pink` at whatever lightness the ground calls for. The two
grounds stand side by side because the page is only ever in one of them and a
palette has to survive both.

Under each palette are the same two charts: a two-series line and a grouped
bar, drawn by the shipped `Chart` part with `--helia-chart-1` through
`--helia-chart-6` set on a wrapper. Six declarations is the whole of a palette
change, so nothing on this page is a mock-up of one. The shipped block sets the
same values the sheet does, and the smoke suite reads them back against the
document to keep the two from drifting apart.

Each palette also carries the smallest CIEDE2000 distance between any two of
its six steps, which is the number that decides whether a reader can tell one
series from another. Roughly: around 1 is the just-noticeable difference for
two patches touching each other, and two marks separated across a chart need a
good deal more than that. It is a floor, not an average, so a palette with five
well-spread steps and one near-duplicate scores as the near-duplicate.

`--helia-product-accent` resolves to `--helia-accent-slate` on this site, so
the product accent in A and B is a slate step, and C's highlighted series is
amber rather than the accent: a monochrome palette whose one highlight is
another slate is not a highlight. On a product surface that sets the dial to a
product hue, the accent steps move with it.

### Shipped. Blue and ink

{paletteById.shipped.premise}

{paletteById.shipped.tradeoff}

<ChartPaletteCandidate palette={paletteById.shipped}/>

### A. Ink-led

{paletteById.a.premise}

{paletteById.a.tradeoff}

<ChartPaletteCandidate palette={paletteById.a}/>

### B. Accent-led

{paletteById.b.premise}

{paletteById.b.tradeoff}

<ChartPaletteCandidate palette={paletteById.b}/>

### C. Monochrome plus one

{paletteById.c.premise}

{paletteById.c.tradeoff}

<ChartPaletteCandidate palette={paletteById.c}/>

## Library candidates

The split is settled, and it is two libraries rather than one. d3 is the
static layer: `Chart`, `ChartGroup` and `ChartPlot` lay their figures out with
d3's scales, ticks and path generators, at build or in the browser. LayerChart
is the interactive layer: `ChartInteractive` draws with it wherever hovering,
zooming, toggling or selecting is the point, and the shadcn chart wrapper the
plots below use is LayerChart too.

The two are not rivals so much as two floors of one building. LayerChart is
Svelte components over the same d3 scales and shapes, so a domain or a tick
that one lane computes, the other computes the same way. What separates them
is what ships: the d3 lane writes finished SVG and nothing else, and the
LayerChart lane ships a runtime that turns pointer events into chart state.

The comparison stays here because it is the evidence for that split: the rows
below are what each costs in page bytes, what it renders on the server, how it
takes a theme, and which interactions it has without being written by hand.

Every chart carries a title and a subtitle, and the subtitle says what is
plotted against what, so no axis is titled. Both rows take their series from
`--helia-chart-1` through `--helia-chart-3`, the same shipped palette the
section above draws, so a difference between the rows is the library and never
the colors.

### The facts

<table>
  <thead>
    <tr>
      <th>Library</th>
      <th>License</th>
      <th>Version</th>
      <th>Page JavaScript</th>
      <th>Server render</th>
      <th>Theming</th>
    </tr>
  </thead>
  <tbody>
    {#each candidates as candidate (candidate.id)}
      <tr>
        <td>
          {candidate.name}
          <br />
          <code>{candidate.pkg}</code>
        </td>
        <td>{candidate.license}</td>
        <td>{candidate.version}</td>
        <td>{formatBytes(candidate.bytes)}</td>
        <td>{candidate.serverRender}</td>
        <td>{candidate.theming}</td>
      </tr>
    {/each}
  </tbody>
</table>

License and version are the installed packages', read from `node_modules`. The
byte figures are minified JavaScript, not compressed, summed over the chunks
this page loads for that row and with the shared Svelte runtime taken out,
because the page pays for that once whichever library is used. The d3 row's
figure is the row's own component code: its charts are drawn at build, so d3
itself never reaches the browser. LayerChart's is half a megabyte's worth of
reasons to keep the interactive lane for the charts that need it: the package
entry pulls in layers (canvas, HTML, geography) a cartesian chart never draws.

### The interactions

<table>
  <thead>
    <tr>
      <th>Interaction</th>
      {#each candidates as candidate (candidate.id)}
        <th>{candidate.name}</th>
      {/each}
    </tr>
  </thead>
  <tbody>
    {#each interactionKeys as column (column.key)}
      <tr>
        <th scope="row">
          {column.label}
          <br />
          <small>{column.question}</small>
        </th>
        {#each candidates as candidate (candidate.id)}
          <td>
            <b>{interactionLabels[candidate.interactions[column.key].support]}</b>
            <br />
            <small>{candidate.interactions[column.key].note}</small>
          </td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>

`Native` means the library does it from options or props. `By hand` means the
page writes it and the library only gets out of the way. `No` means neither.
Each cell was checked against the installed package's own type declarations,
not its documentation.

### d3

ISC, and a toolkit rather than a chart library: d3 has no idea what a line
chart is, only scales, ticks, shapes and the arithmetic between them. The row
below is the package's `Chart` part, which composes those into the house
figure as an SVG string, with no document, so the build writes the finished
chart into the page and the row ships no JavaScript of its own.

That is also its limit. d3-zoom and d3-brush supply the gestures, and
d3-transition the motion, but each of them hands back an event and leaves the
redraw to the page. Nothing in this row moves, by design: it is the floor the
other row is measured against.

<ChartCandidateD3/>

### LayerChart

MIT, and Svelte components over d3: a chart is a `Chart` context holding the
scales, and the marks, axes, tooltip and brush are children that read it. The
row below is the package's `ChartInteractive`, so the title, subtitle and
legend are the same HTML as the row above and only the plot area is
LayerChart's.

The line zooms by slider and wheel, the bars compare on hover and drop a series
from the legend, and the scatter selects the marks inside a dragged rectangle
and reports how many. The tooltip, the zoom transform, the brush and the motion
are props; the legend buttons and the rows inside the brush are the package's
code, a few lines each.

<ChartCandidateLayerChart/>
