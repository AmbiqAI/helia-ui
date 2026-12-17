# Agent guidance for the helia-ui monorepo

This repository is the HELIA design system, one pnpm workspace with a package
per renderer and a shared core:

| Path              | Package                    | What it is                                                                            |
| ----------------- | -------------------------- | ------------------------------------------------------------------------------------- |
| `packages/core`   | `@ambiqai/helia-ui-core`   | Tokens, CSS layers, models, shell and discoverability logic, the reference extractors |
| `packages/astro`  | `@ambiqai/helia-ui`        | Astro parts, the Starlight plugin, React islands, the MDX reference bins              |
| `packages/svelte` | `@ambiqai/helia-ui-svelte` | Svelte parts and components, the SvelteKit shell, the mdsvex theme and reference bins |
| `packages/parity` | `@ambiqai/helia-ui-parity` | Private: checks that the Svelte gallery matches the Astro one                         |

Each package has its own `AGENTS.md` for what is particular to it. Read the
one for the package you are changing as well as this file.

**This repository is authoritative.** Product sites consume a tag of it. If you
arrived from a site because a part was wrong or missing, the fix belongs here
and reaches the site through a new tag, not a patched copy in its tree.

## Where a change goes

- Anything both renderers need and that has no framework in it, such as a
  token, a sheet, a model, header or section logic, or the discoverability
  writer, goes in `packages/core`. The Astro and Svelte packages re-export it
  under their existing import paths; never copy it into either.
- A part or component is written once per renderer. A change to one has a
  matching change to the other in the same pull request, or an entry in
  `packages/parity`'s allowlist that says why they differ.
- Core imports no framework, no Astro and no Svelte: both packages load it, and
  the Svelte package's Vite plugins load it in plain Node.

## Environment

Node 24 and the pnpm the root `packageManager` records. `engine-strict=true`
in `.npmrc` makes `engines` a refusal rather than a warning. One install at the
root covers every package, the Astro gallery and the Svelte gallery:

```sh
pnpm install --frozen-lockfile
```

Never hand-edit `pnpm-lock.yaml`. Regenerate it with `pnpm install` and prove
it with `pnpm install --frozen-lockfile` before you open the pull request.

Inside the workspace the `overrides` in `pnpm-workspace.yaml` link every
package to the core beside it, so the packages are always tested against the
core in the same commit. The git pin in each manifest is what a site installs.

## Running things

From the root:

```sh
pnpm run validate     # formatting, SPDX, spelling, then each package's checks
pnpm test             # root and package unit suites
pnpm run typecheck
pnpm run check        # astro check, svelte-check
pnpm run build        # both galleries and the Svelte package
pnpm run check:dev    # start each gallery's dev server; fails on what only dev reports
pnpm run test:e2e     # the gallery specs against both galleries, ports 4327 and 4328
pnpm run test:parity  # Svelte against Astro; advisory in CI
```

One package: `pnpm --filter <name> run <script>`.

Playwright's browsers are already cached on this machine. Never run
`npx playwright install` locally and never run a headed browser; every suite is
headless.

## Releasing

`RELEASE.md` is the process of record. Every package releases at one version
under one tag `v<version>`, and the tag points at a release-only commit that
adds the Svelte package's built `dist/`, which main does not carry. Sites install from the
tag with pnpm, naming the package directory:

```sh
pnpm add "github:AmbiqAI/helia-ui#v<version>&path:/packages/astro"
pnpm add "github:AmbiqAI/helia-ui#v<version>&path:/packages/svelte"
```

A tag is never moved or deleted. A bad release is superseded by the next one.

## House rules

These hold in every AITG repository.

- American English. A spelling check in `validate` enforces it.
- Comment the why, never the what. A comment that restates the code, narrates a
  change, or talks to the reviewer gets deleted instead of written. Deferred
  work is `TODO(#123): <one line>`, never a bare TODO.
- No attribution, co-author, "Generated with", or sign-off lines anywhere in
  commits, pull requests, issues or release notes.
- Conventional commit subjects. The hooks in `.githooks` check them; enable
  them with `git config --local core.hooksPath .githooks`.
- Stage files explicitly by path. Never `git commit -a`: it has swept a
  rewritten lockfile into a commit before.
- Do not invent product status, performance numbers or support claims. Those
  come from the approved portfolio export, and drafting one is a request for
  approval rather than a statement.
- Never a colored brim or side rule on a card or panel. It has been rejected
  twice.
