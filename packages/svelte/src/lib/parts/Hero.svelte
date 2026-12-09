<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The top of a landing page: what the thing is, in one headline, with the ways
  in under it and the evidence beside it.

  The headline is the children rather than a prop because the word that
  carries the product accent has to be marked in the markup. Wrap it in `<em>`:
  the hero draws that word in `--helia-product-accent` and takes the slant off,
  so the emphasis is the color.

  `summary` is a string or a snippet. A string renders as the paragraph it
  reads as; a snippet renders in a `div`, because a lede written as markup can
  carry block content and a paragraph inside a paragraph is closed by the
  parser rather than nested.

  `contrast` is the inked card a product landing opens on. `plain` is the same
  layout with no ground. The side column renders only when `aside` or `media`
  is given; below 62rem it stacks under the lede.

  The headline step is `--helia-hero-headline`. The recipe itself is
  `.helia-hero` in `recipes.css`.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import Badge from './Badge.svelte';
  import Eyebrow from './Eyebrow.svelte';

  interface Props extends HTMLAttributes<HTMLElement> {
    /** The ground. `contrast` is the inked card, `plain` the same layout with nothing behind it. */
    variant?: 'plain' | 'contrast';
    /** Centers a standalone headline and its actions. */
    align?: 'start' | 'center';
    /** Compact uses the page heading scale; section uses the smaller section heading scale. */
    size?: 'default' | 'compact' | 'section';
    /** The label above the headline, rendered in an `Eyebrow` with the accent dot. */
    eyebrow?: string;
    /** Decorative product mark replacing the eyebrow accent dot. */
    eyebrowIcon?: string;
    /** Product identity uses the landing brand scale; labels keep compact eyebrow type. */
    eyebrowStyle?: 'label' | 'brand';
    /** The claim under the headline: one sentence, or a snippet for a lede with bold or inline code. */
    summary?: string | Snippet;
    /** Neutral emphasis and filled primary action, without changing semantic colors elsewhere. */
    palette?: 'product' | 'neutral';
    /** A short standing label under the headline, rendered as an accent `Badge`. */
    badge?: string;
    /** Heading level for the headline. A page's own hero is the `h1`; a section hero is not. */
    titleAs?: 'h1' | 'h2';
    /** Element to render. A hero that opens the page should stay a `section`. */
    as?: 'section' | 'div';
    /** The ways in, usually `Button`s. The `primary` one is drawn as the accent outline. */
    actions?: Snippet;
    /** A framed panel at the top of the side column: a grid of `StatCard`s, a short list of figures. */
    aside?: Snippet;
    /** The rest of the side column: a `CodeBlock`, a diagram, artwork. */
    media?: Snippet;
    /** The headline. Wrap the word that takes the product accent in `<em>`. */
    children?: Snippet;
  }

  let {
    variant = 'plain',
    palette = 'product',
    align = 'start',
    size = 'default',
    eyebrow,
    eyebrowIcon,
    eyebrowStyle = 'label',
    summary,
    badge,
    titleAs = 'h1',
    as = 'section',
    actions,
    aside,
    media,
    class: className,
    children,
    ...rest
  }: Props = $props();
</script>

<svelte:element
  this={as}
  class={[
    'helia-hero',
    'not-content',
    palette === 'neutral' && 'helia-hero--neutral',
    align === 'center' && 'helia-hero--center',
    size !== 'default' && `helia-hero--${size}`,
    variant !== 'plain' && `helia-hero--${variant}`,
    className,
  ]}
  {...rest}
>
  <div class="helia-hero__lede">
    {#if eyebrow}
      <Eyebrow
        class={[
          'helia-hero__eyebrow',
          eyebrowStyle === 'brand' && 'helia-hero__brand',
          eyebrowIcon && 'helia-hero__eyebrow--icon',
        ]}
      >
        {#if eyebrowIcon}
          <img
            class="helia-hero__icon"
            src={eyebrowIcon}
            alt=""
            width="28"
            height="28"
          />
        {/if}
        {eyebrow}
      </Eyebrow>
    {/if}
    <svelte:element this={titleAs} class="helia-hero__headline">
      {@render children?.()}
    </svelte:element>
    {#if badge}
      <Badge class="helia-hero__badge" tone="accent" size="md">{badge}</Badge>
    {/if}
    {#if typeof summary === 'function'}
      <div class="helia-hero__summary">{@render summary()}</div>
    {:else if summary}
      <p class="helia-hero__summary">{summary}</p>
    {/if}
    {#if actions}
      <div class="helia-hero__actions">{@render actions()}</div>
    {/if}
  </div>
  {#if aside || media}
    <div class="helia-hero__side">
      {#if aside}<div class="helia-hero__aside">{@render aside()}</div>{/if}
      {#if media}<div class="helia-hero__media">{@render media()}</div>{/if}
    </div>
  {/if}
</svelte:element>
