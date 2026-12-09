<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A linked row: an `IconTile`, a title with the directional cue, and one line
  about where the row goes.

  The entry a long index is made of, where a card per item would be a page of
  boxes; a run of rows belongs in `<CardGrid columns={2}>`. With `href` the
  row's root element is the anchor, so the row's own line may not carry a link
  of its own. Hover tints where it sits; it never lifts.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAnchorAttributes } from 'svelte/elements';
  import type { IconName } from './Icon.svelte';
  import IconTile from './IconTile.svelte';

  interface Props extends Omit<HTMLAnchorAttributes, 'title'> {
    /** The row's text, and the link's accessible name. */
    title: string;
    /** Where the row goes. Without it the row renders as plain content. */
    href?: string;
    /** Heading level for the title. */
    titleAs?: 'h2' | 'h3' | 'h4';
    /** Font Awesome solid name for the tile, or a snippet carrying the glyph when a name is not the way to reach it. */
    icon?: IconName | Snippet;
    /** The tile's frame. */
    variant?: 'outlined' | 'tinted' | 'filled';
    /** The tile's box. */
    size?: 'sm' | 'md' | 'lg';
    /** The one line under the title. */
    children?: Snippet;
  }

  let {
    title,
    href,
    titleAs = 'h3',
    icon,
    variant = 'tinted',
    size = 'md',
    class: className,
    children,
    ...rest
  }: Props = $props();
</script>

<svelte:element
  this={href ? 'a' : 'div'}
  class={[
    'helia-icon-row',
    'not-content',
    href && ['helia-motion-surface', 'helia-focus-ring'],
    className,
  ]}
  {href}
  {...rest}
>
  <IconTile
    name={typeof icon === 'function' ? undefined : icon}
    {variant}
    {size}
  >
    {#if typeof icon === 'function'}{@render icon()}{/if}
  </IconTile>
  <div class="helia-icon-row__text">
    <svelte:element this={titleAs} class="helia-icon-row__title">
      {title}
      {#if href}<span class="helia-motion-cue" aria-hidden="true">→</span>{/if}
    </svelte:element>
    {#if children}
      <div class="helia-icon-row__line">{@render children()}</div>
    {/if}
  </div>
</svelte:element>
