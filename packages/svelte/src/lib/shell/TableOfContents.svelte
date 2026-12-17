<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!-- @component Starlight's "On this page" list, with the heading being read marked (MIT). -->
<script lang="ts">
  import TableOfContentsList from './TableOfContentsList.svelte';
  import { trackHeadings } from './toc-tracker.ts';
  import type { Toc } from './toc.ts';

  let { toc }: { toc: Toc } = $props();

  let root: HTMLElement;
  let current = $state<string>();

  $effect(() => trackHeadings(root, toc, (slug) => (current = slug)));
</script>

<starlight-toc
  bind:this={root}
  data-min-h={toc.minHeadingLevel}
  data-max-h={toc.maxHeadingLevel}
>
  <nav aria-labelledby="starlight__on-this-page">
    <h2 id="starlight__on-this-page">On this page</h2>
    <TableOfContentsList toc={toc.items} {current} />
  </nav>
</starlight-toc>
