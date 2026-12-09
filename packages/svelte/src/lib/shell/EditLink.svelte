<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!-- @component Starlight's "Edit page" link. -->
<script lang="ts">
  import ShellIcon from './ShellIcon.svelte';

  let { href }: { href?: string } = $props();
</script>

{#if href}
  <a {href} class="sl-flex print:hidden">
    <ShellIcon name="pencil" size="1.2em" />Edit page
  </a>
{/if}

<style>
  @layer starlight.core {
    a {
      gap: 0.5rem;
      align-items: center;
      text-decoration: none;
      color: var(--sl-color-gray-3);
    }
    a:hover {
      color: var(--sl-color-white);
    }
  }
</style>
