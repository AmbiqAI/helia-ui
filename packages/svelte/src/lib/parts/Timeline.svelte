<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A dated list of grouped entries: releases, changes, or planned work.

  Groups are the unit the rail marks, so the shape is a list of lists rather
  than a flat list with repeated dates. The tone is per group and advisory:
  the component never derives it from a date or a status word.

  The two variants are the same data read two ways, which is why they are one
  component: `updates` looks back and `roadmap` looks forward.
-->
<script lang="ts" module>
  export type TimelineTone =
    'neutral' | 'blue' | 'cyan' | 'green' | 'orange' | 'purple';

  export interface TimelineItem {
    /** What happened. The link text when `href` is set. */
    title: string;
    /** One line of detail under the title. */
    description?: string;
    /** Where the entry goes. Without it the title is plain text. */
    href?: string;
    /** Trailing metadata, such as a version or an owner. */
    meta?: string;
  }

  export interface TimelineGroup {
    /** The group's marker text, usually a date or a milestone. */
    label: string;
    /** Machine-readable date for the label, as an HTML `datetime` value. */
    datetime?: string;
    /** Advisory tint for the group's marker. The caller decides what it means. */
    tone?: TimelineTone;
    /** The group's entries, in display order. */
    items: TimelineItem[];
  }
</script>

<script lang="ts">
  interface Props {
    /** The groups, in display order. */
    groups: TimelineGroup[];
    /** Heading above the rail. Omit it where the page already has one. */
    heading?: string;
    /** Text of the trailing link in the header. Needs `actionHref` to render. */
    actionLabel?: string;
    /** Where the trailing link goes. Needs `actionLabel` to render. */
    actionHref?: string;
    /** Accessible name for the rail. Defaults to `heading`, then to `Timeline`. */
    ariaLabel?: string;
    /** `updates` reads as history, `roadmap` as planned work. */
    variant?: 'updates' | 'roadmap';
  }

  let {
    groups,
    heading,
    actionLabel,
    actionHref,
    ariaLabel,
    variant = 'updates',
  }: Props = $props();
</script>

