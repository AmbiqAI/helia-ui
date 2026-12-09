<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The uppercase label that sits above a heading.

  The recipe itself is `.helia-eyebrow` in `recipes.css`.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLElement> {
    /** Element to render. Use a `<span>` where a paragraph would break the outline. */
    as?: string;
    /** The label text. */
    children?: Snippet;
  }

  let { as = 'p', class: className, children, ...rest }: Props = $props();
</script>

<svelte:element this={as} class={['helia-eyebrow', className]} {...rest}>
  {@render children?.()}
</svelte:element>
