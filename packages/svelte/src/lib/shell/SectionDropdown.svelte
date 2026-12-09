<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The narrow-width section switcher in helia's top bar: a disclosure naming
  the current section, opening onto every section (and the Dev Hub). Closes on
  a link, a click or focus outside, Escape, and above the bar's collapse point.
-->
<script lang="ts">
  import { onMount } from 'svelte';

  interface Link {
    label: string;
    href: string;
    external?: boolean;
  }

  let { links, current }: { links: readonly Link[]; current?: Link } = $props();

  let menu: HTMLDetailsElement;

  function close(focus = false) {
    if (!menu?.open) return;
    menu.open = false;
    if (focus) menu.querySelector('summary')?.focus();
  }

  function onDocumentClick(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    if (!menu.contains(event.target) || event.target.closest('a')) close();
  }

  function onDocumentFocusin(event: FocusEvent) {
    if (event.target instanceof Element && !menu.contains(event.target))
      close();
  }

  onMount(() => {
    const wide = matchMedia('(min-width: 62rem)');
    const onChange = () => close();
    wide.addEventListener('change', onChange);
    return () => wide.removeEventListener('change', onChange);
  });
</script>

<svelte:document
  onclick={onDocumentClick}
  onfocusin={onDocumentFocusin}
  onkeydown={(event) => event.key === 'Escape' && close(true)}
/>

<details
  bind:this={menu}
  class="helia-section-dropdown"
  data-helia-section-dropdown
>
  <summary
    aria-label={`Current section: ${current?.label ?? 'Sections'}. Choose section`}
  >
    <span>{current?.label ?? 'Sections'}</span>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m7 10 5 5 5-5"></path>
    </svg>
  </summary>
  <nav aria-label="Choose section">
    {#each links as link (link.href)}
      <a href={link.href} aria-current={link === current ? 'page' : undefined}>
        <span>{link.label}</span>
        {#if link.external}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 17 17 7M7 7h10v10" />
          </svg>
        {/if}
      </a>
    {/each}
  </nav>
</details>