{#snippet arrow()}
  <svg
    aria-hidden="true"
    class="timeline-arrow helia-motion-cue"
    fill="none"
    viewBox="0 0 20 20"
  >
    <path d="M4 10h11m-4-4 4 4-4 4" />
  </svg>
{/snippet}

{#snippet copy(item: TimelineItem)}
  {#if item.meta}<span class="timeline-meta">{item.meta}</span>{/if}
  <h3>{item.title}</h3>
  {#if item.description}<p>{item.description}</p>{/if}
{/snippet}

<section
  class={['timeline', `timeline-${variant}`]}
  aria-label={ariaLabel ?? heading ?? 'Timeline'}
>
  {#if heading || (actionLabel && actionHref)}
    <header class="timeline-header">
      {#if heading}<h2>{heading}</h2>{/if}
      {#if actionLabel && actionHref}
        <a class="timeline-action helia-focus-ring" href={actionHref}>
          <span>{actionLabel}</span>
          {@render arrow()}
        </a>
      {/if}
    </header>
  {/if}

  <ol class="timeline-groups">
    {#each groups as group, index (index)}
      <li class={['timeline-group', `tone-${group.tone ?? 'neutral'}`]}>
        <div class="timeline-label">
          {#if group.datetime}<time datetime={group.datetime}>
              {group.label}
            </time>{:else}{group.label}{/if}
        </div>

        <div class="timeline-rail" aria-hidden="true">
          <span class="timeline-node"></span>
        </div>

        <div class="timeline-items">
          {#each group.items as item, itemIndex (itemIndex)}
            <article class="timeline-item">
              {#if item.href}
                <a class="timeline-item-link" href={item.href}>
                  <span class="timeline-copy">{@render copy(item)}</span>
                  {@render arrow()}
                </a>
              {:else}
                <div class="timeline-item-static">{@render copy(item)}</div>
              {/if}
            </article>
          {/each}
        </div>
      </li>
    {/each}
  </ol>
</section>

<style>
  /* style-lint: allow-file spacing -- catalog-only connector geometry, measured against the rail not the scale */
  .timeline {
    --timeline-tone: var(--helia-tone-neutral);
    margin-top: var(--helia-space-4);
  }

  .timeline-header {
    align-items: baseline;
    display: flex;
    gap: var(--helia-space-5);
    justify-content: space-between;
    margin-bottom: clamp(2rem, 6vw, 4.25rem);
  }

  .timeline-header h2 {
    font-size: var(--helia-text-page);
    font-weight: var(--helia-weight-medium);
    letter-spacing: var(--helia-tracking-page);
    line-height: 1;
    margin: 0;
  }

  .timeline-action {
    align-items: center;
    color: var(--sl-color-white);
    display: inline-flex;
    flex: 0 0 auto;
    font-size: var(--helia-text-body);
    font-weight: var(--helia-weight-semibold);
    gap: var(--helia-space-2);
    text-decoration: none;
  }

  .timeline-groups {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .timeline-group {
    display: grid;
    gap: 0 var(--helia-space-4);
    grid-template-columns: minmax(7.5rem, 10.5rem) 1.25rem minmax(0, 1fr);
    margin: 0;
    min-height: 8rem;
    padding: 0 0 clamp(2.75rem, 7vw, 5rem);
    position: relative;
  }

  .timeline-group:last-child {
    padding-bottom: 0;
  }

  /* The three columns are placed by the grid above, so a page sheet that steps
     non-first siblings apart would drop the rail and the items below their own
     label. See AmbiqAI/helia-ui#94. */
  .timeline-group > * {
    margin-block-start: 0;
  }

  .timeline-label {
    color: var(--sl-color-white);
    font-size: var(--helia-text-body);
    font-weight: var(--helia-weight-semibold);
    line-height: var(--helia-leading-heading);
    padding-top: var(--helia-space-px);
    text-align: end;
  }

  .timeline-rail {
    display: flex;
    justify-content: center;
    position: relative;
  }

  .timeline-rail::after {
    background: var(--sl-color-gray-5);
    content: '';
    inset: 0.85rem auto calc(-1 * clamp(2.75rem, 7vw, 5rem));
    position: absolute;
    width: 1px;
  }

  .timeline-group:last-child .timeline-rail::after {
    display: none;
  }

  .timeline-node {
    background: var(--timeline-tone);
    border: 0;
    border-radius: 50%;
    box-shadow: 0 0 0 0.25rem var(--sl-color-bg);
    height: 0.62rem;
    margin-top: var(--helia-space-1);
    position: relative;
    width: 0.62rem;
    z-index: var(--helia-layer-content);
  }

  .timeline-items {
    display: grid;
    gap: clamp(1.75rem, 4vw, 2.75rem);
    min-width: 0;
  }

  .timeline-item {
    margin: 0;
    min-width: 0;
  }

  .timeline-item-link,
  .timeline-item-static {
    color: inherit;
    display: grid;
    gap: var(--helia-space-4);
    grid-template-columns: minmax(0, 1fr) auto;
    text-decoration: none;
  }

  .timeline-item-static {
    display: block;
  }

  .timeline-copy {
    min-width: 0;
  }

  .timeline-meta {
    color: var(--timeline-tone);
    display: block;
    font-size: var(--helia-text-caption);
    font-weight: var(--helia-weight-strong);
    letter-spacing: var(--helia-tracking-caps);
    margin-bottom: var(--helia-space-2);
    text-transform: uppercase;
  }

  .timeline-item h3 {
    color: var(--sl-color-white);
    font-size: var(--helia-text-heading);
    font-weight: var(--helia-weight-medium);
    letter-spacing: var(--helia-tracking-heading);
    line-height: var(--helia-leading-heading);
    margin: 0;
  }

  .timeline-item p {
    color: var(--sl-color-gray-2);
    line-height: var(--helia-leading-body);
    margin: var(--helia-space-2) 0 0;
    max-width: 52rem;
  }

  .timeline-arrow {
    flex: 0 0 auto;
    height: 1.25rem;
    margin-top: var(--helia-space-px);
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 1.6;
    width: 1.25rem;
  }

  .timeline-item-link .timeline-arrow {
    color: var(--sl-color-gray-2);
  }

  .timeline-item-link:focus-visible,
  .tone-blue {
    --timeline-tone: var(--helia-tone-blue);
  }

  .tone-cyan {
    --timeline-tone: var(--helia-tone-cyan);
  }

  .tone-green {
    --timeline-tone: var(--helia-tone-green);
  }

  .tone-orange {
    --timeline-tone: var(--helia-tone-orange);
  }

  .tone-purple {
    --timeline-tone: var(--helia-tone-purple);
  }

  @media (width < 42rem) {
    .timeline-header {
      align-items: flex-start;
      flex-direction: column;
      margin-bottom: calc(var(--helia-space-6) + var(--helia-space-1));
    }

    .timeline-header h2 {
      /* style-lint: allow font-size -- bespoke compact ramp for the catalog-only timeline hero */
      font-size: clamp(2rem, 11vw, 2.8rem);
    }

    .timeline-group {
      gap: var(--helia-space-2) var(--helia-space-3);
      grid-template-columns: 1.1rem minmax(0, 1fr);
      min-height: 0;
      padding-bottom: calc(var(--helia-space-6) + var(--helia-space-3));
    }

    .timeline-label {
      grid-column: 2;
      grid-row: 1;
      padding: 0;
      text-align: start;
    }

    .timeline-rail {
      grid-column: 1;
      grid-row: 1 / span 2;
    }

    .timeline-rail::after {
      inset-block: var(--helia-space-3) -3.2rem;
    }

    .timeline-items {
      grid-column: 2;
      grid-row: 2;
    }

    .timeline-item-link,
    .timeline-item-static {
      gap: var(--helia-space-3);
    }
  }
</style>
