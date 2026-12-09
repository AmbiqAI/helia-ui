<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The body of a card: a padding region around whatever the consumer writes.

  It takes the remaining height inside a card, so a trailing `CardActions`
  sits on the baseline of every card in a row.

  `variant="stats"` is the same region laid out as a row of figures rather
  than as prose. The figures are the `StatCard`s or `BigNumber`s the consumer
  hands in; the row sets the step for both, and strips the nested cards' edge
  and padding, because a card inside a card is not what the row means.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { PaddingStep } from './Surface.svelte';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** Inner padding, named by spacing step. `card` follows the density dial; `none` leaves the part to own its gaps. */
    padding?: PaddingStep;
    /** `stats` lays the figures out as a row that wraps rather than as prose. */
    variant?: 'prose' | 'stats';
    /** The card's prose, or the figures when `variant` is `stats`. */
    children?: Snippet;
  }

  let {
    padding = 'card',
    variant = 'prose',
    class: className,
    children,
    ...rest
  }: Props = $props();
</script>

<div
  class={[
    'helia-card-content',
    variant !== 'prose' && `helia-card-content--${variant}`,
    padding !== 'none' && `helia-surface--pad-${padding}`,
    className,
  ]}
  {...rest}
>
  {@render children?.()}
</div>
