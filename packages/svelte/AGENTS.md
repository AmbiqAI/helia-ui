# Agent guidance for @ambiqai/helia-ui-svelte

`@ambiqai/helia-ui-svelte` is the Svelte port of the HELIA design system:
Svelte parts, shadcn-svelte components, the SvelteKit docs shell, the mdsvex
theme and the gallery that shows them. The repository-wide rules are in the
root `AGENTS.md`; this file covers what is particular to the Svelte package.

Its counterpart is `@ambiqai/helia-ui` in `packages/astro`. The two render the
same parts from the same core, and `packages/parity` checks that they still
match. A part changed in one is changed in the other in the same pull request,
or the difference gets an allowlist entry with its reason.

## Layout

| Path                       | What it is                                                    |
| -------------------------- | ------------------------------------------------------------- |
| `src/lib/parts/`           | Svelte parts: presentation that ships no JavaScript           |
| `src/lib/ui/`              | Svelte components: shadcn-svelte over Bits UI                 |
| `src/lib/shell/`           | The docs shell: header, sidebar, table of contents, footer    |
| `src/lib/markdown/`        | `heliaMarkdown()`, the mdsvex plugin                          |
| `src/lib/discoverability/` | The Vite plugin around core's discoverability writer          |
| `src/lib/styles/`, `*.ts`  | Re-exports of core under the package's own paths              |
| `src/content/docs/`        | The gallery's pages, as mdsvex documents                      |
| `scripts/reference/`       | The mdsvex reference dialect and the `helia-ui-svelte-*` bins |
| `src/routes/`, `src/site/` | The gallery's route and its helpers; they never ship          |
| `templates/`               | Starting points a new product site or demo app is copied from |

`src/lib` is the package. `pnpm run package` writes it to `dist/` with
`svelte-package` and checks the result with `publint`; `files` ships `dist/`
and the reference bins. Main never carries `dist/`: a release tag does.

The bins in `scripts/reference/` are JavaScript, not TypeScript and not part of
`dist/`: a site runs them from node_modules under plain Node. Everything but
the page syntax is core's (`reference/`), shared with the Astro package's MDX
bins. `predev` and `prebuild` run `scripts/reference/samples.mjs`, which
writes the gallery's sample references under `api-samples/` from core's
extractor fixtures; the output is not committed, because every link in it
carries the base path.

## Environment

Node 24 and the pnpm the root records, installed once at the root. Imports use
subpath imports with the file extension: `#lib/...` for the package and
`#site/...` for gallery helpers.

The gallery's base path is `/helia-ui/svelte`, because it deploys beside the
Astro gallery. `BASE_PATH` overrides it; `BASE_PATH=''` serves from the root.
Links in content are written against that base.

The mdsvex content under `src/content/` is not run through Prettier, because
reformatting it changes how it renders.

## Running things

```sh
pnpm --filter @ambiqai/helia-ui-svelte run dev       # http://localhost:5173/helia-ui/svelte/
pnpm --filter @ambiqai/helia-ui-svelte run check     # svelte-check
pnpm --filter @ambiqai/helia-ui-svelte test          # Vitest unit suite
pnpm --filter @ambiqai/helia-ui-svelte run build     # gallery to build/, package to dist/
pnpm --filter @ambiqai/helia-ui-parity run test:e2e:svelte  # gallery specs against build/, port 4328
```

Playwright's browsers are already cached on this machine. Never run
`npx playwright install` locally and never run a headed browser.

## Releasing

The package releases with the rest of the repository, as `RELEASE.md` describes.
Sites install it from the tag:

```sh
pnpm add "github:AmbiqAI/helia-ui#v<version>&path:/packages/svelte"
```

## Making a change

- Compose from the parts that exist before adding one, and check whether the
  Astro package already has it: the new Svelte part takes its name, props and
  classes.
- Tokens, sheets and models are edited in `packages/core`, never here.
- A new part comes with a gallery page showing every variant, a fixture in
  `packages/parity/render/fixtures.ts`, and a gallery spec in
  `packages/parity/tests/gallery/suites/` if it has behavior. The gallery specs
  are written once and run against both galleries.
- Never a colored brim or side rule on a card or panel.

## House rules

The root `AGENTS.md` carries them. They hold here unchanged.
