<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A full-bleed page section: the ground reaches the edges of the reading frame
  while the content stays on the readable measure.

  Consecutive bands butt against each other rather than stacking a gap, so a
  run of alternating tones reads as one rhythm. The ground is flat: no edge and
  no elevation. `EditorialBand` is the same technique tied to the site hero
  treatment; this one takes its ground from the caller.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLElement> {
    /** The ground. `plain` paints none and leaves the page showing through. */
    tone?: 'plain' | 'muted' | 'contrast' | 'tinted';
    /** Vertical rhythm above and below the content. */
    density?: 'compact' | 'default' | 'comfortable';
    /** The section heading, above the content and on the same measure. */
    header?: Snippet;
    /** The section's content, held to the readable width. */
    children?: Snippet;
  }

  let {
    tone = 'plain',
    density = 'default',
    class: className,
    header,
    children,
    ...rest
  }: Props = $props();
</script>

<section
  class={[
    'helia-band',
    tone !== 'plain' && `helia-band--${tone}`,
    density !== 'default' && `helia-band--${density}`,
    className,
  ]}
  {...rest}
>
  <div class="helia-band__inner">
    {#if header}
      <div class="helia-band__header">
        {@render header()}
      </div>
    {/if}
    {@render children?.()}
  </div>
</section>
