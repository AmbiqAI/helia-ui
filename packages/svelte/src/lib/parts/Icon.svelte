<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A named icon from Font Awesome's free solid set.

  `Callout` and `AccordionGroup` reach for their own icon definitions because
  the icon is part of what they mean. This part is for a page that needs an
  icon inline, by name, the way MkDocs Material's `:material-*:` shortcodes
  did.

  `text` is the second form: a glyph and the word it belongs to as one unit, so
  the space between them and their alignment are the part's to set.
-->
<script lang="ts" module>
  import {
    findIconDefinition,
    icon as renderIcon,
    library,
  } from '@fortawesome/fontawesome-svg-core';
  import type { IconName } from '@fortawesome/fontawesome-svg-core';
  import { fas } from '@fortawesome/free-solid-svg-icons';

  library.add(fas);

  export type { IconName };

  /** The SVG markup for a solid icon, or a thrown error naming the bad name. */
  export function iconMarkup(name: IconName): string {
    const definition = findIconDefinition({ prefix: 'fas', iconName: name });
    if (!definition) {
      throw new Error(
        `Icon: "${name}" is not in @fortawesome/free-solid-svg-icons. Names are kebab case, e.g. "gauge-high".`,
      );
    }
    return renderIcon(definition).html.join('');
  }
</script>

<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLSpanElement> {
    /** Font Awesome solid name in kebab case, e.g. `gauge-high`. */
    name: IconName;
    /**
     * Accessible name. Omit it for decoration next to text that already says
     * the same thing; supply it when the icon is the only thing carrying the
     * meaning. `text` is already that name, so the two are not combined.
     */
    label?: string;
    /** The word the glyph belongs to, drawn after it. */
    text?: string;
    /**
     * A step on the type scale for the glyph and, in the `text` form, for the
     * word with it. Left off, the icon is `1em` of whatever it sits in.
     */
    size?: 'sm' | 'md' | 'lg';
  }

  let { name, label, text, size, class: className, ...rest }: Props = $props();

  const markup = $derived(iconMarkup(name));
  const sizing = $derived(size && `helia-icon--${size}`);
  const a11y = $derived(
    label
      ? { role: 'img', 'aria-label': label }
      : { 'aria-hidden': 'true' as const },
  );
</script>

{#if text === undefined}
  <span class={['helia-icon', sizing, className]} {...a11y} {...rest}>
    {@html markup}
  </span>
{:else}
  <span class={['helia-icon', 'helia-icon--pair', sizing, className]} {...rest}>
    <span class="helia-icon__glyph" aria-hidden="true">{@html markup}</span>
    <span class="helia-icon__text">{text}</span>
  </span>
{/if}

<style>
  .helia-icon {
    display: inline-block;
    /* Holds the glyph's size when the icon is an item in a row that has run
       out of width. */
    flex-shrink: 0;
    /* Font Awesome's own inline metric. `--helia-icon-shift` is for a column
       that aligns on the baseline instead; `.helia-card-list__marker` is the
       one. */
    vertical-align: var(--helia-icon-shift, -0.125em);
  }

  /* The pair is a control rather than a paragraph: its line box is the glyph's
     own height, which is what centers the two on each other at every step. */
  .helia-icon--pair {
    align-items: center;
    display: inline-flex;
    gap: var(--helia-space-2);
    line-height: 1;
  }

  .helia-icon__glyph {
    display: block;
    flex-shrink: 0;
  }

  .helia-icon--sm {
    font-size: var(--helia-text-small);
  }

  .helia-icon--md {
    font-size: var(--helia-text-body);
  }

  .helia-icon--lg {
    font-size: var(--helia-text-lead);
  }

  /* Sized and colored by the text it sits in. Block, so the box is the
     glyph's square and carries no descender space under it. */
  .helia-icon :global(svg) {
    display: block;
    fill: currentColor;
    height: 1em;
    width: 1em;
  }
</style>
