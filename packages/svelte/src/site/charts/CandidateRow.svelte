<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  The row a charting candidate's three charts sit in, each in the same card,
  so what is left to compare between rows is the library.

  Documentation furniture, not a part.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    library: string;
    children: Snippet;
  }

  const { library, children }: Props = $props();
</script>

<div data-chart-library={library} class="candidate-row not-content">
  {@render children()}
</div>

<style>
  .candidate-row {
    display: grid;
    gap: var(--helia-space-3);
  }

  /* Each chart is its own card: the frame, padding and radius the cards page
     uses, and nothing a library could draw differently. */
  .candidate-row > :global(*) {
    background: var(--helia-surface-raised, var(--card));
    border: 1px solid var(--helia-hairline);
    border-radius: var(--helia-radius-lg);
    min-inline-size: 0;
    padding: var(--helia-space-4);
  }

  @media (min-width: 64rem) {
    .candidate-row {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
</style>
