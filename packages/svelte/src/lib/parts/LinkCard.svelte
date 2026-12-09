<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A whole card that is one link: a title, a line about it, and a cue that
  moves when the card is under the pointer.

  The link lives on the title and the recipe stretches it over the card, which
  is why the card itself is not an anchor. The cue sits inside that link so it
  is part of the same hit area, and it is hidden from assistive technology:
  the title already says where the card goes.

  `tone="ink"` is the inked tile: the ground goes dark in both themes and the
  title, which is the link, takes the accent. One of them in a set.

  The mark and the metadata line are `CardHeader`'s, passed straight through.

  The Astro part reads its rendered description back as text for the
  rendition. A snippet cannot be read back at render time, so a line passed
  only as children leaves the sidecar empty, and the build's discoverability
  pass fills it from the prerendered card (see `fill-sidecars.ts`).
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { linkItem } from '@ambiqai/helia-ui-core/rendition';
  import Card, { type CardDensity, type CardTone } from './Card.svelte';
  import CardContent from './CardContent.svelte';
  import CardHeader from './CardHeader.svelte';
  import Rendition from './Rendition.svelte';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
    /** Where the card goes. */
    href: string;
    /** The link text, and the card's accessible name. */
    title: string;
    /** Heading level. Pick the one the page outline needs. */
    titleAs?: 'h2' | 'h3' | 'h4';
    /** The label above the title. */
    eyebrow?: string;
    /** One line of metadata under the title, such as a date or a source. */
    meta?: string;
    /** What stands in for the card's edge and fill. `ink` takes the accent on the title. */
    tone?: CardTone;
    /** Moves the padding step the parts default to. */
    density?: CardDensity;
    /** Adds the hover lift. */
    lift?: boolean;
    /** The line under the title as plain text: an alternative to children that also feeds the rendition. */
    description?: string;
    /** A glyph for the tonal disc before the title, usually an `Icon`. */
    icon?: Snippet;
    /** The line of description under the title. */
    children?: Snippet;
  }

  let {
    href,
    title,
    titleAs = 'h3',
    eyebrow,
    meta,
    description,
    icon,
    class: className,
    children,
    ...rest
  }: Props = $props();
</script>

{#snippet metaLine()}{meta}{/snippet}

<Card interactive class={['helia-link-card', className]} {...rest}>
  <CardHeader
    {titleAs}
    {href}
    {eyebrow}
    rendition={false}
    {icon}
    meta={meta ? metaLine : undefined}
  >
    <span class="title">
      {title}
      <span class="helia-motion-cue" aria-hidden="true">→</span>
    </span>
  </CardHeader>
  {#if children || description}
    <CardContent>
      {#if children}{@render children()}{:else}{description}{/if}
    </CardContent>
  {/if}
  <Rendition
    kind="link-card"
    markdown={children && description === undefined
      ? ''
      : linkItem(title, href, description)}
  />
</Card>

<style>
  .title {
    align-items: baseline;
    display: inline-flex;
    gap: var(--helia-space-2);
  }
</style>
