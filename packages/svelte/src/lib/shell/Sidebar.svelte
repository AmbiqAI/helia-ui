<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The sidebar pane's contents: helia-ui's Sidebar override around Starlight's
  own (MIT).

  Without the header option, the narrow pane keeps section switching; a
  section with no pages of its own leaves a marker `starlight.css` keys the
  full-width layout on; the scoped tree sits under the section's name; and the
  Dev Hub link closes the pane. Starlight's open-state persistence is kept:
  a group the reader opened or closed stays that way across pages, for the
  session, on the same tree.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import MobileMenuFooter from './MobileMenuFooter.svelte';
  import SidebarSublist, { numberGroups } from './SidebarSublist.svelte';
  import type { ShellIconName } from './icons.ts';
  import type { RouteNav } from './navigation.ts';

  interface Props {
    nav: RouteNav;
    /** Whether the site has the helia header; without it the pane carries the sections. */
    hasHeader: boolean;
    hub?: { label: string; href: string } | null;
    social?: { label: string; href: string; icon: ShellIconName }[];
  }

  let { nav, hasHeader, hub, social = [] }: Props = $props();

  const STORAGE_KEY = 'sl-sidebar-state';
  let restored = $state<(boolean | undefined)[]>([]);
  let persist: HTMLElement;
  const numbering = $derived(numberGroups(nav.sidebar));

  function stored(): {
    hash?: string;
    open?: (boolean | undefined)[];
    scroll?: number;
  } {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function save(open: (boolean | undefined)[]) {
    try {
      const scroller = document.getElementById('starlight__sidebar');
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          hash: nav.hash,
          open,
          scroll: scroller?.scrollTop || 0,
        }),
      );
    } catch {
      /* progressive enhancement */
    }
  }

  /* Restored on wide screens only: below 50em the tree is inside a menu. */
  $effect(() => {
    const hash = nav.hash;
    if (!matchMedia('(min-width: 50em)').matches) {
      restored = [];
      return;
    }
    const state = stored();
    restored =
      state.hash === hash && Array.isArray(state.open) ? state.open : [];
  });

  onMount(() => {
    const state = stored();
    const scroller = document.getElementById('starlight__sidebar');
    if (
      scroller &&
      state.hash === nav.hash &&
      matchMedia('(min-width: 50em)').matches
    ) {
      scroller.scrollTop = state.scroll ?? 0;
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') save(restored);
    };
    addEventListener('visibilitychange', onVisibility);
    return () => removeEventListener('visibilitychange', onVisibility);
  });

  function onClick(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const details = event.target.closest('summary')?.closest('details');
    if (!details) return;
    const index = Number(details.dataset.sidebarGroup);
    if (Number.isNaN(index)) return;
    const next = [...restored];
    next[index] = !details.open;
    restored = next;
    save(next);
  }
</script>

{#if !hasHeader && nav.sectionNav && nav.sectionNav.length > 0}
  <div class="helia-sidebar-sections" data-helia-sidebar-sections>
    <SidebarSublist sublist={nav.sectionNav} />
  </div>
{/if}

{#if nav.section?.sidebar === false}
  <span
    class="helia-sidebar-marker"
    data-helia-sidebar-layout="mobile-only"
    aria-hidden="true"
  ></span>
{/if}

<div class="helia-sidebar-scoped" data-helia-sidebar-scoped>
  {#if nav.section}
    <p class="helia-sidebar-heading" data-helia-sidebar-heading>
      {nav.section.label}
    </p>
  {/if}

  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <sl-sidebar-state-persist
    bind:this={persist}
    data-hash={nav.hash}
    onclick={onClick}
  >
    <SidebarSublist sublist={nav.sidebar} {numbering} {restored} />
  </sl-sidebar-state-persist>

  <div class="md:sl-hidden">
    <MobileMenuFooter {social} />
  </div>
</div>

{#if hub}
  <a class="helia-sidebar-hub" href={hub.href} data-helia-hub-link>
    {hub.label}
  </a>
{/if}

<style>
  @layer starlight.core {
    sl-sidebar-state-persist {
      display: contents;
    }
  }
</style>
