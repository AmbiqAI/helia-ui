<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A read-only label on the `Chip` recipe, tinted by an advisory tone.

  The tones are semantic, not a status vocabulary: a consumer maps its own
  statuses onto a tone. `secondary` is the site's second accent rather than a
  meaning. The label is required: the dot only repeats the tone, so a badge
  with nothing to say renders nothing at all rather than an empty pill.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  /**
   * The advisory tone vocabulary. Every part that tints a reading rather than
   * a surface takes this one union, so a consumer that maps its statuses onto
   * a tone maps them once and the mapping reaches `Badge`, `StatCard` and
   * `BigNumber` alike.
   */
  export type BadgeTone =
    | 'neutral'
    | 'info'
    | 'success'
    | 'warning'
    | 'danger'
    | 'accent'
    | 'secondary';

  export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    /** The advisory tint. `neutral` and `accent` reuse the chip tones; the rest are tinted. */
    tone?: BadgeTone;
    /** Leading status dot, drawn in the badge ink. Decorative. */
    dot?: boolean;
    /** `sm` is the in-content metadata size, `md` the standalone one. */
    size?: 'sm' | 'md';
    /** The label. Required: without it the badge renders nothing. */
    children?: Snippet;
  }
</script>

<script lang="ts">
  import Chip from './Chip.svelte';

  let {
    tone = 'neutral',
    dot = false,
    size = 'sm',
    class: className,
    children,
    ...rest
  }: BadgeProps = $props();

  const tinted = $derived(tone !== 'neutral' && tone !== 'accent');
</script>

{#if children}
  <Chip
    tone={tone === 'accent' ? 'accent' : 'static'}
    {size}
    class={['helia-badge', tinted && `helia-badge--${tone}`, className]}
    {...rest}
  >
    {#if dot}<span class="helia-badge__dot" aria-hidden="true"></span>{/if}
    {@render children()}
  </Chip>
{/if}
