# @ambiqai/helia-ui

The shared HELIA design system: tokens, primitive recipes, the Astro and React
component lanes, and the Starlight chrome overrides that Ambiq documentation
sites render through.

The package ships source. There is no build step and no compiled artifact: the
consuming site's bundler reads these files directly, so a consumer needs the
same Tailwind and Starlight majors listed under `peerDependencies`.

Documentation, with every part rendered, builds from `docs/` in this package
and publishes to https://ambiqai.github.io/helia-ui/. Build it locally with
`pnpm --filter @ambiqai/helia-ui-docs run dev`.

The package lives in the `packages/astro` directory of the helia-ui monorepo,
beside [`@ambiqai/helia-ui-core`](../core/README.md), which holds the token
sheets, models, shell logic and reference extractors it shares with the
Svelte package, [`@ambiqai/helia-ui-svelte`](../svelte/README.md). Every
top-level path this package exported before the split (`tokens.css`,
`rendition`, `chart-plot-spec` and the rest) still resolves here and
re-exports core.

## Install

The package is private and is not published to the npm registry, so it is
installed with pnpm from a git tag in `AmbiqAI/helia-ui` rather than by
version range, naming the package's directory in the monorepo:

```sh
pnpm add "github:AmbiqAI/helia-ui#v0.2.0&path:/packages/astro"
```

The package depends on core at the same tag
(`github:AmbiqAI/helia-ui#v0.2.0&path:/packages/core`), so pnpm installs one
core for the site. The packages release in lockstep: one tag carries every
package at one version.

A tag rather than a branch: the tarball built from a branch changes under the
consuming lockfile whenever the branch moves. The tag is the release, and
`RELEASE.md` at the repository root is its manifest.

`engines` is node `>=24`: the version this package is developed and tested
against. A consumer who installs from a tag reads this manifest in their own
tree, so a project that sets `engine-strict` is told the requirement at install
rather than finding it at build.

`astro` and `@astrojs/starlight` are the only required peers. Everything the
React lane needs — `react`, `react-dom`, `radix-ui`, `cmdk`, `lucide-react`,
`class-variance-authority`, `cn`, `recharts`, `sonner`,
`@tanstack/react-table` — and everything the Tailwind entry needs —
`tailwindcss`, `@tailwindcss/vite`, `@astrojs/starlight-tailwind` — is an
optional peer, so a site that only imports stylesheets installs none of it. A
site that imports from `./react/*` or `./tailwind.css` declares those itself,
at the majors listed under `peerDependencies`.
`@astrojs/starlight-tailwind` is needed only by a site that imports
`./starlight-tailwind.css`.

Only the paths in `files` travel to a consumer, and that is what applies to a
git install too: pnpm clones the ref and packs the package's directory with the
same rules the registry tarball uses. So `docs/`, `templates/`, the tests beside the scripts
and the lockfile stay out of a consumer's tree, and there is no `.npmignore` —
`files` is the allowlist and it takes precedence over one.

Then import the stylesheets in the site's Tailwind entry, in this order, and
add the package's parts to the site's `@source` list:

```css
@import '@ambiqai/helia-ui/tokens.css';
@import '@ambiqai/helia-ui/semantic.css';
@import '@ambiqai/helia-ui/recipes.css';
```

Then copy `@ambiqai/helia-ui/site-theme.css` into the site as
`src/styles/site-theme.css` and load it from `customCss` after those sheets.
Those nine dials — accent, radius scale, motion scale, fonts, surface tint,
hero treatment, density — are what a site may vary on its own. Anything else
is a package change.

Cards and panels never carry an accent edge or brim; accent lives in artwork,
badges, icons and type.

## Export map

| Export                     | Contents                                                                                                 |
| -------------------------- | -------------------------------------------------------------------------------------------------------- |
| `./tokens.css`             | Primitive tokens for both themes, plus the mapping onto Starlight's `--sl-*` variables                   |
| `./semantic.css`           | The semantic layer: spacing, radius, type, weight, leading, ink, surfaces, tones                         |
| `./recipes.css`            | `helia-surface`, `chip`, `eyebrow`, `button`, `card`, `badge`, `media`, focus, and the named transitions |
| `./site-theme.css`         | The site theme contract: a template of the nine dials a consuming site may set, and nothing else         |
| `./starlight.css`          | Unlayered overrides for the Starlight shell: sidebar, header, search, TOC, steps, built-ins              |
| `./tailwind.css`           | The Tailwind v4 entry: layer order and the `@theme` mapping, with no Starlight dependency                |
| `./starlight-tailwind.css` | `./tailwind.css` with `@astrojs/starlight-tailwind` in front; the entry a Starlight site imports         |
| `./shadcn.css`             | The shadcn variable bridge, imported by `./tailwind.css`                                                 |
| `./reference-model`        | The one shape an API reference takes, with its guard                                                     |
| `./ref-index-model`        | The index rows a reference projects onto, with `buildRefIndex`                                           |
| `./astro/*`                | The publishable Astro parts, one file per part                                                           |
| `./react/*`                | The React components, one file per component                                                             |
| `./starlight`              | The Starlight plugin: component overrides and the theme's own configuration                              |

