<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The pill: a rounded inline label or link.

  The recipe itself is `.helia-chip` in `recipes.css`, so a list item or other
  element that has to stay in place can carry the same class. With `href` this
  is an anchor; without it an inert `<span>`.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAnchorAttributes } from 'svelte/elements';

  export interface ChipProps extends Omit<HTMLAnchorAttributes, 'href'> {
    /**
     * `neutral` is the default outlined pill and reacts to pointer state when
     * it links; `accent` is the filled badge; `static` is read-only metadata.
     */
    tone?: 'neutral' | 'accent' | 'static';
    /** `sm` is the metadata size, `md` the standalone one. */
    size?: 'sm' | 'md';
    /** Where it goes. Its presence is what makes this an anchor. */
    href?: string;
    /** The label, and the link text when `href` is set. */
    children?: Snippet;
  }
</script>

<script lang="ts">
  let {
    tone = 'neutral',
    size = 'sm',
    href,
    class: className,
    children,
    ...rest
  }: ChipProps = $props();
</script>

<svelte:element
  this={href ? 'a' : 'span'}
  class={[
    'helia-chip',
    `helia-chip--${tone}`,
    `helia-chip--${size}`,
    href && 'helia-focus-ring',
    className,
  ]}
  {href}
  {...rest}
>
  {@render children?.()}
</svelte:element>
