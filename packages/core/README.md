# @ambiqai/helia-ui-core

The framework-free core of the HELIA design system, shared by
[`@ambiqai/helia-ui`](../astro/README.md) (Astro, Starlight and React) and
[`@ambiqai/helia-ui-svelte`](../svelte/README.md):

- the CSS layers, in order: `tokens.css`, `semantic.css`, `recipes.css`, then
  `site-theme.css`, `starlight.css`, `mermaid.css`, `shadcn.css` and the
  Tailwind v4 entries `tailwind.css` and `starlight-tailwind.css`;
- the models both frameworks render: `callout-tones`, `rendition`,
  `reference-model`, `ref-index-model` and the chart contract
  `chart-plot-spec`;
- the shell logic: `header-hub`, `header-title`, `sections`;
- the framework-free part of discoverability: rendition stripping, sidebar
  trails, `llms.txt`, Open Graph cards and the build step each framework calls
  once its site is built (`discoverability`), and the head helpers
  (`discoverability-head`);
- the API reference generator under `reference/`: the griffe, Doxygen and
  TypeDoc extractors, the renderer and the command line that the Astro
  package's MDX bins and the Svelte package's mdsvex bins share.

It ships TypeScript, JavaScript and CSS source with no build step. What a
site's Vite config or a reference bin loads under plain Node is JavaScript with
JSDoc types, because Node will not strip types from a `.ts` file under
`node_modules`. A site does not usually
install it directly: each framework package depends on it at the same tag and
re-exports what a site imports, so `@ambiqai/helia-ui/tokens.css` and
`@ambiqai/helia-ui-svelte/styles/tokens.css` are this package's file.

```sh
pnpm add "github:AmbiqAI/helia-ui#v0.2.0&path:/packages/core"
```
