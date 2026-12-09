# Agent guidance for @ambiqai/helia-ui-core

The framework-free half of the HELIA design system, shared by
`@ambiqai/helia-ui` (`packages/astro`) and `@ambiqai/helia-ui-svelte`
(`packages/svelte`). The repository-wide rules are in the root `AGENTS.md`;
this file covers what is particular to core.

## Layout

| Path                                              | What it is                                                    |
| ------------------------------------------------- | ------------------------------------------------------------- |
| `*.css`                                           | Tokens and layers, in order: tokens, semantic, recipes        |
| `callout-tones.ts`, `rendition.js`                | Callout tones and the rendition model                         |
| `reference-model.ts`, `ref-index-model.ts`        | The API reference and reference index models                  |
| `chart-plot-spec.ts`                              | The chart contract both renderers draw from                   |
| `header-hub.ts`, `header-title.ts`, `sections.ts` | Shell header and section logic                                |
| `discoverability.js`, `discoverability-head.js`   | Markdown renditions, `llms.txt`, sitemap, RSS, JSON-LD        |
| `reference/`                                      | The reference extractors, renderer and generator command line |
| `*.d.ts`                                          | Generated from the JSDoc of the `.js` modules beside them     |
| `ambiq-logo.svg`                                  | The logo the discoverability writer puts in Open Graph images |

## Environment

Core has no build step, on main or on a tag: a site installs it from git as
it is. Most of it is TypeScript, which the site's own build compiles.

The modules a site's Vite config loads, `discoverability.js`,
`discoverability-head.js` and `rendition.js`, are JavaScript with JSDoc types
instead. The config's imports from node_modules are loaded by Node itself, and
Node will not strip types from a `.ts` file under `node_modules`. Keep them
JavaScript, and keep anything they import JavaScript too; CI's consumer job
imports the config-time entry points with plain Node to catch a slip.

`reference/` is JavaScript for the same reason: the generator bins of both
renderer packages load it from node_modules. CI's consumer job runs each bin
from an installed copy. It came over from the Astro package untyped, so it is
outside the `checkJs` typecheck; give a module JSDoc types before adding it
there. A dialect (`PageDialect` in `reference/render.js`) is all a renderer
package supplies: the page extension, how a page imports the `Ref*` parts,
and what prose escapes. Nothing in `reference/` imports a framework.

`pnpm --filter @ambiqai/helia-ui-core run typecheck` checks the TypeScript
and the JSDoc (`checkJs`), and fails if a committed `.d.ts` no longer matches
its module; `run declarations` rewrites them. Write imports between core's own
files with the extension the file has.

## Running things

`pnpm --filter @ambiqai/helia-ui-core test` runs core's own unit suite in
`tests/`, the extraction cases for every generator among it, over the
fixtures in `tests/fixtures/`. The Astro and Svelte suites and both galleries
exercise it too, so after a change run the root commands in the root
`AGENTS.md`, not only this package's.

## Releasing

Core releases with every other package at the same version and tag. The
Astro and Svelte manifests pin it at that tag; `set-version.mjs` keeps the pin
in step.

## Making a change

- Nothing here imports a framework, Astro or Svelte, or anything a browser
  needs to run. Renderer-specific code stays in its package.
- An export is a contract with both packages and every site behind them.
  Renaming or removing one breaks both; add the new name, move both packages,
  then remove the old one.
- The Astro and Svelte packages re-export core under their own paths
  (`@ambiqai/helia-ui/tokens.css`, `#lib/styles/tokens.css` and the rest).
  Keep those shims as one-line re-exports.

## House rules

The root `AGENTS.md` carries them. They hold here unchanged.
