# Agent guidance for @ambiqai/helia-ui-core

The framework-free half of the HELIA design system, shared by
`@ambiqai/helia-ui` (`packages/astro`) and `@ambiqai/helia-ui-svelte`
(`packages/svelte`). The repository-wide rules are in the root `AGENTS.md`;
this file covers what is particular to core.

## Layout

| Path                                              | What it is                                                    |
| ------------------------------------------------- | ------------------------------------------------------------- |
| `*.css`                                           | Tokens and layers, in order: tokens, semantic, recipes        |
| `callout-tones.ts`, `rendition.ts`                | Callout tones and the rendition model                         |
| `reference-model.ts`, `ref-index-model.ts`        | The API reference and reference index models                  |
| `chart-plot-spec.ts`                              | The chart contract both renderers draw from                   |
| `header-hub.ts`, `header-title.ts`, `sections.ts` | Shell header and section logic                                |
| `discoverability.ts`, `discoverability-head.ts`   | Markdown renditions, `llms.txt`, sitemap, RSS, JSON-LD        |
| `ambiq-logo.svg`                                  | The logo the discoverability writer puts in Open Graph images |

## Environment

Core is source only on main: TypeScript and CSS, no build step, typechecked
with `pnpm --filter @ambiqai/helia-ui-core run typecheck`. A release tag adds
`dist/`, written by `.github/scripts/release-build.mjs`, because Node will not
strip types from a `.ts` file under `node_modules` and the Svelte package's Vite
plugins import core from a site's `vite.config.ts`. Never commit `dist/` to a
branch.

Write imports between core's own files with the `.ts` extension. The release
build rewrites them to `.js`.

## Running things

Core has no suite of its own beyond `typecheck`. The Astro and Svelte unit
suites and both galleries exercise it, so after a change run the root
commands in the root `AGENTS.md`, not only this package's.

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
