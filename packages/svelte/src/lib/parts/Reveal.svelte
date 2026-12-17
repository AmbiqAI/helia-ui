<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  Entry animation for whatever it wraps: a short fade and rise the first time
  the element reaches the viewport.

  The hidden state is a class the element adds, never the resting state of the
  recipe, so the content is visible without JavaScript and visible again the
  moment the script decides not to run. The element reads the same
  `--helia-motion-scale` the transitions do and arms nothing when it is 0,
  which is what a site turning motion off, and a visitor asking for reduced
  motion, both amount to.

  Use it on a section, not on every card in one. `stagger` is the exception:
  one wrapper, one arrival, told across the grid.
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { defineReveal } from './reveal-element.js';

  interface Props extends HTMLAttributes<HTMLElement> {
    /**
     * How much of the element has to be in view before it reveals, 0 to 1.
     * Lower it for a tall section that would otherwise never cross the mark.
     */
    threshold?: number;
    /**
     * Cascade the direct children instead of revealing the wrapper as one
     * block: each child waits one `--helia-motion-fast` step longer than the
     * one before it, to a ceiling of six. Use it on a grid of cards.
     */
    stagger?: boolean;
    /** The content to reveal. Visible without JavaScript. */
    children?: Snippet;
  }

  let {
    threshold = 0.15,
    stagger = false,
    class: className,
    children,
    ...rest
  }: Props = $props();

  /* Defined on mount rather than at import so the module stays safe to load
     on the server; an element already in the page upgrades when it is. */
  onMount(defineReveal);
</script>

<helia-reveal
  class={[
    'helia-motion-reveal',
    stagger && 'helia-motion-reveal--stagger',
    className,
  ]}
  data-threshold={threshold}
  data-stagger={stagger ? '' : undefined}
  {...rest}
>
  {@render children?.()}
</helia-reveal>

<style>
  helia-reveal {
    display: block;
  }
</style>
