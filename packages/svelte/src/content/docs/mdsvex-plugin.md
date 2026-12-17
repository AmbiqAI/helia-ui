---
title: mdsvex plugin
description: heliaMarkdown() turns mdsvex pages into HELIA docs pages, and the shell draws the frame around them without the site authoring any of it.
---

<script>
  import Callout from '#lib/parts/Callout.svelte';
</script>

A HELIA docs site is a SvelteKit site whose pages are mdsvex documents. It
adopts the theme in two halves. `heliaMarkdown()` is the mdsvex plugin: it
renders fences through Expressive Code, Mermaid fences to inline SVG, aside
directives as callouts, and headings with their anchors, and it collects the
headings the table of contents reads. `Shell` is the frame: the header, the
sidebar, the table of contents, the theme menu, the mobile menu, and the footer,
none of which carries site vocabulary.

```ts
// vite.config.ts
import { mdsvex } from 'mdsvex';
import { heliaMarkdown } from '@ambiqai/helia-ui-svelte/markdown';
import { heliaCodeAssets } from '@ambiqai/helia-ui-svelte/markdown/vite';

export default defineConfig({
  plugins: [
    tailwindcss(),
    heliaCodeAssets(),
    mdsvex(heliaMarkdown()),
    sveltekit({ extensions: ['.svelte', '.md'] }),
  ],
});
```

```ts
// src/lib/shell-config.ts
import type { ShellConfig } from '@ambiqai/helia-ui-svelte/shell';

export const shellConfig: ShellConfig = {
  title: 'heliaCORE',
  base: '/heliaCORE',
  site: 'https://ambiqai.github.io',
  footer: {
    links: [{ label: 'GitHub', href: 'https://github.com/AmbiqAI' }],
    tagline: 'One line under the logo.',
    logo: 'ambiq',
  },
  sidebar: [],
};
```

The root layout renders every page inside `Shell`, and `hooks.server.ts`
exports the shell's `shellHandle`, which writes the frame's attributes onto
the server-rendered `<html>` so the page has its final layout before any
script runs.

```svelte
<!-- src/routes/+layout.svelte -->
<Shell config={shellConfig} meta={page.data.meta}>
  {@render children()}
</Shell>
```

```ts
// src/hooks.server.ts
import { shellHandle } from '@ambiqai/helia-ui-svelte/shell';

export const handle = shellHandle;
```

## Plugin options

`heliaMarkdown()` takes the mdsvex options and passes them through; the plugin's
own come first and the site's are added after them.

