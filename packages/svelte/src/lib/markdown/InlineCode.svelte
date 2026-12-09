<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  Inline code with `dir="auto"`, as Starlight's RTL support marks it, so a code
  span in right-to-left prose keeps the direction of what it holds.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children }: { children?: Snippet } = $props();
</script>

<code dir="auto">{@render children?.()}</code>