Every stylesheet is unlayered apart from what `tailwind.css` declares, because
Starlight's own rules sit in `@layer starlight.*` and unlayered rules outrank
every layer. Load `tokens.css` before `semantic.css`: the semantic layer builds
on the primitives and a name defined in `tokens.css` must not be redefined.

## The three lanes

**`astro/` — the parts.** The primitives, the card family, `Badge`, `Media`,
the carousel and the named standouts. They are imported by name, without the
extension, and Astro compiles them from the package as it would from the
consuming site's own tree:

```astro
import Card from '@ambiqai/helia-ui/astro/Card';
```

A part takes its data through props and children, builds only on other files in
the package, and never reaches into the site that renders it.

**`react/` — the interactive components.** The shadcn-derived layer, rendered
as Astro islands. React context does not cross Astro's MDX component boundary,
so a compound component is composed in an island in the consuming site and the
island is what a page imports. The components take their data through props for
the same reason the Astro parts do.

**`starlight/` — the plugin.** The one lane that is allowed to know Starlight
exists: it installs the component overrides, the footer and the theme menu, and
wires the theme's configuration through Starlight's virtual modules.

```js
import { heliaStarlight } from '@ambiqai/helia-ui/starlight';
```

`tailwind.css` deliberately carries no `@source` rules. Tailwind resolves a
`@source` glob relative to the file that declares it, so a scan list written
here would point inside `node_modules`. The consuming site declares its own
scan list in its Tailwind entry and imports this file from it. That list has to
name `astro/**/*.astro` in this package as well as the site's own tree, or a
utility class written in a part will not reach the stylesheet:

```css
@import '@ambiqai/helia-ui/starlight-tailwind.css'; /* or tailwind.css */

@source '../content/**/*.{md,mdx}';
@source '../../node_modules/@ambiqai/helia-ui/astro/**/*.astro';
@source '../../node_modules/@ambiqai/helia-ui/starlight/**/*.astro';
```

Pointing a `@source` back into `node_modules` is the supported form and it
works: Tailwind skips `node_modules` when it detects sources automatically, not
when a path is named explicitly, so a directory, a glob and a single file all
scan. Prefer naming individual components from `react/**` rather than the whole
directory — shadcn writes long variant strings into every generated file, and
scanning the layer for components a site never renders roughly doubles the
emitted stylesheet.

## Working on the package

From the repository root, which installs every package and the docs site from
one lockfile:

```sh
pnpm install --frozen-lockfile
pnpm --filter @ambiqai/helia-ui run validate     # SPDX headers, notices, style, boundary and island checks, unit tests
pnpm --filter @ambiqai/helia-ui test             # the script unit tests on their own
pnpm --filter @ambiqai/helia-ui-docs run dev     # the documentation site, which consumes the package through its exports
pnpm --filter @ambiqai/helia-ui-docs run build
pnpm --filter @ambiqai/helia-ui-parity run test:e2e:astro # Playwright specs over the built docs site
```

The gallery specs live in `packages/parity`, written once and run against this
gallery and the Svelte one. `test:e2e:astro` serves an existing build rather
than making one, so build first. The server behind it is
`scripts/serve-dist.mjs`, shipped as the `helia-ui-serve-dist` bin: a
dependency-free static server over `dist/` under a base path, used as the
Playwright `webServer` there and in the hub. It stands in
for `astro preview`, which treats `--port` as a hint: when the port is busy it
starts on another one and reports that only on stdout, so the suite times out
waiting for `webServer.url` or, under `reuseExistingServer`, tests whatever
unrelated server holds the port. Preview instances also outlive the runner, and
newer Astro detaches outright under agent environment variables. The static
server fails loudly on a busy port instead. `astro preview` is still the right
thing for a human reading the site.

`docs/` is a consumer of this package: it reaches the package only through the
export map, so anything it cannot render is a gap in the package rather than in
the site. It is a project of the root pnpm workspace and depends on the package
as `workspace:*`. The workspace is declared in the root `pnpm-workspace.yaml`,
not in this manifest, so nothing about it travels to a consumer.

The root `.npmrc` sets `engine-strict=true`. Everything requires Node 24 or
newer; the root `packageManager` records the pnpm version used for lockfile
maintenance. Use `.nvmrc` when developing this repository.

## Site checks

The consumer checks are about a HELIA site rather
than about this package, so they ship as bins. A site runs them against its own
tree without vendoring the package source:

