<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A short list inside a card: what a plan includes, what a guide covers, the
  order a flow runs in.

  It exists because a card that carries its points as a list is the answer to
  a card with no image to carry, and a bare `<ul>` in a card is Starlight's
  prose list with the card's rhythm stripped out of it.

  The items are a prop rather than children because the marker is an element
  per item. A list whose items need markup of their own is a composition the
  consumer writes, not this part.

  The row gap follows the card's density. `--helia-card-list-gap` moves it alone.
-->
<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import Icon, { type IconName } from './Icon.svelte';
  import type { PaddingStep } from './Surface.svelte';

  interface Props extends HTMLAttributes<HTMLElement> {
    /** The lines, in reading order. Plain text: an item needing markup is a composition. */
    items: string[];
    /** What sits before each line. `number` renders an ordered list. */
    marker?: 'check' | 'bullet' | 'number';
    /** Replaces the glyph on a `check` or `bullet` list. Ignored when `marker` is `number`. */
    icon?: IconName;
    /** Inner padding, named by spacing step. `card` follows the density dial; `none` leaves the part to own its gaps. */
    padding?: PaddingStep;
  }

  let {
    items,
    marker = 'check',
    icon,
    padding = 'card',
    class: className,
    ...rest
  }: Props = $props();

  const glyph = $derived(icon ?? (marker === 'check' ? 'check' : 'circle'));
</script>

<svelte:element
  this={marker === 'number' ? 'ol' : 'ul'}
  class={[
    'helia-card-list',
    marker !== 'check' && `helia-card-list--${marker}`,
    padding !== 'none' && `helia-surface--pad-${padding}`,
    className,
  ]}
  {...rest}
>
  {#each items as item, index (index)}
    <li class="helia-card-list__item">
      <span class="helia-card-list__marker" aria-hidden="true">
        {#if marker === 'number'}{index + 1}{:else}<Icon name={glyph} />{/if}
      </span>
      <span>{item}</span>
    </li>
  {/each}
</svelte:element>
