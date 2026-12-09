<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  One panel of a Starlight-compatible `Tabs`. The label itself is listed on
  the parent (see `Tabs.svelte`); here it only names the panel when the item
  is rendered outside a set.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { getTabsContext } from './tabs-context.js';

  interface Props {
    label: string;
    /** Accepted for Starlight compatibility; the port draws no tab icons. */
    icon?: string;
    children?: Snippet;
  }

  const { label, children }: Props = $props();

  // svelte-ignore state_referenced_locally -- a missing label is an authoring error, checked once
  if (!label) throw new Error('Missing prop `label` on `<TabItem>` component.');

  const tabs = getTabsContext();
  const index = tabs?.claim() ?? 0;
</script>

{#if tabs}
  <div
    id={`tab-panel-${tabs.id}-${index}`}
    aria-labelledby={`tab-${tabs.id}-${index}`}
    role="tabpanel"
    hidden={tabs.selected !== index}
  >
    {@render children?.()}
  </div>
{:else}
  {@render children?.()}
{/if}
