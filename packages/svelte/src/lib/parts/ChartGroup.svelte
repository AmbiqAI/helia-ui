<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A row of two or three charts that read as one figure.

  The columns are equal, so charts given the same `height` and `width` land at
  the same drawn size and their gridlines line up across the row, which is
  what makes the row comparable rather than three charts that happen to be
  adjacent. Below 62rem the row halves and below 42rem it stacks, the same
  steps `CardGrid` takes.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** Charts across at the wide end. */
    columns?: 2 | 3;
    /** The gap between charts. */
    density?: 'compact' | 'default' | 'comfortable';
    /** The charts, in reading order. */
    children?: Snippet;
  }

  let {
    columns = 3,
    density = 'default',
    class: className,
    children,
    ...rest
  }: Props = $props();
</script>

<div
  class={[
    'helia-chart-group',
    `helia-chart-group--${columns}`,
    density !== 'default' && `helia-layout--${density}`,
    className,
  ]}
  {...rest}
>
  {@render children?.()}
</div>
