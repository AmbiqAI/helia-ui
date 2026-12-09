<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The canvas a set of `Block`s is drawn on: a figure, an optional caption, and
  the arrangement of the blocks directly inside it.

  Containment is the default. `flow="sequence"` adds directional connectors
  between ordered stages, stacking them on narrow screens. Branches and loops
  belong in a mermaid diagram instead.

  The recursion is in `Block`, which holds a set of its own. This part is the
  outermost set and the caption over it, so a diagram is one figure however
  deep it goes, and a screen reader walks the nesting as nested lists.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import Eyebrow from './Eyebrow.svelte';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
    /** The diagram's name, set over it as the first line of the caption. */
    title?: string;
    /** A sentence under the title. What the diagram is of, not what it shows. */
    caption?: string;
    /** Top-level layout. Row and sequence stack below 42rem; sequence adds ordered stages and connectors. */
    flow?: 'row' | 'column' | 'grid' | 'sequence';
    /** Columns at the wide end of the `grid` flow. Halves at 62rem, stacks at 42rem. */
    columns?: 2 | 3 | 4 | 5;
    /** The gap between the top-level blocks, and the tighter one inside them. */
    density?: 'compact' | 'default' | 'comfortable';
    /** The ground under the diagram. `muted` frames it; `plain` lets the page through. */
    tone?: 'plain' | 'muted';
    /** Accessible name for the figure when it carries no `title`. */
    ariaLabel?: string;
    /** The top-level blocks, in reading order. */
    children?: Snippet;
  }

  let {
    title,
    caption,
    flow = 'row',
    columns = 3,
    density = 'default',
    tone = 'plain',
    ariaLabel,
    class: className,
    children,
    ...rest
  }: Props = $props();

  const named = $derived(Boolean(title || caption));
</script>

<figure
  class={[
    'helia-block-diagram',
    'not-content',
    tone !== 'plain' && `helia-block-diagram--${tone}`,
    density !== 'default' && `helia-layout--${density}`,
    className,
  ]}
  aria-label={named ? undefined : ariaLabel}
  {...rest}
>
  {#if named}
    <figcaption class="helia-block-diagram__caption">
      {#if title}<Eyebrow as="span">{title}</Eyebrow>{/if}
      {#if caption}<span class="helia-block-diagram__note">{caption}</span>{/if}
    </figcaption>
  {/if}
  <svelte:element
    this={flow === 'sequence' ? 'ol' : 'ul'}
    class={[
      'helia-block-set',
      `helia-block-set--${flow}`,
      flow === 'grid' && `helia-block-set--cols-${columns}`,
    ]}
  >
    {@render children?.()}
  </svelte:element>
</figure>
