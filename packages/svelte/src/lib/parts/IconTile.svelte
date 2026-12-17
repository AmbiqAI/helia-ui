<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A square frame around one glyph: the mark that lets a row, a card or a panel
  stand up without artwork.

  The same recipe as the card header's disc: `.helia-icon-tile` and
  `.helia-card-mark` share one definition in `recipes.css`. `--accent` is the
  per-instance dial: set it in a `style` attribute and the tint and the glyph
  follow it.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import Icon, { type IconName } from './Icon.svelte';

  interface Props extends HTMLAttributes<HTMLSpanElement> {
    /** Font Awesome solid name in kebab case. Omit it and the children carry the glyph. */
    name?: IconName;
    /** Accessible name for the glyph. */
    label?: string;
    /** The box, on the control-height scale. */
    size?: 'sm' | 'md' | 'lg';
    /** A hairline edge, the accent at tint weight, or the accent solid. */
    variant?: 'outlined' | 'tinted' | 'filled';
    /** The glyph, when `name` is not the way to reach it: an inline `<svg>`, a brand mark, a numeral. */
    children?: Snippet;
  }

  let {
    name,
    label,
    size = 'md',
    variant = 'tinted',
    class: className,
    children,
    ...rest
  }: Props = $props();
</script>

<span
  class={[
    'helia-icon-tile',
    size !== 'md' && `helia-icon-tile--${size}`,
    variant !== 'tinted' && `helia-icon-tile--${variant}`,
    className,
  ]}
  {...rest}
>
  {#if name}<Icon {name} {label} />{:else}{@render children?.()}{/if}
</span>
