<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!-- @component Starlight's "Last updated" line. -->
<script lang="ts">
  let { date }: { date?: Date } = $props();
</script>

{#if date}
  <p>
    Last updated:
    <time datetime={date.toISOString()}>
      {date.toLocaleDateString('en', { dateStyle: 'medium', timeZone: 'UTC' })}
    </time>
  </p>
{/if}
