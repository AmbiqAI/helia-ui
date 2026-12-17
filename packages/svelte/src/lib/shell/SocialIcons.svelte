<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!-- @component Starlight's social links row (MIT). -->
<script lang="ts">
  import ShellIcon from './ShellIcon.svelte';
  import type { ShellIconName } from './icons.ts';

  let {
    links = [],
  }: { links?: { label: string; href: string; icon: ShellIconName }[] } =
    $props();
</script>

{#each links as link (link.href)}
  <a href={link.href} rel="me" class="sl-flex">
    <span class="sr-only">{link.label}</span>
    <ShellIcon name={link.icon} />
  </a>
{/each}

<style>
  @layer starlight.core {
    a {
      color: var(--sl-color-text-accent);
      padding: 0.5em;
      margin: -0.5em;
    }
    a:hover {
      color: var(--sl-color-white);
    }
  }
</style>