| Option | Type | Default | Effect |
| --- | --- | --- | --- |
| `code.tone` | `'default' \| 'muted'` | `'default'` | `'muted'` puts every Markdown fence on the recessed fill. See [Code](/helia-ui/svelte/code/#muted-backgrounds). |
| `plugins` | mdsvex plugins | `[]` | Added after the callout directives and the plugin's own bundle. |
| `parse_plugins` | mdsvex parse plugins | `[]` | Added after the plugin's dash handling. |
| any other mdsvex option | | | Passed to mdsvex unchanged. |

The callout directives come from `@mdsvex/plugin-callouts`: `:::note`, `:::tip`,
`:::caution` and `:::danger` render as the package `Callout`, and a directive
label becomes the title. See [Callouts](/helia-ui/svelte/callouts/#markdown-form).

A page's frontmatter reaches the shell through the route: the page's `load`
returns the mdsvex module's `metadata` as `meta`, with the headings the plugin
collected and the page's source path beside it.

## Shell options

| Option | Type | Default | Effect |
| --- | --- | --- | --- |
| `title` | `string` | required | The site title, in `<title>` and at the top-left. |
| `description` | `string` | unset | The description a page without its own falls back on. |
| `base` | `string` | required | The site's base path, `/heliaCORE`, or `''` at the root. |
| `site` | `string` | unset | The deploy origin, for canonical URLs, the share card and the structured data. |
| `accent` | product id | unset | The product identity color, as `data-helia-accent` on the document element. See [Product accent](#product-accent). |
| `editLink` | `{ baseUrl }` | unset | Turns on the "Edit page" link; the page's source path is appended. |
| `footer.links` | `{ label, href }[]` | required | Navigation shown on the right of the footer's brand row. |
| `footer.tagline` | `string` | `Part of the Ambiq HELIA AI platform` | One line printed under the logo. |
| `footer.logo` | `'ambiq' \| false` | `'ambiq'` | `false` drops the brand lockup and renders the tagline on its own. |
| `footer.logoLightTone` | `'blue' \| 'black'` | `'blue'` | The wordmark's color in light mode; dark mode uses white. |
| `header` | `object` | unset | The product top bar: the site name as text at the top-left, the links, search, and the theme menu. |
| `header.title` | `string` | site title | The name at the top-left. It links to the site root. |
| `header.titleRegularPrefix` | `string` | unset | Initial title text to render at regular weight; the remaining title stays bold. The `helia` prefix is automatic for names such as `heliaCORE`. |
| `header.links` | `{ label, href, match? }[]` | `[]` | The sections beside the name, or the `sections` list when there is one and this is unset. A link is current when the path starts with its `href`, longest prefix first; `match` is the prefix to use instead. |
| `header.hub` | `{ label?, href }` | unset | A link back to the HELIA Dev Hub at the end of the bar, in the menu below `42rem`. `label` defaults to `HELIA HUB`; custom destination labels are supported. |
| `header.search` | `boolean` | `true` | The search trigger. |
| `header.themeToggle` | `boolean` | `true` | The package theme menu. |
| `sidebar` | entries | required | The left sidebar: links and groups, each with its `href` written in full. |
| `sections` | `{ label, href, match?, sidebar }[]` | `[]` | The site's sections, as one definition the top bar and the left sidebar both read. See [Sections](#sections). |
| `sections[].sidebar` | `entries \| false` | required | The section's pages, in the same vocabulary as `sidebar`. `false` is a section with no pane and no column on its routes. |
| `sidebarMode` | `'docs' \| 'always'` | `'docs'` | `'always'` keeps the left sidebar on every page at desktop widths, a `template: splash` landing page included. A section that declared `sidebar: false` is not one of them. |

## The product top bar

A product site puts its own name at the top-left, as text, with its sections
beside it. That is the `header` option:

```ts
export const shellConfig: ShellConfig = {
  // ...
  header: {
    title: 'heliaCORE',
    links: [
      { label: 'Getting started', href: '/heliaCORE/getting-started/' },
      { label: 'Guides', href: '/heliaCORE/guides/' },
      { label: 'API', href: '/heliaCORE/api/' },
    ],
  },
};
```

The `helia` prefix in a title such as `heliaCORE` uses regular weight while
the product suffix stays bold. Other product names can opt into the same
treatment with `header.titleRegularPrefix`. For example, set `title` to
`'physioKIT'` and `titleRegularPrefix` to `'physio'` to render `physio` at
regular weight and `KIT` bold. The prefix must match the start of the title
and leave a nonempty suffix.

An `href` is a path on the site, written the way a footer link is: with the
site's `base` on the front, since the shell does not prefix it for you. A link
is current when the page's path starts with its `href`, so a section stays lit
on the pages under it; `match` names a different prefix for a section whose
pages do not live under its link. A link to the site root is current on the
root alone, and where two links both match, the longer prefix is the one that
lights, so only ever one of them does.

`header.hub` puts a link back to the HELIA Dev Hub at the end of the bar, so a
product site reads as one of a family rather than as a site on its own:

```ts
header: {
  title: 'heliaCORE',
  hub: { href: 'https://ambiqai.github.io/helia-developer-hub/' },
},
```

The outlined link uses the navigation foreground in either theme. `label`
replaces the wording, which defaults to `HELIA HUB`. The link stays in
the bar when the section links become a dropdown below `62rem`. Below `42rem`,
the section dropdown includes a HELIA AI DEV Hub destination and the
duplicate header link is hidden. A header with no section links keeps the Hub
link visible. Documentation sidebars also carry the Hub link on narrow screens.

Search and the theme menu sit at the end of the bar, and either can be dropped
with `header.search: false` or `header.themeToggle: false`. The bar draws no
social icon row: a site that wants those links keeps them by naming them in
`links`.

Below `62rem`, the section links move into a dropdown in the shared header.
Documentation pages also have a separate button for the current section's
sidebar pages. Landing sections declaring `sidebar: false` keep the dropdown
and omit that button. The sidebar button shares the mobile menu's state so its
overlay and scroll lock stay synchronized. This site uses the shared header,
so the bar above this page demonstrates that behavior.

## Sections

A product site is read one part at a time. `sections` is the option that says
so: the top bar lists the site's sections, and a page inside one gets a left
sidebar of that section's pages under the section's name. Both come from the
one list, so the bar and the pane cannot drift apart.

```ts
sections: [
  { label: 'Home', href: '/heliaCORE/', sidebar: false },
  {
    label: 'Getting started',
    href: '/heliaCORE/getting-started/',
    sidebar: [
      { label: 'Choose your path', href: '/heliaCORE/getting-started/' },
      { label: 'CMake', href: '/heliaCORE/getting-started/cmake/' },
      { label: 'Zephyr', href: '/heliaCORE/getting-started/zephyr/' },
    ],
  },
  {
    label: 'Architecture',
    href: '/heliaCORE/architecture/',
    sidebar: architecturePages,
  },
],
```

A section is a `label`, an `href` written with the site's `base` on the front
the way a bar link is, an optional `match` for a section whose pages do not
live under its `href`, and a `sidebar` of entries: links, groups, badges, or
`false` for a section with no pages of its own. A list that should follow a
directory is built by the site, from the same content glob its routes are
built from, so the sidebar and the pages cannot disagree.

- *The bar.* `header.links` is derived from the sections when the site does
  not write its own. A site whose bar carries something that is not a section,
  a link out to GitHub for instance, writes `header.links` and keeps both.
- *The pane.* The section's entries become the whole sidebar, with the
  section's name above them as a heading rather than as an entry. The group the
  entries were declared under is not drawn: it is the heading.
- *The landing page.* Give the Home section the site's base as its `href`. A
  base prefix would otherwise match every page on the site, so a section at the
  base is current on the landing page alone. A landing page has the bar above
  it and the page itself to navigate from, so give Home `sidebar: false` and it
  is read at the full width of the frame.
- *A section with no pane.* `sidebar: false` in place of the entries is a
  section with no pages of its own: no pane on its routes and no column
  reserved for one, whatever `sidebarMode: 'always'` says, since that option is
  about a template rather than about a section. The section still lists in the
  bar and in the narrow-width menu, as a link rather than an expandable item.
- *Narrow screens.* With a configured header, the section dropdown replaces
  the bar's links below `62rem`. Documentation pages retain a menu button for
  the current section's sidebar. Sections with `sidebar: false` have no menu
  button or sidebar. Without a configured header, section switching remains
  available through the mobile sidebar.
- *Which section a page is in.* The longest matching prefix wins, so a
  section nested under another one takes its own pages. A page under no section
  keeps the sidebar the site declared in `sidebar`.

[The sections demo](/helia-ui/svelte/mdsvex-plugin/sections/) is three sections
wired up this way. It is a fixture rather than this site's own navigation: this
site's bar links out to GitHub and leaves several groups off the bar, and
sections only work as navigation when every part of the site is one.

### Generated reference pages

Generated pages sit at most one level under their group. The trap is the shape
a generator's own fragment usually arrives in, one group wrapping everything:

```ts
/* Two levels: Reference > Generated C API > Convolution > conv page. */
{
  label: 'Reference',
  href: '/heliaCORE/reference/',
  sidebar: [{ label: 'Generated C API', items: generatedGroups }],
}
```

Inside a section there is no need for the wrapper, because the section itself
is the heading the entries sit under. Declare one entry per group instead and
the groups are the top level of the pane, with module pages one level under
them:

```ts
{
  label: 'Reference',
  href: '/heliaCORE/reference/',
  sidebar: [
    { label: 'C API index', href: '/heliaCORE/reference/' },
    ...generatedGroups.map((group) => ({ ...group, collapsed: true })),
    { label: 'API generation notes', href: '/heliaCORE/reference/generation/' },
  ],
}
```

A generator that emits a sidebar fragment of its own splices in the same way:
the fragment has to be the list of groups, not a single group containing them.
If it hands you the wrapped shape, spread its `items` rather than the entry
itself.

## Keeping the sidebar on a landing page

A `template: splash` page has no sidebar by default, which is right for a hub
landing page and wrong for a product site: a reader who arrives on a product's
landing page should be able to see the rest of the product from it. Set
`sidebarMode: 'always'` and every page keeps the left sidebar at desktop widths,
the landing page included. Narrow screens are untouched: the sidebar stays
off-canvas there, as it is on a documentation page.

```ts
export const shellConfig: ShellConfig = { /* ... */ sidebarMode: 'always' };
```

A site with `sections` says the same thing per section instead: a section that
declared `sidebar: false` has no pane on its routes, and this option does not
put one back there.

The shell decides once per route whether the page has a sidebar, from the
template and this option, and that one decision reaches the frame, the layout
widths and the `<html>` attributes `shellHandle` writes. This site sets the
option, and [Landing page example](/helia-ui/svelte/mdsvex-plugin/landing-example/)
is what it looks like.

## A page that opens with a hero

The shell draws the page title above the content of every page whose
frontmatter carries no `hero`, whatever the template. A page whose content
opens with the `Hero` part therefore shows its name twice, with a band above
the card, and ships two `h1`s. `helia: { pageTitle: false }` drops the shell's
heading and leaves the hero's as the page's only one.

```svelte
---
title: heliaCORE
helia:
  pageTitle: false
---

<script>
  import Hero from '@ambiqai/helia-ui-svelte/parts/Hero';
</script>

<Hero variant="contrast" eyebrow="Kernel library">
  {@html 'Kernel <em>acceleration</em> for Ambiq AI.'}
</Hero>
```

The heading goes; a bare `_top` anchor stays in its place, because that is what
the skip link and the overview entry in the table of contents point at, and the
panel that held the title collapses so the hero is the first thing under the
header. [Hero page example](/helia-ui/svelte/mdsvex-plugin/hero-page/) is the page
this site builds from that frontmatter.

<Callout tone="note" title="The page still needs a heading">
  Suppressing the title removes the only `h1` the shell gave the page, so the
  hero has to keep its own: `Hero` renders an `h1` by default, and
  `titleAs="h2"` belongs on a section hero further down the page rather than on
  the one at the top. Leave the frontmatter field off and nothing changes.
</Callout>

## Product accent

`--helia-product-accent` is the one color a site gets to call its own: the
accent word in a `Hero`, an accent `Badge`, the outline on a primary action.
Without an accent it resolves to slate, which is a site with no identity color
rather than a site with a neutral one.

`accent` names a product the package already holds a color for. The shell puts
that id on the document element as `data-helia-accent`, and `semantic.css`
derives the accent from it, so the palette stays in the package and the site
writes no CSS.

```ts
export const shellConfig: ShellConfig = { /* ... */ accent: 'helia-core' };
```

The ids are `helia-aot`, `helia-core`, `helia-dsp`, `helia-edge`, `helia-ml`,
`helia-profiler`, `helia-rt`, `kit-compression`, `kit-heart`, `kit-physio`,
`kit-sleep`, `kit-sound`, and `kit-vision`. An id the stylesheet does not know
leaves the accent slate.

<Callout tone="note" title="What the attribute costs">
  The attribute is set from an inline script the shell's `Head` writes, before
  first paint. With scripting off the accent stays slate. A page that carries
  several products puts `data-helia-accent` on each subtree itself; the
  derivation is the same.
</Callout>

### How much of it to spend

Setting the accent is not the same as using it. The budget below is what a
product site spends on a full landing page, and it is the same budget on every
page of that site: enough that the color means "this one", little enough that
it still can.

| Moment | What carries it | How often |
| --- | --- | --- |
| The hub link | The link out to the HELIA Dev Hub in the top bar | Once, in the chrome |
| The eyebrow dot | `Hero`'s eyebrow on a contrast ground | Once, in the hero |
| The accent word | One or two words of the `Hero` headline | Once, in the hero |
| The primary action | `Button variant="primary"`, its outline only | Once, in the hero |
| The page's own layer | `Stack` with `accent` on one layer | Once, where a diagram sits |
| The leading bar | `Bars` with `accent` on one row | Once per comparison |
| The unit glyph | `BigNumber accent`, the × or the % | Once per row of figures |
| The section link | The link beside a section heading | Once per section |
| Link hover | Any link in prose, under the pointer | Not counted: it is transient |

The ink is scarcer: one inked field above the fold, which is usually
`Hero variant="contrast"`, and at most one `Card` or `LinkCard` with
`tone="ink"` per set below it. Two inked tiles in one mosaic read as a dark row
with a hole in it.

Off the budget entirely: card edges and brims, a colored fill behind body copy,
persistent colored marks, and a second accent color on the same page. A page
that really does carry two products scopes each subtree with
`data-helia-accent` rather than introducing a color the package does not know
about.

Every part named above draws from `--helia-product-accent`, so all of it
follows from the one `accent` option and the site still writes no CSS. The
longer argument, and the mockup the budget was drawn from, are in the hub's
design system document.

## Stylesheet order is the contract

A docs site's `app.css` imports the Tailwind entry first, then the shell's
chrome, then its own sheets:

```css
/* src/app.css */
@import '@ambiqai/helia-ui-svelte/styles/starlight-tailwind.css';
@import '@ambiqai/helia-ui-svelte/styles/shell.css';
@import './styles/site.css';
```

`starlight-tailwind.css` brings in `tokens.css`, `semantic.css`,
`recipes.css` and `starlight.css` in that order, after the Tailwind roots. Two
properties depend on that position. The package sheets are unlayered, so they
outrank every cascade layer the Tailwind entry declares, which is what keeps
the tokens authoritative over the shell's variable bridge. And the site's own
sheet lands last, so a page-specific override needs no extra specificity to
win.

The cascade layer order itself is declared inline in `app.html`, ahead of every
stylesheet, because the bundler splits CSS into chunks and the first chunk to
load would otherwise set the order:

```html
<style>
  @layer properties, base, starlight, theme, components, utilities;
</style>
```

## Replacing a piece of the shell

`Shell` is the whole frame, assembled from parts the package also exports one
by one: `Header`, `Sidebar`, `TableOfContents`, `Pagination`, `Footer`,
`PageTitle`, `ThemeMenu`, `Search` and `Head`. A site that needs its own footer
or header composes those parts in its layout instead of rendering `Shell`, and
keeps every other piece as it is.

## How options reach the shell

The shell takes its whole configuration as one prop. `Shell` resolves the
navigation for the current route from `config` and the page's `meta` on every
render, on the server and in the browser alike, so the two always agree and
nothing is read from a global.

## Discoverability

The package also emits the search-engine and agent metadata every HELIA site
needs, so no site authors its own: the shell writes the head tags, and the
`heliaDiscoverability()` Vite plugin writes the artifacts after the prerender.
[Discoverability](/helia-ui/svelte/mdsvex-plugin/discoverability/) states the
contract: what lands in the head, which artifacts land at the site root, and how
a page opts out of the description rule.
