---
title: Discoverability
description: What the shell and the discoverability plugin emit so a HELIA site is legible to a search engine and to an agent reading the web.
---

<script>
  import Callout from '#lib/parts/Callout.svelte';
</script>

Every HELIA site is a public front door, and two kinds of reader arrive at it:
a search crawler that wants a title, a description, and a share card, and an
agent that wants the page as plain text with links it can follow. The package
serves both, once, so no site authors its own metadata and no two sites answer
the same question differently.

Nothing here is opt-in. Adopting the shell and adding `heliaDiscoverability()`
to `vite.config.ts`, after `sveltekit()`, adopts the contract below.

```ts
import { heliaDiscoverability } from '@ambiqai/helia-ui-svelte/discoverability/vite';

plugins: [
  sveltekit(),
  heliaDiscoverability({
    site: 'https://ambiqai.github.io',
    base: '/heliaCORE',
    siteTitle: 'heliaCORE',
    sidebar: async () => sidebarItems,
  }),
],
```

## What every page's head carries

With `site` set in the shell config, the shell's `Head` writes the page
`<title>`, `<link rel="canonical">`, `og:title`, `og:type`, `og:url`,
`og:locale`, `og:description`, `og:site_name`, `twitter:card`,
`<meta name="description">`, and `<link rel="sitemap">`, each once.

## The discoverability tags

| Tag | Value |
| --- | --- |
| `og:image`, `og:image:*` | The generated card for this route, absolute |
| `twitter:title`, `twitter:description` | The page title and description |
| `twitter:image` | The same card |
| `<link rel="alternate" type="text/markdown">` | The markdown rendition of this route |
| `<script type="application/ld+json">` | `WebSite` and `Organization` on the home page, `TechArticle` elsewhere, plus a `BreadcrumbList` built from the sidebar path |
| `<meta name="robots" content="noindex, nofollow">` | Only on a page with `draft: true` |

The head tags come from the shell's `Head`. A site that composes its own frame
from the shell's parts and leaves `Head` out takes them on itself. The
not-found page carries `noindex` and none of the rest: it has no card, no
rendition and no structured data.

<Callout tone="note" title="Drafts">
  A production build should carry no trace of a `draft: true` page. The
  product-docs template reads its pages from `heliaDocs()`
  (`@ambiqai/helia-ui-svelte/markdown/vite`), whose glob leaves drafts out of
  a build so no chunk holds one, and asks `isPublished` from
  `@ambiqai/helia-ui-svelte/shell` which pages to prerender. The dev server
  still serves drafts, with the `noindex` directive, and the shell leaves a
  draft's body out of the search index.
</Callout>

## Every page needs a description

A page with no `description` has no search result worth reading and no line in
`llms.txt`. The build fails and lists every page that is missing one, rather
than shipping the site description in its place on a dozen routes.

An index page whose title is the whole of it opts out in frontmatter:

```yaml
---
title: Reference
descriptionOptional: true
---
```

Use it sparingly. It is for a page that exists to hold a section together, not
for a page nobody has written a description for yet.

## The Open Graph card

Each route gets `og.svg` beside its `index.html`: a 1200 by 630 card carrying
the page title, the site title, and the Ambiq mark, drawn on the token surface
in Roboto.

It is an SVG rather than a PNG. Rasterizing text needs a font rasterizer, and
none of the ways to get one -- satori with resvg, or a headless browser -- is a
dependency the package takes on for a social preview. An SVG card is served and
indexed like any other image, but some social scrapers will not rasterize one.
A site that needs a PNG writes its own `og:image` tags in its layout's
`<svelte:head>`.

## Agent-facing URLs

Four artifacts land at the site root, under the base path.

| URL | What it is |
| --- | --- |
| `<route>/index.md` | The page's own markdown, frontmatter stripped, links resolved to absolute site URLs, component tags reduced to their text or to what the part stated, code fences untouched |
| `llms.txt` | The site title, its one-line description, and every route with its title and description, grouped by sidebar section and linking to the renditions |
| `llms-full.txt` | Every rendition concatenated in sidebar order |
| `content-index.json` | Route, title, description, section, headings, source path, and the git commit date per route |

The renditions are a pure function of the source tree, the sidebar and the
pages the build just wrote, so two builds of one commit produce identical bytes
and a deploy diff shows only what actually changed.

`robots.txt` is written with a `Sitemap:` line if the site does not already
ship one; a site with its own keeps it. The sitemap itself is written too, as
`sitemap-index.xml` and `sitemap-0.xml`, and the Pagefind search index lands
in `pagefind/`.

### What a part states for itself

A rendition is reduced from the authored source, which cannot see a value a
component was handed: a transcript whose lines are imported from a module, a
card whose title and line come from a record, a button whose label is an
expression. Those parts -- `AsciiTerminal`, `LinkCard`, a `Card` whose
`CardHeader` carries the link, and a linked `Button` -- write their own
markdown into a hidden block in the built page, and the pass splices it in
where the component sits. A Svelte snippet cannot be read back as text while
the page renders, so a part whose label came as children writes the block
empty and the plugin fills it from the prerendered page before it reads any. A site needs no code of its own for this, and the
block renders nothing, is not indexed by search, and is not in the page's
JSON-LD.

A kind is spliced only where the page rendered as many of them as the source
has occurrences. A grid built by mapping over a model is one tag in the source
and a card per record on the page, so the sequence that anchors one to the
other is not there and the source form stands. The build says so, naming the
route and the kind, and a site that composes its own rendition for a generated
table or catalog should keep doing so.

A tag the page imported from somewhere other than this package is left alone:
a page writing a component of its own under one of these names is not writing
a part that states anything.

## Checking it

This site's route suite reads the contract back off the built site: every
page carries a title, a description, a canonical link and the share card, and
every route has a Markdown rendition beside it that keeps every destination
the page links to.

```sh
pnpm run build
pnpm test
```

The not-found page is skipped: it has no source page.
