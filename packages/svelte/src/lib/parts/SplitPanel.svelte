<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A wide panel holding a short piece of writing beside the thing it describes:
  a quickstart, a release note, an API call with the call shown.

  The `code` region is what it exists for. A fenced block in prose is the
  page's width and the page's rhythm; a block in this panel is the answer to
  the sentence beside it, on the same ground, at whatever share of the width
  `ratio` gives it. `CodeBlock` and `CodeTabs` both fit, and so does anything
  else that owns its own frame.

  The panel takes the large radius and, on the two tinted grounds, no edge:
  the fill already separates it from the page. `plain` has no fill to do that
  work, so it keeps the hairline.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import Eyebrow from './Eyebrow.svelte';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
    /** The ground. `tinted` carries the accent at tint weight, `muted` the recessed fill, `plain` a hairline and no fill. */
    tone?: 'tinted' | 'muted' | 'plain';
    /** The share of the width the text column and the code column take at the wide end. */
    ratio?: '1:1' | '2:3' | '3:2';
    /** Inner padding. */
    density?: 'compact' | 'default' | 'comfortable';
    /** Heading level for the title. Pick the one the page outline needs. */
    titleAs?: 'h2' | 'h3' | 'h4';
    /** Element to render. A panel that is a section of the page should stay a `section`. */
    as?: 'section' | 'div' | 'aside';
    /** The label above the title, rendered in an `Eyebrow`. */
    eyebrow?: string | Snippet;
    /** The heading's text. The panel renders the heading element itself, so keep it phrasing. */
    title?: string | Snippet;
    /** The line or two under the title. */
    body?: Snippet;
    /** The controls under the body, usually `Button`s. */
    actions?: Snippet;
    /** The block beside the text: a `CodeBlock`, a `CodeTabs`, or anything that frames itself. */
    code?: Snippet;
  }

  let {
    tone = 'tinted',
    ratio = '1:1',
    density = 'default',
    titleAs = 'h2',
    as = 'section',
    eyebrow,
    title,
    body,
    actions,
    code,
    class: className,
    ...rest
  }: Props = $props();
</script>

{#snippet text(
  value: string | Snippet,
)}{#if typeof value === 'function'}{@render value()}{:else}{value}{/if}{/snippet}

<svelte:element
  this={as}
  class={[
    'helia-split-panel',
    'not-content',
    tone !== 'tinted' && `helia-split-panel--${tone}`,
    ratio !== '1:1' && `helia-split-panel--${ratio.replace(':', '-')}`,
    density !== 'default' && `helia-split-panel--${density}`,
    className,
  ]}
  {...rest}
>
  <div class="helia-split-panel__text">
    {#if eyebrow !== undefined}<Eyebrow>{@render text(eyebrow)}</Eyebrow>{/if}
    {#if title !== undefined}
      <svelte:element this={titleAs} class="helia-split-panel__title">
        {@render text(title)}
      </svelte:element>
    {/if}
    {#if body}<div class="helia-split-panel__body">{@render body()}</div>{/if}
    {#if actions}<div class="helia-split-panel__actions">
        {@render actions()}
      </div>{/if}
  </div>
  {#if code}<div class="helia-split-panel__code">{@render code()}</div>{/if}
</svelte:element>
