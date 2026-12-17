<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  An aside on a `Surface`: a titled block with a tone and the icon that tone
  implies.

  The tone picks the icon and the tint together, so a consumer never chooses an
  icon that contradicts the color. The title is the aside's accessible name; no
  explicit role is set, so the implicit `complementary` landmark stands. The
  recipe is `.helia-callout` in `recipes.css` so markdown-built callouts share
  it.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import {
    calloutClasses,
    calloutIconMarkup,
    type CalloutTone,
  } from '@ambiqai/helia-ui-core/callout-tones';
  import Surface from './Surface.svelte';

  interface Props {
    /**
     * The heading of the aside, and its accessible name. A snippet is for a
     * title with inline markup, as a markdown directive's label carries; the
     * aside is then named by the rendered title instead of an attribute.
     */
    title: string | Snippet;
    /** What the aside means. Picks the tint and the icon together. */
    tone?: CalloutTone;
    /** The body of the aside. Prose, not a bare sentence fragment. */
    children?: Snippet;
  }

  let { title, tone = 'note', children }: Props = $props();
  const titleId = $props.id();
</script>

<Surface
  as="aside"
  class={calloutClasses(tone)}
  {...typeof title === 'string'
    ? { 'aria-label': title }
    : { 'aria-labelledby': titleId }}
>
  <span class="helia-callout__icon" aria-hidden="true">
    {@html calloutIconMarkup(tone)}
  </span>
  <div class="helia-callout__content">
    {#if typeof title === 'string'}
      <strong>{title}</strong>
    {:else}
      <strong id={titleId}>{@render title()}</strong>
    {/if}
    <div class="helia-callout__body">
      {@render children?.()}
    </div>
  </div>
</Surface>
