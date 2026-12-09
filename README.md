# helia-ui

The HELIA design system, as a pnpm monorepo:

| Package                                       | Directory         | What it is                                                                         |
| --------------------------------------------- | ----------------- | ---------------------------------------------------------------------------------- |
| [`@ambiqai/helia-ui-core`](packages/core)     | `packages/core`   | Tokens, CSS layers, models and shell logic, framework-free                         |
| [`@ambiqai/helia-ui`](packages/astro)         | `packages/astro`  | Astro parts, the Starlight plugin, React islands, reference extractors and gallery |
| [`@ambiqai/helia-ui-svelte`](packages/svelte) | `packages/svelte` | Svelte parts and components, the SvelteKit shell, the mdsvex plugin and gallery    |

Sites install a package with pnpm from a release tag, naming its directory:

```sh
pnpm add "github:AmbiqAI/helia-ui#v0.2.0&path:/packages/astro"
pnpm add "github:AmbiqAI/helia-ui#v0.2.0&path:/packages/svelte"
```

The galleries are at https://ambiqai.github.io/helia-ui/ (Astro) and
https://ambiqai.github.io/helia-ui/svelte/ (Svelte).

Every package releases at one version under one tag; see [RELEASE.md](RELEASE.md).
To work on the repository, see [CONTRIBUTING.md](CONTRIBUTING.md).
