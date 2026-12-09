---
title: Docs sites
description: The templates/product-docs starter for a HELIA product documentation site.
---

`packages/svelte/templates/product-docs/` is a minimal SvelteKit site already wired to the
package. Copy it into a product repository as `docs/`, change the placeholders,
and delete its README.

It wires up the `heliaMarkdown()` mdsvex plugin and the docs shell — the package
stylesheets in the right order, plus the shared footer, theme menu and mobile
menu — Tailwind v4 through a site-owned entry that holds the scan list, math
through mdsvex's `math` option with KaTeX, mermaid diagrams drawn at build, and
`heliaDiscoverability()` for the search index, sitemap and `llms.txt`. Every
page is prerendered by `adapter-static`, and a part ships no JavaScript of its
own; only a page that uses an interactive component hydrates one.

The placeholders: the package name, `site` and `base` in `src/site/site.ts`,
the title and links in `src/site/shell-config.ts`, `--helia-product-accent` in
`src/styles/site.css`, and all of `src/content/docs/**`. The sample pages are
shape, not copy.

The template installs the package with pnpm from a release tag,
`github:AmbiqAI/helia-ui#v0.2.0&path:/packages/svelte`, which is already the
entry in its `package.json`, and depends on nothing it does not use: no React,
Astro, Starlight or ui-layer peers.

`base` is the repository name with a leading slash, and every link in the
content is written relative so it follows `base` without repeating it. A
root-relative link (`/install/`) will 404 in production; a relative one
(`install/`) will not.

This template is repo-only: it is not listed in the package's `files`, so a
site that installs the package does not get it. Copy it out of
`AmbiqAI/helia-ui`. Its own README carries the full instructions.

## Astro with Svelte islands

`packages/svelte/templates/product-docs-astro/` is the same kind of site on
Astro and Starlight: the Astro parts and the Starlight plugin from
`@ambiqai/helia-ui` for static content, and this package's components as
islands through `@astrojs/svelte` with the options from
`@ambiqai/helia-ui-svelte/astro`. It installs both packages from the same
release tag, so the site gets one core. Its pages are Starlight MDX, so it
generates an API reference with the Astro package's bins rather than this
package's. Its README carries the full instructions.

Building something that streams from hardware rather than something that
documents it? Use [the web app template](/helia-ui/svelte/templates/web-apps/) instead.
