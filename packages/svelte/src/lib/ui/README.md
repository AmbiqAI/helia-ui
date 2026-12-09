# ui

The shadcn components of helia-ui's `react/` folder, as their
[shadcn-svelte](https://www.shadcn-svelte.com) counterparts (bits-ui
primitives) with helia's changes applied: the token classes (`rounded-pill`,
`bg-subtle`, `--helia-control-*`, `--helia-card-pad`, the outline focus ring),
the `xs` button sizes, the compact switch, and the `data-variant` and
`data-size` hooks the React versions expose.

Each folder came from the shadcn-svelte registry (`docs/static/registry/<name>.json`
in the shadcn-svelte repository), so a later upstream change can be diffed
against the file it replaced. Import a component from its folder:

```ts
import { Button } from '@ambiqai/helia-ui-svelte/ui/button';
import * as Card from '@ambiqai/helia-ui-svelte/ui/card';
```

They import nothing from SvelteKit, so they also work as islands in an Astro
site. The theme comes from `styles/shadcn.css`, which `tailwind.css` imports.
