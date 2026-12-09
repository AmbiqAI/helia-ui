<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The card rail: a scroll-snapping track of whatever cards the consumer passes
  in, with one tab per card and previous/next controls.

  The rail never sees the cards' data. Tabs are labels in child order, and the
  controller matches a tab to a card by position among the track's children,
  so a card can be any element the consumer likes.

  The variant sizes the cards through `--carousel-card-basis` and softens their
  artwork through `--helia-field-blur`, both inherited by the cards.

  Once the cards overflow, the rail rests one give in from either end rather
  than on its scroll boundary, because Safari starts a back or forward swipe
  the moment a horizontal gesture begins on a scroller that cannot move that
  way. See `carousel-controller.ts`.
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { mountCarousel } from './carousel-controller.js';

  interface Props {
    /** One label per card, in the order the cards are passed. */
    tabs: readonly string[];
    /**
     * `feature` is the large-media default used by the demos and catalog pages.
     * `compact` is the text-forward variant: a short media band above eyebrow,
     * title, description, and date, all inside a single bordered card.
     */
    variant?: 'feature' | 'compact';
    /** The cards, in the same order as `tabs`. */
    children?: Snippet;
  }

  const { tabs, variant = 'feature', children }: Props = $props();

  let root: HTMLElement;
  onMount(() => mountCarousel(root));
</script>

<showcase-carousel
  bind:this={root}
  class="not-content"
  role="region"
  aria-label="Card carousel"
  data-variant={variant === 'compact' ? 'compact' : undefined}
>
  <div class="carousel-header">
    <div class="slide-tabs" role="group" aria-label="Choose a showcase">
      {#each tabs as label, index (index)}
        <button
          type="button"
          data-slide-index={index}
          aria-pressed={index === 0 ? 'true' : 'false'}
        >
          {label}
        </button>
      {/each}
    </div>
    <div class="controls">
      <button type="button" data-previous disabled>
        <span aria-hidden="true">←</span> Previous
      </button>
      <button type="button" data-next>
        Next <span class="helia-motion-cue" aria-hidden="true">→</span>
      </button>
    </div>
  </div>

  <!-- The track is a scroll container, so it is a tab stop: without one the
       only way to reach the cards past the first is a pointer, whenever the
       cards themselves carry nothing focusable. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    class="track helia-focus-ring helia-focus-ring--inset"
    data-carousel-track
    tabindex="0"
  >
    {@render children?.()}
  </div>
</showcase-carousel>

<style>
  showcase-carousel {
    --carousel-control-height: 2.25rem;

    display: block;
  }

  .carousel-header {
    align-items: center;
    display: flex;
    gap: var(--helia-space-4);
    justify-content: space-between;
    margin-bottom: var(--helia-space-3);
    min-height: var(--carousel-control-height);
  }

  .slide-tabs {
    align-items: center;
    display: flex;
    flex: 1 1 auto;
    flex-wrap: nowrap;
    gap: var(--helia-space-2);
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .slide-tabs::-webkit-scrollbar {
    display: none;
  }

  .slide-tabs button {
    align-items: center;
    appearance: none;
    background: var(--sl-color-gray-6);
    border: 1px solid transparent;
    border-radius: var(--helia-radius-pill);
    box-sizing: border-box;
    color: var(--sl-color-gray-2);
    cursor: pointer;
    display: inline-flex;
    flex: 0 0 auto;
    font: inherit;
    font-size: var(--helia-text-label);
    height: var(--carousel-control-height);
    justify-content: center;
    line-height: 1;
    margin: 0;
    padding: 0 var(--helia-space-3);
    transition:
      background-color var(--helia-motion-fast) var(--helia-ease-out),
      border-color var(--helia-motion-fast) var(--helia-ease-out),
      color var(--helia-motion-fast) var(--helia-ease-out);
    white-space: nowrap;
  }

  .slide-tabs button[aria-pressed='true'] {
    background: var(--sl-color-white);
    border-color: var(--sl-color-white);
    color: var(--sl-color-black);
  }

  .controls {
    align-items: center;
    display: flex;
    flex: 0 0 auto;
    gap: var(--helia-space-1);
    min-height: var(--carousel-control-height);
    white-space: nowrap;
  }

  .slide-tabs,
  .controls {
    margin: 0;
  }

  .controls button {
    align-items: center;
    appearance: none;
    background: transparent;
    border: 1px solid transparent;
    border-radius: var(--helia-radius-sm);
    box-sizing: border-box;
    color: var(--sl-color-gray-2);
    cursor: pointer;
    display: flex;
    font: inherit;
    font-size: var(--helia-text-caption);
    gap: var(--helia-space-1);
    height: var(--carousel-control-height);
    line-height: 1;
    margin: 0;
    padding: 0 var(--helia-space-2);
    transition:
      background-color var(--helia-motion-fast) var(--helia-ease-out),
      color var(--helia-motion-fast) var(--helia-ease-out);
    white-space: nowrap;
  }

  .controls button:hover:not(:disabled) {
    background: var(--sl-color-bg-nav);
    color: var(--sl-color-white);
  }

  .controls button:disabled {
    color: var(--sl-color-gray-4);
    cursor: default;
  }

  .track {
    --carousel-card-basis: min(72%, 44rem);
    --carousel-give: var(--helia-space-6);

    display: flex;
    gap: var(--helia-space-3);
    overflow-x: auto;
    overscroll-behavior-inline: contain;
    padding-bottom: var(--helia-space-3);
    scroll-snap-type: inline mandatory;
    scrollbar-width: none;
    touch-action: pan-x;
  }

  /*
   * The give at either end, present only while the script has found the
   * cards overflowing. Neither spacer is a snap area, so the rail cannot
   * come to rest on a boundary: the first card snaps to the left edge and the
   * last card to the right, and what lies beyond each is the room a gesture
   * rubber-bands into.
   */
  /* `data-give` is set by the controller, never by the template, so the
     attribute is global to keep Svelte from pruning the rule as unused. */
  .track:global([data-give])::before,
  .track:global([data-give])::after {
    content: '';
    flex: 0 0 var(--carousel-give);
  }

  /*
   * The rail sizes what it is handed. The cards are slotted, so they carry the
   * consuming page's scope rather than this one and the selector has to leave
   * the component scope to reach them; without this every consumer re-declares
   * the rail's own geometry on its own card.
   */
  /* style-lint: allow global -- slotted children cannot be reached from the component scope */
  .track > :global(*) {
    flex: 0 0 var(--carousel-card-basis);
    scroll-snap-align: start;
  }

  .track::-webkit-scrollbar {
    display: none;
  }

  /*
   * Compact variant: cards about a third of the width, so three read at once on
   * a desktop viewport while the track still scrolls, and a softer blur to suit
   * the shorter media band.
   */
  showcase-carousel[data-variant='compact'] .track {
    --carousel-card-basis: min(100%, 21rem);
    --helia-field-blur: clamp(2rem, 4vw, 3.5rem);
  }

  @media (width < 42rem) {
    .carousel-header {
      align-items: start;
      flex-direction: column;
    }

    .controls {
      align-self: flex-end;
    }

    .track {
      --carousel-card-basis: 88%;
    }

    showcase-carousel[data-variant='compact'] .track {
      --carousel-card-basis: 100%;
    }
  }
</style>
