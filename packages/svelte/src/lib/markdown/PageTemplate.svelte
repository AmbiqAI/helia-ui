<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The mdsvex template for Starlight's `template` frontmatter key. Starlight
  reads `template: splash` to drop the sidebar and the table of contents;
  mdsvex reads the same key to pick a wrapping component. The shell already
  draws the frame from the page's metadata, so the wrapper adds nothing.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children }: { children?: Snippet } = $props();
</script>

{@render children?.()}
