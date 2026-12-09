# HELIA product docs template

A minimal SvelteKit docs site wired to `@ambiqai/helia-ui-svelte`. Copy it into
a product repository as `docs/`, change the placeholders, and delete this
README.

This directory is **repo-only**: it is not in the package's `files`, so it is
not in the published package. Copy it from `AmbiqAI/helia-ui` at
`packages/svelte/templates/product-docs/`.

## Copy it out

```sh
git clone --depth 1 https://github.com/AmbiqAI/helia-ui.git /tmp/helia-ui
cp -R /tmp/helia-ui/packages/svelte/templates/product-docs ./docs
cd docs
rm README.md
```

## Point it at the package

`@ambiqai/helia-ui-svelte` is not published to a registry, so this template
installs it with pnpm from a release tag of the helia-ui monorepo, naming the
package's directory:

```sh
pnpm add "github:AmbiqAI/helia-ui#v0.2.0&path:/packages/svelte"
```

which is the entry already in `package.json`. A release tag carries the built
`dist/` that main does not, and the package depends on `@ambiqai/helia-ui-core`
at the same tag, so the site gets one core.

While developing against an unreleased change, pack the package from a local
checkout and point the same entry at the tarball, then switch back to the tag
before committing:

```sh
pnpm --dir ../helia-ui --filter @ambiqai/helia-ui-svelte run build
pnpm --dir ../helia-ui/packages/svelte pack   # writes ambiqai-helia-ui-svelte-<version>.tgz
pnpm add ../helia-ui/packages/svelte/ambiqai-helia-ui-svelte-0.2.0.tgz
```

A tarball rather than a `link:` to the checkout: a directory installs as a
symlink, and Svelte and Vite then resolve a second copy of `svelte` from the
checkout's own `node_modules`.

Every other dependency is one this site actually uses:

| Package                                                                                       | Why                                                 |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `@sveltejs/kit`, `@sveltejs/adapter-static`, `@sveltejs/vite-plugin-svelte`, `svelte`, `vite` | The site: every page prerendered to `build/`        |
| `mdsvex`                                                                                      | Compiles the Markdown pages, with `heliaMarkdown()` |
| `tailwindcss`, `@tailwindcss/vite`                                                            | `src/app.css`, the Tailwind entry                   |
| `katex`                                                                                       | Renders math at build, and its stylesheet           |
| `pagefind`                                                                                    | The search index the header's search box reads      |
| `playwright`                                                                                  | Lays out mermaid diagrams at build                  |

The shadcn-svelte components (`ui/*`) are not wired in: a docs page does not
need them. A page that does adds `bits-ui`, `tailwind-variants`, `cn` and
`@lucide/svelte`, plus a `@source` line for the component in `src/app.css`.

## Change the placeholders

| Where                      | What                                                         |
| -------------------------- | ------------------------------------------------------------ |
| `package.json`             | `name`                                                       |
| `src/site/site.ts`         | `site` and `base`                                            |
| `src/site/shell-config.ts` | `title`, `description`, the sidebar, footer and social links |
| `vite.config.ts`           | `siteTitle` and `siteDescription`                            |
| `src/styles/site.css`      | `--helia-product-accent`, the one value this site owns       |
| `src/content/docs/**`      | All of it. The sample pages are shape, not copy.             |

`base` is the repository name with a leading slash, and every link in the
content is written relative so it follows `base` without repeating it. A
root-relative link (`/install/`) will 404 in production; a relative one
(`install/`) will not.

A page is a Markdown file under `src/content/docs/`, and its path is its URL.
Adding one means adding the file and an entry in the sidebar in
`src/site/shell-config.ts`.

## What is wired up

- `heliaMarkdown()`, the package's mdsvex plugin: heading anchors, the table of
  contents, `:::note` / `:::tip` / `:::caution` / `:::danger` callouts,
  Expressive Code frames, footnotes and task lists.
- The docs shell (`Shell` in the root layout, `shellHandle` in
  `hooks.server.ts`): header, sidebar, table of contents, footer, theme menu
  and mobile menu.
- Tailwind v4 through `src/app.css`, which owns the scan list. An explicit
  `@source` into `node_modules` is not subject to the ignore rules automatic
  detection applies, so the package's parts and shell are scanned from there.
- Math: inline $`x`$ and ` ```math ` fences, rendered by KaTeX at build.
- Mermaid: a ` ```mermaid ` fence becomes an inline SVG at build, laid out in a
  headless Chromium. Locally that is Playwright's
  (`pnpm exec playwright install chromium-headless-shell`) or whatever `CHROMIUM_PATH`
  points at; a missing browser fails the build rather than deploying an empty
  figure. Drop the fence and the `mermaid.css` import together if the site has
  no diagrams.
- `heliaDiscoverability()`: Markdown renditions of every page, `llms.txt`, the
  sitemap and the Pagefind search index, written over the build.

## Scripts

| Command          | What it does                                             |
| ---------------- | -------------------------------------------------------- |
| `pnpm run dev`   | Dev server at `http://localhost:5173/PRODUCT-REPO-NAME/` |
| `pnpm run build` | The static site, into `build/`                           |
| `pnpm run check` | `svelte-check`                                           |
| `pnpm test`      | Playwright route test against `build/`                   |

## Route tests

`pnpm test` reads the sidebar from `src/site/shell-config.ts` and asserts every
page it names returns 200 with a heading, and that an unknown path gets the
not-found page. Build first — the test server serves `build/` and will not
build for you:

```sh
pnpm run build
pnpm test
```

`scripts/serve-build.mjs` is that server: dependency-free, and used instead of
`vite preview`, which treats its port as a hint.

## Claims

Product status, support, maturity and performance statements are not authored
here. They come from the approved export of the handbook's `portfolio.yaml`.
Draft, then get sign-off.
