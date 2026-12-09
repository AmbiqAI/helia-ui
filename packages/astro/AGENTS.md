# Agent guidance for @ambiqai/helia-ui

`@ambiqai/helia-ui` is the Astro side of the HELIA design system: Astro parts,
a Starlight plugin, React islands, and the reference extractors the product
sites generate their API docs with. The repository-wide rules, environment and
release process are in the root `AGENTS.md`; this file covers what is
particular to this package.

Its counterpart is `@ambiqai/helia-ui-svelte` in `packages/svelte`. Tokens,
sheets and models live in `@ambiqai/helia-ui-core` (`packages/core`) and are
re-exported here under the paths sites already import.

## Layout

| Path                   | What it is                                                    |
| ---------------------- | ------------------------------------------------------------- |
| `astro/`, `starlight/` | Astro parts and the Starlight theme plugin                    |
| `react/`               | shadcn-derived components, the `/react` export                |
| `*.css`, `*.ts`        | Mostly one-line re-exports of core under this package's paths |
| `scripts/`             | The reference bins, the checks, the unit tests                |
| `docs/`                | The gallery site, a workspace package of its own              |
| `templates/`           | Starting points a new product site is copied from             |

The package ships source with no build step, so a site receives what `files`
in `package.json` lists. A helper left out of it is present for you and missing
for a site, which CI's installable-package job exists to catch.

## Running things

```sh
pnpm --filter @ambiqai/helia-ui run validate        # styles, boundaries, islands, notices
pnpm --filter @ambiqai/helia-ui test                # the unit suite
pnpm --filter @ambiqai/helia-ui-docs run build      # gallery, with discoverability assertions
pnpm --filter @ambiqai/helia-ui-parity run test:e2e:astro  # gallery specs, port 4327
pnpm --filter @ambiqai/helia-ui-docs run dev        # gallery dev server
```

When the dependency tree changes, regenerate `THIRD-PARTY-NOTICES.md` with
`pnpm --filter @ambiqai/helia-ui run notices`.

## Making a change

- Compose from the parts that exist before adding one. A part earns its place by
  being needed by more than one site; site-specific composition belongs in the
  site, built on the tokens.
- A part changed here is changed in `packages/svelte` in the same pull request,
  or the difference gets a reasoned entry in `packages/parity`'s allowlist.
- A new part comes with a gallery page showing every variant, labeled with the
  prop or class that produces it, and a gallery spec in
  `packages/parity/tests/gallery/suites/` if it has behavior. The specs are
  written once and run against the Svelte gallery too.
- The extractors, the shared renderer and their command line are core's
  (`packages/core/reference/`); this package's bins name the MDX dialect. An
  extraction change comes with a case in core's `tests/*-extract.test.mjs`. A
  rendering change comes with a case in `scripts/*-render.test.mjs` here and
  in the Svelte package's `src/unit/reference/`, since both write pages from
  it, and must leave this package's MDX byte-identical unless the change is
  meant to.
- Never a colored brim or side rule on a card or panel. It has been rejected
  twice.

## House rules

The root `AGENTS.md` carries them. They hold here unchanged.
