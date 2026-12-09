# HELIA product docs template: Astro pages, Svelte islands

A minimal Starlight site wired to `@ambiqai/helia-ui` for its pages and to
`@ambiqai/helia-ui-svelte` for its interactive components. Static content is
the Astro parts, which ship no JavaScript; a control that needs the browser is
a Svelte component from `@ambiqai/helia-ui-svelte/ui/*`, hydrated as an Astro
island by a `client:` directive. Copy it into a product repository as
`docs/`, change the placeholders, and delete this README.

Use `packages/astro/templates/product-docs` instead for a site whose islands
are React, and `packages/svelte/templates/product-docs` for a SvelteKit site
with no Astro.

This directory is **repo-only**: no package ships it. Copy it from
`AmbiqAI/helia-ui` at `packages/svelte/templates/product-docs-astro/`.

## Copy it out

```sh
git clone --depth 1 https://github.com/AmbiqAI/helia-ui.git /tmp/helia-ui
cp -R /tmp/helia-ui/packages/svelte/templates/product-docs-astro ./docs
cd docs
rm README.md
```

Move `.github/workflows/docs.yml` up to the repository root's `.github/`
directory; it expects the site at `docs/` and reads `docs/.nvmrc`.

## Point it at the packages

Neither package is published to a registry, so this template installs both
with pnpm from one release tag of the helia-ui monorepo, naming each package's
directory:

```sh
pnpm add "github:AmbiqAI/helia-ui#v0.2.0&path:/packages/astro"
pnpm add "github:AmbiqAI/helia-ui#v0.2.0&path:/packages/svelte"
```

which are the entries already in `package.json`. Both depend on
`@ambiqai/helia-ui-core` at the same tag, so the site gets one core and one
copy of the token sheets: `heliaStarlight()` loads them, and the Svelte
components style themselves through the same Tailwind theme.

Keep the two entries on the same tag. While developing against an unreleased
change, point both at a local checkout with `"link:"` paths and switch back to
the tag before committing.

`svelte`, `bits-ui`, `@lucide/svelte`, `tailwind-variants` and `cn` are the
Svelte package's peers, which the site installs itself.

Then generate the lockfile the workflow expects:

```sh
pnpm install
```

## Change the placeholders

| Where                  | What                                                                |
| ---------------------- | ------------------------------------------------------------------- |
| `package.json`         | `name`                                                              |
| `astro.config.mjs`     | `site`, `base`, `title`, `description`, the footer and social links |
| `playwright.config.ts` | `base`, to match `astro.config.mjs`                                 |
| `tests/routes.spec.ts` | `BASE`, to match `astro.config.mjs`                                 |
| `src/styles/site.css`  | `--helia-product-accent`, the one value this site owns              |
| `src/content/docs/**`  | All of it. The sample pages are shape, not copy.                    |

`base` is the repository name with a leading slash, and every link in the
content is written relative so it follows `base` without repeating it. A
root-relative link (`/install/`) will 404 in production; a relative one
(`install/`) will not.

## What is wired up

- The `heliaStarlight()` plugin: the package stylesheets in the right order,
  and the shared footer, theme menu and mobile menu.
- Tailwind v4 through `src/styles/tailwind.css`, which owns the scan list. A
  `@source` may point back into `node_modules` — an explicit path is not subject
  to the ignore rules automatic detection applies — so the package's own parts
  are scanned from there. Name each `@ambiqai/helia-ui-svelte/dist/ui/*`
  component an island imports rather than the whole directory: the components
  carry long variant strings.
- KaTeX: `remark-math` and `rehype-katex` on Astro's `markdown` config, with
  `katex/dist/katex.min.css` in `customCss`. Starlight's own `markdown` option
  does not take plugins.
- `@astrojs/svelte`, compiled with `heliaSvelteOptions()` and
  `zeroWeightScope()` from `@ambiqai/helia-ui-svelte/astro`, the options the
  package's own gallery compiles with. Take them from the package rather than
  copying them, so a new release that needs a different option brings it.
- Islands in `src/islands/`. A `client:` directive hydrates one component, so
  a compound component (`Tabs.Root`, `Dialog.Content`) is wrapped in a small
  `.svelte` file there and the page uses the wrapper. `how-to/flash-the-board`
  shows both, with `client:load` and `client:idle`. Nothing hydrates on a page
  without one.

## Bringing MkDocs content across

`helia-ui-mkdocs-convert` does the mechanical part — admonitions, content tabs,
`:material-*:` icons, Termynal blocks, relative links, front matter — and prints
what needs a human:

```sh
pnpm exec helia-ui-mkdocs-convert --docs ../docs --out src/content/docs \
  --base /PRODUCT-REPO-NAME --public public \
  --sidebar src/generated/docs-sidebar.json
```

Spread the sidebar fragment into `sidebar` in `astro.config.mjs`. The options,
the full list of rewrites and the hand-pass list are in the package's
["Migrating from MkDocs"](https://ambiqai.github.io/helia-ui/migrating-from-mkdocs/)
guide.

## Tests

`pnpm test` runs Playwright against the built site.
`tests/routes.spec.ts` reads the sidebar fragment above and asserts every nav
route returns 200, falling back to this template's own pages until there is a
fragment. `tests/islands.spec.ts` checks the islands render without
JavaScript, hydrate, and behave once they have.

Build first — the test server serves `dist/` and will not build for you:

```sh
pnpm run build
pnpm test
```

`scripts/serve-dist.mjs` is that server: dependency-free, and used instead of
`astro preview` because preview can detach from the test runner and fail the
suite before any test reports. The browser is Playwright's headless shell, so
CI needs `pnpm exec playwright install chromium-headless-shell` once.

## Claims

Product status, support, maturity and performance statements are not authored
here. They come from the approved export of the handbook's `portfolio.yaml`.
Draft, then get sign-off.
