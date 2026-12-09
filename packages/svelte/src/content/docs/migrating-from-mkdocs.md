---
title: Migrating from MkDocs
description: What each MkDocs Material feature becomes on an mdsvex site built with this package.
---

<script>
  import Aside from '#site/markdown/Aside.svelte';
  import Icon from '#lib/parts/Icon.svelte';
  import DataTable from '#lib/parts/DataTable.svelte';
</script>

Every MkDocs Material feature in use across the HELIA product docs has a
counterpart here. This page is the mapping, one section per feature, so a
conversion is mechanical rather than a judgment call each time.

Start from `templates/product-docs` in this package: it is a SvelteKit site
with the mdsvex plugin, the shell, the Tailwind entry and the product accent
already wired. Copy it in as the product repository's `docs/`, then
move content into it.

<Aside type="note" title="Not covered here">
  The `mkdocstrings`-generated API pages are a separate problem with no
  mdsvex equivalent. They are their own piece of work, covered by
  [Python API reference](/helia-ui/svelte/python-api-reference/).
</Aside>

## Converter

Most of this page is mechanical, so it is a command. It reads a MkDocs
`docs_dir` and writes a directory of pages:

```sh
pnpm exec helia-ui-mkdocs-convert --docs docs --out src/content/docs \
  --base /PRODUCT-REPO-NAME --public public \
  --sidebar src/generated/docs-sidebar.json
```

<Aside type="note" title="Not in this package yet">
  The converter is the Astro package's `helia-ui-mkdocs-convert`, in
  `packages/astro` of this repository, and it writes Starlight MDX. This
  package has no converter of its own yet, so the mdsvex pages this page
  describes are not written by a command. One would take the same options.
</Aside>

<DataTable
  caption="Options"
  columns={['Option', 'What it does']}
  rows={[
    ['`--docs <dir>`', 'MkDocs `docs_dir` to read. Required.'],
    ['`--out <dir>`', 'Content directory to write. Required.'],
    [
      '`--base <path>`',
      "The site's base path, so a root-relative link keeps working under it.",
    ],
    ['`--config <file>`', '`mkdocs.yml`. Defaults to the one beside `--docs`.'],
    [
      '`--icons <file>`',
      'JSON map of extra `:material-*:` names, merged over the built-in table.',
    ],
    [
      '`--public <dir>`',
      'Where linked images and `docs/assets/**` are copied.',
    ],
    [
      '`--sidebar <file>`',
      'Writes the MkDocs nav as a shell sidebar fragment.',
    ],
    [
      '`--skip <path>`',
      'A page to leave alone; repeatable. Defaults to `index.md`.',
    ],
    [
      '`--keep <name>`',
      'An entry in `--out` not to delete; repeatable. Defaults to `index.md` and `api`.',
    ],
    ['`--dry-run`', 'Convert and report, write nothing.'],
    [
      '`--report`',
      'Print per-rewrite counts, unmapped icons and the hand-pass list.',
    ],
  ]}
/>

It rewrites what the rest of this page maps: admonitions and collapsible
admonitions to callout directives, content tabs to `Tabs` and `TabItem`,
`:material-*:` shortcodes to `Icon`, Termynal blocks to `AsciiTerminal`,
relative links to route form, and the escaping of `{` and `<` that Markdown did
not need and a Svelte component does. Front matter comes from the page's H1 and lead
paragraph. Attribute lists and `markdown="1"` attributes are dropped, void tags
are closed, and fenced code is left alone.

The MkDocs tree stays the source of truth until the deploy switch, so the
command is idempotent: it rewrites `--out` from scratch on every run, keeping
only what `--keep` names. Anything that has had a hand pass lives in files the
converter owns, so re-run it against a clean tree and re-apply the hand pass
from the diff.

What it will not do by hand-waving, it prints:

- *Raw HTML blocks and Chart.js canvases*, kept verbatim and listed per page.
  See [Raw HTML](#raw-html) and [Charts](#charts).
- *`{{ read_csv(...) }}` macros*, left as a marker for a `DataTable` part.
- *Unmapped icon names*, emitted as a visible `[unmapped icon: name]` marker
  rather than guessed at, and counted in the report.
- *Pages with no H1*, whose title is derived from the filename.
- *Nav entries with no page behind them*, which would be a 404 after the
  switch.

A `--8<--` snippet has no equivalent, so the run fails on one rather than
dropping the content it pulled in.

## Admonitions

`!!! note "Title"` becomes a callout directive, `:::note[Title]`, which the
mdsvex plugin renders with the package's `Callout`. Material has twelve
admonition types and the directives have six, so several Material types land
on the same tone. Where the distinction matters, `Callout` itself has nine and
takes a free-text title.

This table is the whole Material set, so a converter has one mapping to read
and never has to decide.

<DataTable
  caption="Material admonition types and what they become"
  columns={['Material', 'Directive', 'Package Callout tone']}
  rows={[
    ['note', 'note', 'note'],
    ['abstract, summary, tldr', 'note', 'note'],
    ['info', 'note', 'note'],
    ['tip, hint', 'tip', 'tip'],
    ['important', 'important', 'important'],
    ['success, check, done', 'tip', 'success'],
    ['question, help, faq', 'note', 'note'],
    ['warning, caution, attention', 'warning', 'warning'],
    ['failure, fail, missing', 'warning', 'warning'],
    ['danger, error', 'danger', 'critical'],
    ['bug', 'danger', 'critical'],
    ['example', 'note', 'note'],
    ['quote, cite', 'none — use a blockquote', 'none'],
  ]}
/>

The directive is the default because it needs no import and reads as
Markdown. Reach for `Callout` when the page needs `success`, `compatibility`,
`experimental` or `deprecated`, which have no directive, or when the title
should carry more than plain text.

### Why `success` maps to `tip`

The callout directives are a fixed set: `note`, `tip`, `important`, `warning`,
`caution` and `danger`. A name the plugin does not own is left as written, so
`:::success` would not render as a callout at all.

So `success`, `check` and `done` convert to `:::tip`, which is the closest
directive and already reads as a positive tone. Where a page genuinely needs to
distinguish a completed step from a suggestion, use the package's `Callout`
instead:

```svelte
<script>
  import Callout from '@ambiqai/helia-ui-svelte/parts/Callout';
</script>

<Callout title="Calibration complete" tone="success">
  The sensor is ready to record.
</Callout>
```

```md
<!-- MkDocs -->

!!! warning "Check the input rate"
The converter assumes 16 kHz.
```

```md
<!-- mdsvex -->

:::warning[Check the input rate]
The converter assumes 16 kHz.
:::
```

The directive form needs no import. The component form (`<Callout
tone="warning" title="...">`) is equivalent and is what pages already importing
components tend to use.

## Content tabs

`=== "Label"` becomes `Tabs` and `TabItem`. Material's linked tabs — the ones
that switch together across a page — are `syncKey` on `Tabs`. Both live in this
site's `src/site/markdown/` folder rather than in the package for now, so a
product site copies them across with the template.

```md
<!-- MkDocs -->

=== "pip"
`sh
    pip install product-name
    `

=== "uv"
`sh
    uv add product-name
    `
```

````svelte
<!-- mdsvex -->

<Tabs syncKey="installer">
  <TabItem label="pip">```sh pip install product-name ```</TabItem>
  <TabItem label="uv">```sh uv add product-name ```</TabItem>
</Tabs>
````

Blank lines matter: leave one after the opening `<TabItem>` and one before the
closing tag, or the fenced block is parsed as Svelte markup rather than
Markdown.

The package's `CodeTabs` is a different thing and not the migration target. It
is driven by a data array rather than by markup, and it has a `select` variant
for long tab lists. Use it when the tab set comes from data; use `Tabs` when it
is written in the page.

## Icons

Material's `:material-gauge:` shortcodes have no direct equivalent in mdsvex.
This package therefore ships `Icon`, a build-time wrapper over Font Awesome's
free solid set — the same dependency `Callout` and `AccordionGroup` already
use, so it adds nothing to install and nothing to the client.

```svelte
<script>
  import Icon from '@ambiqai/helia-ui-svelte/parts/Icon';
</script>

<Icon name="gauge-high" /> Latency
<Icon name="triangle-exclamation" label="Warning" />
```

<p>
  <Icon name="gauge-high" /> gauge-high &nbsp;
  <Icon name="microchip" /> microchip &nbsp;
  <Icon name="chart-line" /> chart-line &nbsp;
  <Icon name="triangle-exclamation" /> triangle-exclamation
</p>

Names are Font Awesome's, in kebab case, and an unknown name fails the build
rather than rendering nothing. The Material and Font Awesome vocabularies
overlap heavily but not exactly, so the icons in use need a pass by hand;
`:material-memory:` is `memory`, `:material-speedometer:` is `gauge-high`,
`:material-alert:` is `triangle-exclamation`.

Omit `label` for an icon that sits beside text saying the same thing, which is
most of them. Supply it when the icon is alone in a table cell or a heading.

<Aside type="tip">
  An icon inside a heading or a table cell is usually decoration. If deleting it
  would lose information, it needs a `label`; if not, it does not.
</Aside>

## Math

Material rendered math with KaTeX. mdsvex parses inline math, written
`` $`x`$ `` rather than `$x$`, and marks it as math on the code span it
produces; the converter rewrites the delimiters.

The mdsvex plugin does not render math yet, so until it does an expression
shows as code. Rendering it is a parse plugin that hands each math span to
KaTeX, passed to `heliaMarkdown({ parse_plugins: [...] })`, with
`katex/dist/katex.min.css` imported in the root layout. The docs-site template
will carry that plugin when it is ported.

## Footnotes and task lists

Both are part of mdsvex's Markdown dialect, with no configuration. `[^1]` references, `[^1]:`
definitions, and `- [ ]` / `- [x]` items all render as written.

## Snippets

`--8<-- "file.md"` becomes an import. There is no snippet plugin; a page is a
Svelte component, so it already does this, and the result is typed and
traceable rather than a string substitution.

For shared prose, put the fragment in `src/lib/` as a `.svelte` or `.md` file
and import it. For shared code, import the real source file as raw text so the
sample cannot drift from what it documents:

```svelte
<script>
  import CodeBlock from '@ambiqai/helia-ui-svelte/parts/CodeBlock';
  import example from '../../../examples/measure.py?raw';
</script>

<CodeBlock filename="measure.py" language="python" code={example} />
```

`?raw` is Vite's, so it works anywhere in the site. It is the better form for
code: the file stays runnable and testable.

## Data tables

Almost every table is plain Markdown and stays plain Markdown. Two cases are
not.

A table that needs a caption, a scroll frame on narrow screens, or paging is
the `DataTable` part. It is static markup with an optional pager and costs no
JavaScript until `pageSize` is set:

```svelte
<script>
  import DataTable from '@ambiqai/helia-ui-svelte/parts/DataTable';
</script>

<DataTable
  caption="Fields in result.json"
  columns={['Field', 'Unit', 'Meaning']}
  rows={[['mean', 'ms', 'Arithmetic mean across runs']]}
  pageSize={10}
/>
```

A table that needs sorting, filtering or column controls — what
`simple-datatables` does — is the shadcn-svelte data table, in a component of
the site's own:

```svelte
<!-- src/lib/ResultsTable.svelte -->
<script lang="ts">
  import { DataTable, type ColumnDef } from '@ambiqai/helia-ui-svelte/ui/data-table';
</script>
```

```svelte
<script>
  import ResultsTable from '$lib/ResultsTable.svelte';
</script>

<ResultsTable />
```

Prefer the part. A sortable table is worth the component when a reader is
expected to search it, and not otherwise.

## Charts

Plotly and Chart.js become LayerChart components. The package ships the shadcn chart
wrapper over LayerChart as `@ambiqai/helia-ui-svelte/ui/chart`, and the existing data
moves over unchanged: what changes is the renderer, not the numbers.

There is no chart component to import beyond that wrapper, because a chart is
too specific to a page to be a part. The conversion is a recipe instead.

### What the MkDocs side looks like

Material sites drive charts from data attributes on an empty element, read at
load by a `chart-init.js` that hands them to Plotly or Chart.js:

```html
<!-- MkDocs -->
<div
  class="chart"
  data-chart-type="line"
  data-chart-x="0,1,2,3,4,5"
  data-chart-series='[{"name":"heliaRT","y":"5.4,5.2,5.6,5.1,5.3,5.2"},
                      {"name":"heliaAOT","y":"4.9,4.8,4.7,4.9,4.6,4.8"}]'
  data-chart-colors="#1769e0,#00a7b5"
></div>
```

Everything there is a string the build cannot check: a typo in a series name or
a missing value only shows up as an empty chart in a browser.

### The conversion, attribute by attribute

<DataTable
  caption="Where each chart-init.js attribute goes"
  columns={['MkDocs attribute', 'Becomes']}
  rows={[
    ['data-chart-type', 'The LayerChart element: LineChart, BarChart, AreaChart'],
    ['data-chart-x', 'The shared key on each row, named by the chart’s x prop'],
    ['data-chart-series', 'One key per series on each row of the data array'],
    ['series name', 'The label on that series’ ChartConfig entry'],
    ['data-chart-colors', 'A --chart-N token on that entry’s color'],
    ['chart-init.js', 'Nothing. The component is the initializer.'],
  ]}
/>

Three things are worth keeping straight. The parallel arrays become one array
of rows, because LayerChart takes a row per x value rather than a series per
line. The per-trace hex colors become `--chart-1` through `--chart-5` from the
token set, so a chart follows the theme instead of carrying a palette of its
own. And `chart-init.js` itself is deleted rather than ported.

### The component

```svelte
<!-- src/lib/LatencyOverWindows.svelte -->
<script lang="ts">
  import { LineChart } from 'layerchart';
  import * as Chart from '@ambiqai/helia-ui-svelte/ui/chart';

  const windows = [
    { window: 0, rt: 5.4, aot: 4.9 },
    { window: 1, rt: 5.2, aot: 4.8 },
    // one row per x value, one key per series
  ];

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
  >
    {#snippet tooltip()}
      <Chart.Tooltip />
    {/snippet}
  </LineChart>
</Chart.Container>
```

`Chart.Container` turns each `config` key into a `--color-<key>` custom property,
which is why the series reads `color: 'var(--color-rt)'` rather than repeating
the token.

Import it into the page like any other component:

```svelte
<script>
  import LatencyOverWindows from '$lib/LatencyOverWindows.svelte';
</script>

<LatencyOverWindows />
```

This exact example is rendered on
[Data display](/helia-ui/svelte/components/data-display/#a-converted-mkdocs-chart).

<Aside type="caution" title="Numbers are claims">
  A chart states something about a part. Move the data across unchanged and keep
  whatever source of record the MkDocs page cited; do not round, re-scale or
  re-label a series during the conversion.
</Aside>

## Terminals

Termynal becomes `AsciiTerminal`. A static transcript is the default and ships
no JavaScript; `animated` types the command lines and reveals output by line,
and honors `prefers-reduced-motion` by showing everything at once. See
[Code](../code/) for the forms.

## Raw HTML

This is the part that does not map mechanically. mdsvex is stricter than
Markdown: a page is a Svelte component, so `{` opens an expression, a void tag
must be written as HTML has it, and every other tag must close. Most of the raw HTML in these pages exists because Material had no
component for something — a two-column layout, a card, a badge — and those have
parts here. Read them page by page and replace rather than convert.

## Navigation

`mkdocs.yml`'s `nav` becomes the `sidebar` of the shell config. A section of
pages is a group, `{ label: 'How-to', items: [...] }`, and each page in it is a
link, `{ label: 'First steps', href: '/product/how-to/first-steps/' }`; the
shell draws them in the order written. Routes that change need a redirect,
since the product sites are already linked to from the hub.

`--sidebar` writes that array for you, as a JSON fragment the shell config
spreads into `sidebar`. The template's route test reads the same fragment and
asserts every entry serves 200, so a nav entry that gained no page fails as a
test rather than as a reader's 404.
