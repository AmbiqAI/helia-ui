<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A single figure with its label, and an optional change beside it.

  It is a composition of the card parts rather than a card of its own: every
  tone, density and media modifier reaches it, because they are passed
  straight through to `Card`.

  The number is the child, so it can carry a unit, a `<span>`, or markup the
  composition wants. The delta is a `Badge`, and the tone is the caller's:
  this component has no idea whether up is good.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import Badge, { type BadgeTone } from './Badge.svelte';
  import Card, { type CardDensity, type CardTone } from './Card.svelte';
  import CardContent from './CardContent.svelte';
  import Eyebrow from './Eyebrow.svelte';

  interface Props extends HTMLAttributes<HTMLElement> {
    /** What the figure counts. Rendered as the eyebrow above it. */
    label: string;
    /** The change beside the figure. Omit it and no badge renders. */
    delta?: string;
    /** Which way the change reads. The component does not decide. */
    deltaTone?: BadgeTone;
    /** What stands in for the card's edge and fill. */
    tone?: CardTone;
    /** Moves the padding step the parts default to. */
    density?: CardDensity;
    /** Adds the hover lift. */
    lift?: boolean;
    /** Adds the hover shift and the focus-visible ring. */
    interactive?: boolean;
    /** A `Sparkline` under the figure, showing how it got there. */
    sparkline?: Snippet;
    /** The figure itself, with whatever unit or markup it needs. */
    children?: Snippet;
  }

  let {
    label,
    delta,
    deltaTone = 'neutral',
    sparkline,
    class: className,
    children,
    ...rest
  }: Props = $props();
</script>

<Card class={['helia-stat-card', className]} {...rest}>
  <CardContent>
    <Eyebrow>{label}</Eyebrow>
    <p class="value">
      {@render children?.()}
      {#if delta !== undefined}
        <Badge tone={deltaTone} size="sm">{delta}</Badge>
      {/if}
    </p>
    {#if sparkline}
      <div class="spark">{@render sparkline()}</div>
    {/if}
  </CardContent>
</Card>

<style>
  .spark {
    /* Under the figure and hard against it: the trend is the same reading as
       the number, not a second one. */
    margin-top: var(--helia-space-2);
  }

  .value {
    align-items: baseline;
    color: var(--helia-ink-primary);
    display: flex;
    flex-wrap: wrap;
    /* A hook rather than a fixed step: the figure stands alone at the heading
       size, and drops to the subhead where a row of them is a card's body. */
    font-size: var(--helia-stat-size, var(--helia-text-heading));
    font-weight: var(--helia-weight-strong);
    gap: var(--helia-space-2);
    line-height: var(--helia-leading-tight);
    margin: var(--helia-space-2) 0 0;
  }
</style>
