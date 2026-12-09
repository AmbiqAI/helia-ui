# HELIA web app template

A Svelte + Vite + TypeScript starter for a HELIA demo web app: a live signal trace
fed by a Web Worker, an app shell built from `@ambiqai/helia-ui-svelte`'s
shadcn-svelte components, and `Source` stubs for WebUSB and Web Bluetooth. Copy
it into a demo repository, change the placeholders, and delete this README.

This is the lane the design system calls **demo web apps**. Docs and marketing
pages are static sites that ship no JavaScript of their own; an app's bar is
different — responsiveness under streaming, not the absence of JavaScript. Use
this template when the thing you are building talks to hardware or moves data
continuously. Use `templates/product-docs` when it does not.

This directory is **repo-only**: it is not in the package's `files`, so it is
not in the published package. Copy it from `AmbiqAI/helia-ui` at
`packages/svelte/templates/web-app/`.

## How it is built

A single-page app on plain Svelte and Vite: no SvelteKit, no client-side router
and no server rendering. `index.html` loads `src/main.ts`, which mounts
`src/App.svelte` into `#app`. The sources feature-detect `navigator.usb` and
`navigator.bluetooth`, the theme reads `localStorage`, and the stream runs in a
Worker, so the app renders and runs entirely in the browser, with everything
Svelte offers: runes state, effects and transitions. `vite build` writes plain
files any static host serves to `build/`, and `404.html` is the same shell, so a
deep link still boots it. An app that grows into several pages adds a router or
moves to SvelteKit, as the package's docs site does.

## Copy it out

```sh
git clone --depth 1 https://github.com/AmbiqAI/helia-ui.git /tmp/helia-ui
cp -R /tmp/helia-ui/packages/svelte/templates/web-app ./my-demo
cd my-demo
rm README.md
pnpm install
pnpm run dev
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
at the same tag, so the app gets one core.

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

`bits-ui`, `tailwind-variants`, `cn`, `@lucide/svelte` and `svelte-sonner` are
here because the package declares them as **optional peers**: an app that
renders the components installs them itself. This app uses all five (Select,
Slider, Card, Button, Badge and the toaster). Drop the ones you stop using, and
delete the matching `@source` line in `src/app.css` when you do.

`d3-scale` and `d3-shape` draw the chart. There is no chart library: the trace
is an SVG that `src/lib/components/SignalChart.svelte` writes itself, with d3
mapping values to pixels and building the path. A new chart follows the same
pattern rather than adding a charting dependency.

## Change the placeholders

| Where                        | What                                                |
| ---------------------------- | --------------------------------------------------- |
| `package.json`               | `name`, `description`                               |
| `index.html`                 | `<title>` and the description meta                  |
| `src/app.css`                | `--helia-product-accent`, the one value an app owns |
| `src/lib/components/TopBar`  | The app's name                                      |
| `src/lib/stream/*-source.ts` | The device identifiers and the transport bodies     |

## Scripts

| Command          | What it does                                                                |
| ---------------- | --------------------------------------------------------------------------- |
| `pnpm run dev`   | Vite dev server                                                             |
| `pnpm run check` | `svelte-check`                                                              |
| `pnpm run lint`  | ESLint with type-checked typescript-eslint rules and `eslint-plugin-svelte` |
| `pnpm run build` | Production build into `build/`                                              |
| `pnpm test`      | Playwright smoke test against the production build                          |

`pnpm test` builds first, so it is the slow one; `check` and `lint` are the fast
feedback loop. The browser is Playwright's headless shell
(`pnpm exec playwright install chromium-headless-shell`), or whatever
`CHROMIUM_PATH` points at.

## Deploy

A project site on GitHub Pages is served from `https://<org>.github.io/<repo>/`,
so the bundle's asset URLs need that prefix. `vite.config.ts` reads it from
`BASE_PATH` (`/my-demo`, no trailing slash); a custom domain serves from the
root and wants it left unset. Build the way a deploy does:

```sh
BASE_PATH=/my-demo pnpm run build
```

## The responsiveness rules

These are the whole point of the template. A streaming app that ignores them
feels broken on the machines the demo runs on, which are not the machine it was
written on.

1. **Generate and parse off the main thread.** The simulated signal runs in
   `src/lib/stream/signal.worker.ts`. A real driver's packet decode belongs
   there too.
2. **Transfer, do not copy.** The worker posts `Float32Array` chunks with the
   buffer in the transfer list, so nothing is serialized.
3. **Chunks, never samples.** `Source.onChunk` hands over a packet.
4. **State updates at display rate, not sample rate.** Chunks are written
   straight into a fixed ring buffer, which is not reactive state and triggers
   nothing. One `requestAnimationFrame` publishes what is there as a single
   `$state.raw` snapshot (`src/lib/stream/stream.svelte.ts`).
5. **Decimate before the chart, not in it.** `RingBuffer.readDecimated` returns
   a fixed number of points chosen against the trace's pixel width.
6. **No animation on a live series.** The trace is one SVG path whose `d`
   changes once a frame: no point marks, no tooltip, no transition, a fixed
   axis domain and d3's default linear curve.

The smoke test asserts the outcome rather than the mechanism: raising the source
from 100 Hz to 250 Hz must multiply the samples received without moving the
number of chart updates per second.

## How to implement a real Source

`src/lib/stream/source.ts` is the contract a device driver implements: `connect`,
`disconnect`, `onChunk`, synchronous `support()` feature detection, and
`setSampleRate` for retuning in place.

`webusb-source.ts` and `bluetooth-source.ts` are stubbed at exactly one point
each. Everything above that point is real: the filtered chooser, the interface
claim or the GATT walk, and the teardown order. To bring up a board, put the
real vendor ID or service UUIDs at the top of the file, fill in `readLoop`
(WebUSB) or `onNotification` (Web Bluetooth) to emit one `Float32Array` per
packet, and leave everything else alone.

Both APIs are Chromium-only and secure-context-only, which is why `support()`
returns a reason string. Both also gate the device chooser on a live user
activation, which an `await` consumes, so `connect()` must be called directly
from a click handler.

## What the app supplies

`src/app.css` imports `tokens.css`, `semantic.css` and `tailwind.css`, not
`starlight-tailwind.css`: an app has no docs shell, so it needs none of the
shell's `--sl-*` variable bridge. It restates the three shell variables the
package sheets read (the two system font stacks and `--sl-color-text-invert`)
and carries one `@source` line per component directory the app uses.

`data-theme` on `<html>` is the app's to own. The tokens flip under
`[data-theme='light']` and the package's `dark:` variant keys on
`[data-theme='dark']`, so `src/lib/theme.svelte.ts` resolves `system` to a
concrete value, and the inline script in `index.html` applies it before first
paint.

## Claims

Product status, support, maturity and performance statements are not authored
here. They come from the approved export of the handbook's `portfolio.yaml`.
Draft, then get sign-off. The sample copy in this template is shape, not copy.
