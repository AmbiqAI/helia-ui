# helia-ui-svelte

`@ambiqai/helia-ui-svelte`: the HELIA design tokens and CSS layers, the Svelte
parts, the shadcn-svelte components, the mdsvex docs theme, and the gallery
site that shows them. It is the Svelte port of
[`@ambiqai/helia-ui`](../astro).

It is one SvelteKit project in the library layout:

| Path                       | What it is                                                 | helia-ui counterpart             |
| -------------------------- | ---------------------------------------------------------- | -------------------------------- |
| `src/lib/styles/`          | Tokens and CSS layers, re-exported from core               | `*.css`                          |
| `src/lib/*.ts`             | Framework-free models, re-exported from core               | `callout-tones.ts`, `chart-*.ts` |
| `src/lib/parts/`           | Svelte parts: presentation that ships no JavaScript        | `astro/`                         |
| `src/lib/ui/`              | Svelte components: shadcn-svelte over Bits UI              | `react/`                         |
| `src/lib/shell/`           | The docs shell: header, sidebar, table of contents, footer | `starlight/`                     |
| `src/lib/markdown/`        | `heliaMarkdown()`, the mdsvex plugin                       | the Starlight plugin             |
| `src/lib/discoverability/` | Markdown renditions, `llms.txt`, sitemap, search index     | `discoverability/`               |
| `src/content/docs/`        | The gallery's pages, as mdsvex documents                   | `docs/src/content/docs/`         |
| `src/routes/`              | One catch-all route that renders a page by its slug        | Starlight's routing              |
| `src/site/`                | Gallery-only helpers: shell config, showcases, site styles | `docs/` helpers                  |
| `scripts/reference/`       | The mdsvex reference bins, over core's extractors          | `scripts/` reference bins        |
| `templates/`               | Starters a product site or demo app is copied from         | `templates/`                     |

`src/lib` is the package (`pnpm run package` writes it to `dist/`); `src/routes`,
`src/content` and `src/site` never ship.

## Package exports

| Export                   | What it is                                                         |
| ------------------------ | ------------------------------------------------------------------ |
| `.`                      | Every Svelte part, by name                                         |
| `./parts/*`              | The Svelte parts, one file per part                                |
| `./ui/*`                 | The shadcn-svelte components, one directory per component          |
| `./shell`                | `Shell`, `shellHandle` and the `ShellConfig` types                 |
| `./markdown`             | `heliaMarkdown()`, the mdsvex options for a docs site              |
| `./markdown/vite`        | `heliaCodeAssets()`, the code blocks' stylesheet and script        |
| `./discoverability/vite` | `heliaDiscoverability()`, renditions, `llms.txt`, sitemap, search  |
| `./astro`                | `heliaSvelteOptions()` and `zeroWeightScope()`, the compiler setup |
| `./styles/*.css`         | The token, recipe, shell and Tailwind sheets                       |

The home page of the gallery (`src/content/docs/index.md`) walks through wiring
these into a SvelteKit docs site.

The components also run as islands on an Astro site: `@astrojs/svelte` with
the options from `./astro`, and a `client:` directive on each component that
needs the browser. `templates/product-docs-astro` is such a site, with the
Astro parts for its static content.

## Routing

The base path is `/helia-ui/svelte`, with trailing slashes, because the gallery
deploys beside the Astro one. Every page is prerendered
by `@sveltejs/adapter-static` into `build/`. Set `BASE_PATH=''` to serve from
the root.

A page is a Markdown file under `src/content/docs/`, compiled by mdsvex with
`heliaMarkdown()`; its path is its URL. Adding a page means adding the file and
an entry in the sidebar in `src/site/shell-config.ts`.

## Styling

`src/app.css` is the Tailwind v4 entry: the package's
`starlight-tailwind.css` (tokens, semantic, recipes and the shell's variable
bridge), `shell.css`, then the site's own sheets, followed by an explicit
`@source` scan list. The theme is `data-theme="dark" | "light"` on `<html>`,
dark by default. The `starlight` in some file, layer and variable names
(`starlight.css`, `@layer starlight`, `--sl-*`) is kept from helia-ui because
both packages read the same sheets from core.

Imports: `#lib/...` for the package, `#site/...` for gallery helpers, written
with the file extension (`#site/shell-config.ts`) (subpath imports, SvelteKit
3's replacement for `$lib`).

## Running things

Node 24 and the pnpm the monorepo root records. Install once at the root; the
commands below run in this directory.

```sh
pnpm install       # at the repository root
pnpm run dev       # http://localhost:5173/helia-ui/svelte/
pnpm run build     # static site to build/, package to dist/
pnpm run preview   # serve build/
pnpm run check     # svelte-check
pnpm --filter @ambiqai/helia-ui-parity run test:e2e:svelte  # gallery specs, port 4328
```

`node scripts/parts-props.mjs`, after `pnpm run package`, regenerates the Svelte
part contracts page from the parts' own types. `dev` and `build` first run
`scripts/reference/samples.mjs`, which writes the gallery's sample API
references from core's fixtures; they are not committed.

## API references

`helia-ui-svelte-pyref` (griffe), `helia-ui-svelte-doxyref` (Doxygen XML) and
`helia-ui-svelte-tsref` (TypeDoc JSON) write mdsvex pages that compose the
Svelte `Ref*` parts. They take the Astro package's flags and write the same
routes, anchors and artifacts; only the page syntax differs. The extractors and
the renderer are core's. The gallery's API reference pages document them.

## Shared sources

The token sheets, the callout, rendition, reference and chart models, the
header and section logic, the framework-free part of discoverability and the
reference extractors live in
`@ambiqai/helia-ui-core` (`packages/core`). The files under `src/lib/styles/`
and `src/lib/*.ts` that share a name with a core file re-export it, so the
package's import paths are unchanged and a fix to core reaches both packages in
the same commit. `dist/` is not on main: a release tag carries it.
