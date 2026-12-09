<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The title block of a card: an optional eyebrow, the title, optional
  metadata under it, and an optional trailing action.

  Every region is a snippet, so the header never has to know what the metadata
  means or what the action does. A header with no title renders none, so a
  header used for metadata alone leaves no empty heading in the outline.

  `href` makes the title the card's link, stretched over the whole card by the
  recipe. It lives here rather than on `Card` because an anchor around the card
  would swallow the links and buttons the other parts carry.

  The title holds the card-title step and the regions are one space step apart.
  A composition that needs other values sets `--helia-card-title-size`,
  `--helia-card-title-leading` or `--helia-card-header-gap` on the header or above
  it.

  The leading mark is how a card stands up without artwork: an `icon` for a
  tonal disc, or `step` for the numeral one an ordered flow needs. They are the
  same disc, so a row mixing the two lines up; a header handed both keeps the
  icon, because two marks in one corner is neither.

  The Astro part reads its rendered title back as text for the rendition
  sidecar. A Svelte snippet cannot be read back at render time, so the sidecar
  states the title given as the `label` string; a title passed only as children
  leaves it empty, and the build's discoverability pass fills it from the
  prerendered title (`fill-sidecars.ts`). It is written either way, because
  the count of sidecars is what anchors each one to its source.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { linkItem } from '@ambiqai/helia-ui-core/rendition';
  import Eyebrow from './Eyebrow.svelte';
  import Rendition from './Rendition.svelte';
  import type { PaddingStep } from './Surface.svelte';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** Heading level for the title. Pick the one the page outline needs. */
    titleAs?: 'h2' | 'h3' | 'h4';
    /** Inner padding, named by spacing step. `card` follows the density dial; `none` leaves the part to own its gaps. */
    padding?: PaddingStep;
    /** Links the title, and stretches that link over the whole card. */
    href?: string;
    /** The label above the title: text, or a snippet for markup text cannot carry. */
    eyebrow?: string | Snippet;
    /** The position in an ordered flow, rendered as a numeral in the leading disc. */
    step?: number | string;
    /** `display` takes the title and eyebrow up a step, for a card standing in for a hero. */
    scale?: 'default' | 'display';
    /**
     * Whether the header states the card's line for the page's markdown
     * rendition. Set it false in a part that wraps this one and states the whole
     * card itself, the way `LinkCard` does.
     */
    rendition?: boolean;
    /** The title as plain text: an alternative to children that also feeds the rendition. */
    label?: string;
    /** A glyph for the tonal disc before the title, usually an `Icon`. */
    icon?: Snippet;
    /** Metadata under the title, such as a date or an author. */
    meta?: Snippet;
    /** A trailing control, aligned to the top right of the header. */
    action?: Snippet;
    /** The title. Omit it (and `label`) and no heading is rendered. */
    children?: Snippet;
  }

  let {
    titleAs = 'h3',
    padding = 'card',
    href,
    eyebrow,
    step,
    scale = 'default',
    rendition = true,
    label,
    icon,
    meta,
    action,
    class: className,
    children,
    ...rest
  }: Props = $props();

  const stated = $derived(label?.trim() ?? '');
</script>

{#snippet title()}{#if children}{@render children()}{:else}{label}{/if}{/snippet}

<div
  class={[
    'helia-card-header',
    scale === 'display' && 'helia-card-header--display',
    padding !== 'none' && `helia-surface--pad-${padding}`,
    className,
  ]}
  {...rest}
>
  {#if icon}
    <span class="helia-card-mark helia-card-mark--icon">{@render icon()}</span>
  {:else if step !== undefined}
    <span class="helia-card-mark helia-card-mark--text">{step}</span>
  {/if}
  <div class="helia-card-header__text">
    {#if eyebrow !== undefined}
      <Eyebrow>
        {#if typeof eyebrow === 'function'}{@render eyebrow()}{:else}{eyebrow}{/if}
      </Eyebrow>
    {/if}
    {#if children || label !== undefined}
      <svelte:element this={titleAs} class="helia-card-header__title">
        {#if href}<a class="helia-card-header__link" {href}>
            {@render title()}
          </a>{:else}{@render title()}{/if}
      </svelte:element>
    {/if}
    {#if meta}
      <div class="helia-card-header__meta">{@render meta()}</div>
    {/if}
  </div>
  {#if action}
    <div class="helia-card-header__action">{@render action()}</div>
  {/if}
  {#if href !== undefined && rendition}
    <Rendition
      kind="card"
      markdown={stated === '' ? '' : linkItem(stated, href)}
    />
  {/if}
</div>
