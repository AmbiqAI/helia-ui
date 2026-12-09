# helia-ui docs site

The package's own documentation site. It consumes `@ambiqai/helia-ui` through
the export map and the Starlight plugin, exactly as an unrelated site would, so
anything this site cannot get from the package is a package gap.

```bash
pnpm install --frozen-lockfile   # from the repository root; this is a workspace
pnpm run dev                     # from here: http://localhost:4321/helia-ui/
pnpm run build                   # build, then assert the output
pnpm --filter @ambiqai/helia-ui-parity run test:e2e:astro  # Playwright, against the built site
```

The browser specs live in `packages/parity`, written once and run against
this site and the Svelte gallery.

Restart the dev server after any change to a `package.json` in the workspace.
Vite resolves the export map once at startup, so a new or renamed export is
invisible to a running server and fails as a missing module until it restarts.

Diagram pages render Mermaid at build through Playwright's
chromium-headless-shell. Use the existing browser cache; do not run
`npx playwright install`.
