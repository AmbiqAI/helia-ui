<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A quotation as a card part: the line, who said it, and an optional initials
  mark where a photograph would otherwise have to be found.

  The mark is initials rather than an avatar: a card that needs a portrait is
  a card that waits on one. It is decorative, because the attribution beside
  it already carries the name.

  The quote is the child so it can carry emphasis or a link; the attribution
  is a string because it is a name, and a name is not prose. A snippet takes
  its place for markup a string cannot carry, such as a link.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { PaddingStep } from './Surface.svelte';

  interface Props extends HTMLAttributes<HTMLElement> {
    /** Who said it. Rendered beside the mark. */
    attribution?: string | Snippet;
    /** The line under the attribution: a role, a team, a release. */
    detail?: string;
    /** One or two letters standing in for a portrait. Decorative. */
    initials?: string;
    /** Inner padding, named by spacing step. `card` follows the density dial; `none` leaves the part to own its gaps. */
    padding?: PaddingStep;
    /** The quotation. Keep it inline so it stays phrasing. */
    children?: Snippet;
  }

  let {
    attribution,
    detail,
    initials,
    padding = 'card',
    class: className,
    children,
    ...rest
  }: Props = $props();
</script>

<figure
  class={[
    'helia-card-quote',
    padding !== 'none' && `helia-surface--pad-${padding}`,
    className,
  ]}
  {...rest}
>
  <blockquote class="helia-card-quote__text">
    {@render children?.()}
  </blockquote>
  {#if attribution !== undefined || detail !== undefined}
    <figcaption class="helia-card-quote__attribution">
      {#if initials !== undefined}
        <span class="helia-card-mark helia-card-mark--text" aria-hidden="true">
          {initials}
        </span>
      {/if}
      <span class="helia-card-quote__who">
        {#if typeof attribution === 'function'}{@render attribution()}{:else}{attribution}{/if}
        {#if detail !== undefined}
          <span class="helia-card-quote__detail">{detail}</span>
        {/if}
      </span>
    </figcaption>
  {/if}
</figure>
