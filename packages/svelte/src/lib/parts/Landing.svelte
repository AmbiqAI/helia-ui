<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  Bounded composition for product landing pages shared by HPX and AOT.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** The product introduction and feature sections. */
    children?: Snippet;
  }

  let { class: className, children, ...rest }: Props = $props();
</script>

<div class={['helia-landing', className]} {...rest}>
  {@render children?.()}
</div>
