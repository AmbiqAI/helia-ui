<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  One card given the room to carry artwork, with the rest of the set beside
  it. For the head of a section, where a grid of equals says nothing about
  which of them is the point.

  The feature is the first child, so the arrangement follows reading order.
  Below 62rem the feature spans the full width and the rest pair off under it;
  below 42rem the whole thing is one column.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** Where the feature sits on the wide layout. */
    pattern?: 'feature-start' | 'feature-end' | 'feature-top';
    /** The gap between cards. */
    density?: 'compact' | 'default' | 'comfortable';
    /** The cards. The first is the feature; the rest fill around it. */
    children?: Snippet;
  }

  let {
    pattern = 'feature-start',
    density = 'default',
    class: className,
    children,
    ...rest
  }: Props = $props();
</script>

<div
  class={[
    'helia-mosaic',
    `helia-mosaic--${pattern}`,
    density !== 'default' && `helia-layout--${density}`,
    className,
  ]}
  {...rest}
>
  {@render children?.()}
</div>
