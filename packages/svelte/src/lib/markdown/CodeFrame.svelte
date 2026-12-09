<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A fenced code block, replaced by the Expressive Code frame the plugin in
  `plugin.ts` rendered for it at build time. The frame is HTML the plugin
  keeps in the page's plugin data, keyed by `frame`: an attribute cannot carry
  it, since mdsvex writes attributes into Svelte markup where its braces would
  read as expressions.
-->
<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import type { PluginDataContext } from 'mdsvex';
  import { PLUGIN_NAME } from './data.ts';

  interface Props {
    /** The key of the rendered frame in the plugin data. */
    frame?: number;
    /** What mdsvex rendered itself, kept for a fence the plugin left alone. */
    children?: Snippet;
  }

  let { frame, children }: Props = $props();

  const data = getContext<PluginDataContext | undefined>(
    Symbol.for('mdsvex.plugin_data'),
  );
  const html = $derived(
    frame === undefined
      ? undefined
      : (data?.current?.[PLUGIN_NAME] as Record<string, string> | undefined)?.[
          `frame:${frame}`
        ],
  );
</script>

{#if html}{@html html}{:else}<pre dir="ltr">{@render children?.()}</pre>{/if}
