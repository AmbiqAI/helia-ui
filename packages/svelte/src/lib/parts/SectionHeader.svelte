<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The heading of a page section: an optional label, the title, an optional
  line under it, and an optional link to the fuller view.

  Everything is a prop rather than a snippet because the header is a fixed
  arrangement: the trailing link sits on the baseline of the title block,
  which only works if the header knows both. The title defaults to an `<h2>`.
-->
<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import Eyebrow from './Eyebrow.svelte';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
    /** The uppercase label above the title. */
    eyebrow?: string;
    /** The section's heading. Required. */
    title: string;
    /** Heading level for the title. */
    titleAs?: 'h2' | 'h3' | 'h4';
    /** One line about the section, under the title. */
    description?: string;
    /** Where the trailing link goes. Without it, no link renders. */
    href?: string;
    /** The trailing link's text. Ignored without `href`. */
    linkLabel?: string;
  }

  let {
    eyebrow,
    title,
    titleAs = 'h2',
    description,
    href,
    linkLabel = 'View all',
    class: className,
    ...rest
  }: Props = $props();
</script>

<header class={['section-header', className]} {...rest}>
  <div class="text">
    {#if eyebrow}<Eyebrow>{eyebrow}</Eyebrow>{/if}
    <svelte:element this={titleAs} class="title">{title}</svelte:element>
    {#if description}<p class="description">{description}</p>{/if}
  </div>
  {#if href}
    <a {href}>
      {linkLabel} <span class="helia-motion-cue" aria-hidden="true">→</span>
    </a>
  {/if}
</header>

<style>
  .section-header {
    align-items: end;
    display: flex;
    gap: var(--helia-space-6);
    justify-content: space-between;
    margin: calc(var(--helia-space-6) + var(--helia-space-5)) 0
      var(--helia-space-4);
  }

  /* The label is the `Eyebrow` part's and carries no margin of its own, so the
     step between the three lines is the column's gap rather than a rule this
     header has to reach into the part to write. */
  .text {
    display: grid;
    gap: var(--helia-space-2);
  }

  .title {
    font-size: var(--helia-text-section);
    margin: 0;
  }

  .description {
    color: var(--sl-color-gray-2);
    margin: 0;
    max-width: 42rem;
  }

  a {
    flex: none;
    font-size: var(--helia-text-small);
    font-weight: var(--helia-weight-semibold);
    text-decoration: none;
  }

  @media (width < 42rem) {
    .section-header {
      align-items: start;
      flex-direction: column;
      gap: var(--helia-space-3);
    }
  }
</style>
