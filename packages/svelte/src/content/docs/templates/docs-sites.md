---
title: Docs sites
description: The templates/product-docs starter for a HELIA product documentation site.
---

`templates/product-docs/` is a minimal SvelteKit site already wired to the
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

The template installs the package from a tarball packed in the repository root
(`npm run package && npm pack`), and depends on nothing it does not use: no
React, Astro, Starlight or ui-layer peers.

`base` is the repository name with a leading slash, and every link in the
content is written relative so it follows `base` without repeating it. A
root-relative link (`/install/`) will 404 in production; a relative one
(`install/`) will not.

This template is repo-only: it is not listed in the package's `files`, so it is
not in the published tarball. Copy it out of the repository. Its own README
carries the full instructions.

Building something that streams from hardware rather than something that
documents it? Use [the web app template](/helia-ui/svelte/templates/web-apps/) instead.
