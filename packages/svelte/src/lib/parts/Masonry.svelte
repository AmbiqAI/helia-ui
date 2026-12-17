<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  Cards of unequal height packed into columns, with no dead space under the
  short ones. For a content-first set -- quotes, notes, lists -- where forcing
  every card to one height is what makes the set look padded.

  CSS columns rather than script, so the layout is right in the first paint.
  The cost is the reading order, which runs down each column and then across;
  a set that has to be read in order belongs on `CardGrid`.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** Columns at the wide end. Three and four halve at 62rem, and everything is one column below 42rem. */
    columns?: 2 | 3 | 4;
    /** The gap between cards. */
    density?: 'compact' | 'default' | 'comfortable';
    /** The cards. Each one is kept whole across a column break. */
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
    'helia-masonry',
    `helia-masonry--${columns}`,
    density !== 'default' && `helia-layout--${density}`,
    className,
  ]}
  {...rest}
>
  {@render children?.()}
</div>
