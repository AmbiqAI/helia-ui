---
title: helia-ui
description: Design tokens, Svelte parts and components, and the mdsvex docs theme for HELIA sites.
---

<script>
  import Callout from '#lib/parts/Callout.svelte';
</script>

`@ambiqai/helia-ui-svelte` is the shared design system behind the HELIA
developer surfaces: the tokens, the Svelte parts, the shadcn-svelte components,
and the mdsvex docs theme. It is a SvelteKit library, so a consuming site's
bundler reads the stylesheets and components directly.

It is one package of the helia-ui monorepo. The tokens, sheets and models live
in `@ambiqai/helia-ui-core`, which this package depends on at the same tag and
re-exports under the paths below, and `@ambiqai/helia-ui` renders the same
parts in Astro and React, with [its own gallery](https://ambiqai.github.io/helia-ui/).

This site is one of its consumers. Every page here is an mdsvex document that
reaches the package through its parts, its components and the mdsvex plugin,
so what you read on a page is what an unrelated site gets.

## Install

The package is not published to a registry. A site installs it with pnpm from
a release tag of the monorepo, naming the package's directory:

```bash
pnpm add "github:AmbiqAI/helia-ui#v0.2.0&path:/packages/svelte"
```

It depends on `@ambiqai/helia-ui-core` at the same tag, so pnpm installs one
core for the site.

The consuming site supplies the toolchain. These are peer dependencies and the
site needs the same majors:

| Peer | Range |
| --- | --- |
| `svelte` | `^5.0.0` |
| `@sveltejs/kit` | `^3.4.1` |
| `tailwindcss` | `^4.3.3` |
| `bits-ui` | `^2.22.0` |
| `layerchart` | `^2.10.0` |

A docs site wires the package in four places: the mdsvex plugin in
`vite.config.ts`, the shell in its root layout, the shell's handle in
`hooks.server.ts`, and its own Tailwind entry.

```ts
// vite.config.ts
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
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

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import '../app.css';
  import 'virtual:helia-code/styles.css';
  import { Shell } from '@ambiqai/helia-ui-svelte/shell';
  import { shellConfig } from '$lib/shell-config';
  import { page } from '$app/state';

  let { children } = $props();
</script>

<Shell config={shellConfig} meta={page.data.meta}>
  {@render children()}
</Shell>
```

```css
/* src/app.css */
@import '@ambiqai/helia-ui-svelte/styles/starlight-tailwind.css';
@import '@ambiqai/helia-ui-svelte/styles/shell.css';

@source './routes/**/*.svelte';
@source './content/**/*.md';
@source '../node_modules/@ambiqai/helia-ui-svelte/dist/**/*.{svelte,js}';
```

<Callout tone="note" title="The scan list is yours">
  Tailwind resolves a `@source` glob relative to the file that declares it, so
  the package cannot express a path into your tree. Every site therefore keeps a
  Tailwind entry that imports the package's and names its own sources, including
  the package directories whose parts it renders. A `@source` that reaches back
  into `node_modules` is fine — an explicit `@source` is not subject to the
  ignore rules automatic detection applies — so `@source
  '../node_modules/@ambiqai/helia-ui-svelte/dist/**/*.{svelte,js}'` is the
  working form.
</Callout>

## The export map

| Export | What it is |
| --- | --- |
| `.` | Every Svelte part, by name |
| `./parts/*` | The Svelte parts, one file per part |
| `./ui/*` | The shadcn-svelte components, one directory per component |
| `./shell` | The docs shell: header, sidebar, table of contents, footer, theme menu |
| `./markdown` | The `heliaMarkdown()` mdsvex plugin |
| `./markdown/vite` | The Vite plugin that serves the code blocks' stylesheet and script |
| `./discoverability/vite` | The Vite plugin that writes the Markdown renditions, `llms.txt`, the sitemap and the search index |
| `./astro` | `heliaSvelteOptions()` and `zeroWeightScope()`, the compiler setup for Svelte islands on an Astro site |
| `./styles/tokens.css` | Primitives for both themes, and the mapping onto the shell's `--sl-*` variables |
| `./styles/semantic.css` | Spacing, radius, type, weight, leading, ink, surfaces, tones |
| `./styles/recipes.css` | `helia-surface`, `chip`, `eyebrow`, `button`, `card`, `badge`, `media`, and the focus and hover recipes |
| `./styles/starlight.css` | Unlayered chrome overrides: sidebar, header, search, table of contents, steps |
| `./styles/tailwind.css` | Layer order and the `@theme` mapping, with no shell dependency |
| `./styles/starlight-tailwind.css` | `./styles/tailwind.css` with the shell's variable bridge in front; what a docs site imports |
| `./styles/shadcn.css` | The shadcn variable bridge, imported by `./styles/tailwind.css` |

The chrome stylesheet is unlayered on purpose. Unlayered rules beat every
cascade layer, so the token sheets stay the source of truth no matter what is
wired up below them. See [the mdsvex plugin](/helia-ui/svelte/mdsvex-plugin/) for
the order the sheets load in.

## Three lanes

The package offers three ways to put something on a page, and the choice is not
a matter of taste.

*Svelte parts* (`./parts/*`) are the default. Surface, the card family, Badge,
Chip, Button, Media, the carousel: presentation that renders on the server and
ships no JavaScript of its own, inline in an mdsvex page. Reach for these first.

*Svelte components* (`./ui/*`) are the shadcn-svelte layer, for behavior a
browser cannot do alone: focus trapping, roving focus, filtered lists, popovers
that flip, sorting and paging, charts. Do not re-base a part on a component to
get a class name.

*Stylesheets* (`./styles/tokens.css` and the rest) carry the vocabulary both
lanes compile against, plus the Tailwind `@theme` mapping so utilities and parts
use one spacing and color scale. `@theme inline` keeps a generated utility
referencing the token directly rather than a value snapshotted at `:root`,
which is what lets utilities follow the theme toggle.

## Templates

Three starters live in the repository's `packages/svelte/templates/` rather
than in what a site installs, so a new surface begins wired up rather than
assembled by hand.

[*Docs sites*](/helia-ui/svelte/templates/docs-sites/) (`templates/product-docs`) is
a SvelteKit site with the mdsvex plugin, the shell, the Tailwind entry, KaTeX
and search already in place.

[*Astro with Svelte islands*](/helia-ui/svelte/templates/docs-sites/#astro-with-svelte-islands) (`templates/product-docs-astro`)
is a Starlight site that renders the Astro parts for its static content and
these components as islands.

[*Web apps*](/helia-ui/svelte/templates/web-apps/) (`templates/web-app`) is a
Svelte, Vite and TypeScript application for live hardware and streaming data: a
worker that produces samples, a ring buffer that publishes one frame at a time,
an SVG trace drawn with d3, and the `Source` interface a device driver implements. Docs
and marketing pages ship no JavaScript of their own; an app's bar is
responsiveness under streaming instead.

## The component contract

Every part in `./parts/*` holds to four rules. They are what makes the package
publishable rather than one site's own components.

1. *Composition over configuration.* More than about six props means a
   composition wearing a primitive's name. Regions are children or snippets,
   never a `title` / `description` / `action` prop bundle.
2. *Data enters through props, children and snippets only.* No part imports
   data, and no part knows what a product, a demo, or a status is.
3. *Actions are handed in as children.* A card never decides where it links.
4. *No domain vocabularies.* Status names, brand marks, and product accents
   are the consumer's. The package exposes `Badge tone` and `--accent`, and the
   consumer decides what "Released" looks like.

Where a part takes a spacing prop it names a step (`'4'`, `'none'`) rather than
a length, so the value resolves through the same scale as every utility.

## Composing components in a page

An mdsvex page compiles to a Svelte component, so Svelte context reaches every
component in it. A compound component such as Tabs, Dialog, Sheet, Select,
Combobox, Accordion, Command, Popover or DropdownMenu can be assembled right in
the page, and its parts find their root the way they would in any Svelte file.

<Callout tone="note" title="Showcases still live in their own files">
  The pages under *Svelte components* on this site keep each interactive
  example in one `.svelte` file under `src/site/islands/` and import it, so a
  long demo stays readable as code and the page stays readable as prose. That
  is a choice about layout, not a rule the framework imposes.
</Callout>