| bin                              | what it checks                                                                            |
| -------------------------------- | ----------------------------------------------------------------------------------------- |
| `helia-ui-check-spelling`        | prose is American English; `--fix` rewrites                                               |
| `helia-ui-check-spdx`            | first-party source carries the BSD-3-Clause header (ADR-0005 Tier 1); `--fix` inserts it  |
| `helia-ui-notices`               | writes `THIRD-PARTY-NOTICES.md` from the installed tree; `--check` fails when it is stale |
| `helia-ui-check-styles`          | no style block reintroduces a literal the token layer owns                                |
| `helia-ui-check-discoverability` | built HTML and discoverability artifacts agree; use `--root <site>`                       |
| `helia-ui-check-islands`         | React composition stays in islands, off the MDX boundary                                  |

The API reference generators are bins too: `helia-ui-pyref` (griffe),
`helia-ui-doxyref` (Doxygen XML) and `helia-ui-tsref` (TypeDoc JSON) write
Starlight MDX pages that compose the `Ref*` parts, and `helia-ui-mkdocs-convert`
turns a MkDocs site into Starlight MDX. The extractors and the renderer are
core's (`packages/core/reference/`); these bins supply the MDX page syntax. The
gallery's API reference pages document their flags.

Each takes `--root <dir>`, the site to check. Pass it explicitly in consumer
scripts. Discoverability checks `<root>/dist` and defaults to the current working
directory; the source checks default to the installed package. No checker needs
a sibling Developer Hub checkout.

Which directories hold components, islands, or the data an island may not reach
for is the site's own arrangement, and an installed package cannot infer it. The
site declares it in an optional `helia-ui.config.json` at the root it points the
checks at:

| key                                 | takes                                                                                              | used by         |
| ----------------------------------- | -------------------------------------------------------------------------------------------------- | --------------- |
| `styles.sources`                    | directories whose `.astro` and `.css` files are scanned for style literals                         | `check-styles`  |
| `styles.markup`                     | directories whose `.astro`, `.mdx` and `.tsx` class attributes are scanned for arbitrary utilities | `check-styles`  |
| `styles.shell`                      | files that override a frame the site does not own, where the escape hatches stay available         | `check-styles`  |
| `styles.tokens`                     | files where a bare `:root` block defines a scale, so literals in custom properties are the point   | `check-styles`  |
| `islands.pages`                     | directories of `.astro` and `.mdx` pages that must not import the React layer                      | `check-islands` |
| `islands.dirs`                      | directories that hold the islands, which are what may compose it                                   | `check-islands` |
| `islands.data`                      | directories the React layer must not import from; it takes data through props                      | `check-islands` |
| `spdx.roots`                        | directories holding first-party source, when the whole tree is too much                            | `check-spdx`    |
| `notices.title` and `notices.scope` | what the notices file is called and what its walk covered                                          | `notices`       |

Every value is a path relative to the root. A key the schema does not know, or
a path that climbs out of the root, fails with the reason rather than being
skipped. A site whose layout follows the hub's writes:

```json
{
  "styles": {
    "sources": ["src/components", "src/styles"],
    "markup": ["src"],
    "shell": [
      "src/components/Header.astro",
      "src/components/Sidebar.astro",
      "src/components/PageTitle.astro",
      "src/styles/site.css"
    ],
    "tokens": ["src/styles/site.css", "src/styles/site-theme.css"]
  },
  "islands": {
    "pages": ["src/content", "src/components", "src/pages"],
    "dirs": ["src/components/islands"],
    "data": ["src/data"]
  },
  "notices": {
    "title": "HELIA Developer Hub",
    "scope": "the runtime dependencies bundled into the deployed site"
  }
}
```

With no config file the only tree in scope is the package's own, which is how
this repository runs these checks on itself. An installed copy has no tree of
its own to check -- its files were fixed at pack time -- so a site-facing check
run from `node_modules` without the declaration it needs fails and says which
key is missing, rather than passing on an empty scan.

## Starting a product docs site

`templates/product-docs/` is a working Starlight site wired to this package:
the plugin, the Tailwind entry, the product accent, KaTeX and a Pages workflow.
Copy it into a product repository as `docs/` and read its README.

It is deliberately absent from `files`, so a site that installs the package
does not get it: it depends on this package, and a copy of it inside the
package's own node_modules would serve no one. Take it from the repository.
`templates/web-app/` is the starter for a streaming demo app, and a Starlight
site whose islands are Svelte starts from the Svelte package's
`templates/product-docs-astro/`.

## License

Ambiq-authored code in this package is licensed under the BSD 3-Clause License;
see [LICENSE](LICENSE). [NOTICE](NOTICE) carries the attribution that travels
with the package, and [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) lists
the runtime dependency tree with its licenses. Several React parts are derived
from shadcn/ui source (MIT) and carry Ambiq modifications; the notices record
that origin. [RELEASE.md](../../RELEASE.md) at the repository root is the release manifest recording
license and provenance.
