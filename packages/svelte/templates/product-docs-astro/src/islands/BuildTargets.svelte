<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  An island: Astro renders it on the server like any component, and the
  `client:` directive on the page that uses it hydrates it in the browser.
  A compound component (Tabs.Root, Tabs.List) cannot be used from an `.mdx`
  page directly, because a directive hydrates one component, so the island
  wraps it.
-->
<script lang="ts">
  import * as Tabs from '@ambiqai/helia-ui-svelte/ui/tabs';

  let { targets }: { targets: { label: string; command: string }[] } = $props();
</script>

<Tabs.Root value={targets[0]?.label}>
  <Tabs.List>
    {#each targets as target (target.label)}
      <Tabs.Trigger value={target.label}>{target.label}</Tabs.Trigger>
    {/each}
  </Tabs.List>
  {#each targets as target (target.label)}
    <Tabs.Content value={target.label}>
      <pre><code>{target.command}</code></pre>
    </Tabs.Content>
  {/each}
</Tabs.Root>
