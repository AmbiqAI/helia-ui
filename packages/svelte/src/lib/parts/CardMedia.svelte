<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The media region of a card: a fixed-ratio frame around whatever the consumer
  puts in it, an `<img>`, a `<Media>`, an inline SVG, a video poster.

  The component never picks the media. It owns the ratio and the fit, so cards
  in a row line up whatever each one shows. The fit reaches the media at any
  depth, so a `<picture>` or an `<img>` inside a link fills the frame too.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** Aspect ratio of the frame. */
    ratio?: '16/9' | '4/3' | '1/1';
    /** How the media fills the frame. */
    fit?: 'cover' | 'contain';
    /** The media. */
    children?: Snippet;
  }

  let {
    ratio = '16/9',
    fit = 'cover',
    class: className,
    children,
    ...rest
  }: Props = $props();
</script>

<div
  class={[
    'helia-card-media',
    `helia-card-media--${ratio.replace('/', '-')}`,
    `helia-card-media--${fit}`,
    className,
  ]}
  {...rest}
>
  {@render children?.()}
</div>
