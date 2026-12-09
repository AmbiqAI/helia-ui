<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A markdown callout directive (`:::note`, `:::tip[Label]`, ...) drawn as the
  package `Callout`. `@mdsvex/plugin-callouts` owns the directive names and
  gives the kind and its default title; this replaces the plugin's own
  component so a markdown callout and a `<Callout>` are the same markup.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { CalloutTone } from '@ambiqai/helia-ui-core/callout-tones';
  import Callout from '../parts/Callout.svelte';

  interface Props {
    kind?: string;
    title?: string;
    label?: Snippet;
    children?: Snippet;
  }

  let { kind = 'note', title = 'Note', label, children }: Props = $props();

  /*
   * Starlight's names, which the helia pages are written in: `caution` is the
   * warning tone and `danger` the critical one. The plugin's `important` and
   * `warning` keep their own tones.
   */
  const TONES: Record<string, CalloutTone> = {
    note: 'note',
    tip: 'tip',
    important: 'important',
    warning: 'warning',
    caution: 'warning',
    danger: 'critical',
  };
</script>

<Callout tone={TONES[kind] ?? 'note'} title={label ?? title}>
  {@render children?.()}
</Callout>
