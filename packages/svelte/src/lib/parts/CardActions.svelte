<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The action row of a card: a flex row around whatever the consumer hands it,
  a `Button`, a `Chip`, a plain link, a pair of them.

  The card never decides where it links, so there is no action prop here.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { PaddingStep } from './Surface.svelte';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** Row alignment. `between` pushes the first and last child apart. */
    align?: 'start' | 'end' | 'between';
    /** Inner padding, named by spacing step. `card` follows the density dial; `none` leaves the part to own its gaps. */
    padding?: PaddingStep;
    /** The actions, in reading order. */
    children?: Snippet;
  }

  let {
    align = 'start',
    padding = 'card',
    class: className,
    children,
    ...rest
  }: Props = $props();
</script>

<div
  class={[
    'helia-card-actions',
    `helia-card-actions--${align}`,
    padding !== 'none' && `helia-surface--pad-${padding}`,
    className,
  ]}
  {...rest}
>
  {@render children?.()}
</div>
