<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!-- @component Starlight's narrow-width menu footer: social links and the theme menu (MIT). -->
<script lang="ts">
  import SocialIcons from './SocialIcons.svelte';
  import ThemeMenu from './ThemeMenu.svelte';
  import type { ShellIconName } from './icons.ts';

  let {
    social = [],
  }: { social?: { label: string; href: string; icon: ShellIconName }[] } =
    $props();
</script>

<div class="mobile-preferences sl-flex">
  <div class="social-icons"><SocialIcons links={social} /></div>
  <ThemeMenu />
</div>

<style>
  @layer starlight.core {
    .social-icons {
      display: flex;
      margin-inline-end: auto;
      gap: 1rem;
      align-items: center;
      padding-block: 1rem;
    }
    .social-icons:empty {
      display: none;
    }
    .mobile-preferences {
      justify-content: space-between;
      flex-wrap: wrap;
      border-top: 1px solid var(--sl-color-gray-6);
      column-gap: 1rem;
      padding: 0.5rem 0;
    }
  }
</style>
