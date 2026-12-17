<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  Generative artwork for a card that has no real image: oversized blurred
  forms, or a sparse field of planes, orbits and wires.

  The accent arrives as a CSS custom property rather than a prop, so the
  component never learns a brand or product vocabulary:

      <Media treatment="color-field" style="--accent: var(--helia-accent-purple)" />

  The artwork carries no information, so it is hidden from assistive
  technology.
-->
<script lang="ts" module>
  type Treatment = 'color-field' | 'graphite' | 'slate' | 'wire';

  /* Each form is a shared shape plus its placement, or placement alone. */
  const TREATMENTS: Record<Treatment, string[][]> = {
    'color-field': [
      ['field-one'],
      ['field-two'],
      ['field-three'],
      ['field-four'],
    ],
    graphite: [
      ['orbit', 'orbit-one'],
      ['orbit', 'orbit-two'],
      ['orbit', 'orbit-three'],
      ['orbit-core'],
    ],
    slate: [
      ['plane', 'plane-one'],
      ['plane', 'plane-two'],
      ['plane', 'plane-three'],
      ['plane-rule'],
    ],
    wire: [
      ['wire', 'wire-horizontal'],
      ['wire', 'wire-vertical'],
      ['wire', 'wire-diagonal'],
      ['node', 'node-one'],
      ['node', 'node-two'],
      ['node', 'node-three'],
    ],
  };
</script>

<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** Which artwork the surface draws. */
    treatment?: Treatment;
    /** Aspect ratio. Omit inside a `CardMedia`, which owns the frame. */
    ratio?: '16/9' | '4/3' | '1/1';
  }

  let {
    treatment = 'color-field',
    ratio,
    class: className,
    ...rest
  }: Props = $props();
</script>

<div
  class={[
    'helia-media',
    `helia-media--${treatment}`,
    ratio && `helia-media--${ratio.replace('/', '-')}`,
    className,
  ]}
  aria-hidden="true"
  {...rest}
>
  {#each TREATMENTS[treatment] as modifiers, i (i)}
    <span
      class={[
        'helia-media__form',
        ...modifiers.map((m) => `helia-media__form--${m}`),
      ]}
    ></span>
  {/each}
</div>
