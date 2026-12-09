<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The product top bar: the site name at the top-left, the sections beside it,
  search and the theme menu at the end. The rules are in starlight.css, with
  the rest of the frame's skins.

  The narrow-width button opens the sidebar pane through the same state the
  pane's popover keeps, and `starlight.css` carries the
  `data-mobile-menu-expanded` rules it drives.
-->
<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { onMount } from 'svelte';
  import type { HeaderOptions } from './config.ts';
  import { regularTitlePrefix } from '@ambiqai/helia-ui-core/header-title';
  import {
    matchSection,
    type HeliaSectionLink,
  } from '@ambiqai/helia-ui-core/sections';
  import Search from './Search.svelte';
  import SectionDropdown from './SectionDropdown.svelte';
  import ThemeMenu from './ThemeMenu.svelte';

  interface Props {
    header: HeaderOptions & { title: string };
    hub: { label: string; href: string } | null;
    sections: HeliaSectionLink[];
    pathname: string;
    base: string;
    titleHref: string;
    hasSidebar: boolean;
  }

  let { header, hub, sections, pathname, base, titleHref, hasSidebar }: Props =
    $props();

  const links = $derived(header.links ?? []);
  const prefix = $derived(
    regularTitlePrefix(header.title, header.titleRegularPrefix),
  );
  const activeSection = $derived(matchSection(sections, pathname, base || '/'));
  const mobileLinks = $derived(activeSection ? sections : links);
  const showSidebarToggle = $derived(
    hasSidebar && activeSection?.sidebar !== false,
  );
  const dropdownLinks = $derived(
    hub
      ? [...mobileLinks, { ...hub, label: 'HELIA AI DEV Hub', external: true }]
      : mobileLinks,
  );
  /* A prefix rather than an equality, so a link stays current on every page under it. */
  const current = $derived(matchSection(links, pathname, base || '/'));

  const EXPANDED = 'data-mobile-menu-expanded';
  let toggle = $state<HTMLButtonElement>();

  function setExpanded(expanded: boolean) {
    const pane = document.getElementById('starlight__sidebar');
    if (
      pane?.hasAttribute('popover') &&
      pane.matches(':popover-open') !== expanded
    ) {
      pane.togglePopover(expanded);
    }
    document.body.toggleAttribute(EXPANDED, expanded);
    document
      .querySelectorAll<HTMLElement>('.main-frame, .sl-skip-link')
      .forEach((element) => element.toggleAttribute('inert', expanded));
    toggle?.setAttribute('aria-expanded', String(expanded));
  }

  function onDocumentClick(event: MouseEvent) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('[data-helia-sidebar-toggle]')) {
      setExpanded(!document.body.hasAttribute(EXPANDED));
      return;
    }
    /* A link in the pane navigates under the overlay, so closing is what
       leaves the page it goes to readable. */
    if (target.closest('#starlight__sidebar a')) setExpanded(false);
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !document.body.hasAttribute(EXPANDED)) return;
    setExpanded(false);
    toggle?.focus();
  }

  onMount(() => {
    const onToggle = (event: Event) => {
      if (
        !(event.target instanceof HTMLElement) ||
        event.target.id !== 'starlight__sidebar'
      )
        return;
      setExpanded((event as ToggleEvent).newState === 'open');
    };
    document.addEventListener('toggle', onToggle, true);
    /* Above the collapse point the pane is part of the page and the button is
       gone, so an open overlay would have nothing left to close it. */
    const wide = matchMedia('(min-width: 62rem)');
    const onWide = () => setExpanded(false);
    wide.addEventListener('change', onWide);
    return () => {
      document.removeEventListener('toggle', onToggle, true);
      wide.removeEventListener('change', onWide);
    };
  });

  afterNavigate(({ from }) => {
    if (from) setExpanded(false);
  });
</script>

<svelte:document onclick={onDocumentClick} onkeydown={onKeydown} />

<div
  class="helia-site-header"
  data-helia-hub-in-dropdown={hub && mobileLinks.length > 0 ? '' : undefined}
>
  {#if showSidebarToggle}
    <button
      bind:this={toggle}
      class="helia-site-header__toggle"
      type="button"
      aria-label="Open navigation"
      aria-controls="starlight__sidebar"
      aria-expanded="false"
      data-helia-sidebar-toggle
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
    </button>
  {/if}

  <a class="helia-site-header__title" href={titleHref}>
    {#if prefix}<span class="helia-site-header__prefix">
        {prefix}
      </span>{header.title.slice(prefix.length)}{:else}{header.title}{/if}
  </a>

  {#if links.length > 0}
    <nav class="helia-site-header__nav" aria-label="Primary">
      {#each links as link (link.href)}
        <a
          href={link.href}
          aria-current={link === current ? 'page' : undefined}
        >
          {link.label}
        </a>
      {/each}
    </nav>
  {/if}

  {#if mobileLinks.length > 0}
    <SectionDropdown links={dropdownLinks} current={activeSection ?? current} />
  {/if}

  <div class="helia-site-header__actions">
    {#if hub}
      <a class="helia-site-header__hub" href={hub.href} data-helia-hub-link>
        {hub.label}
      </a>
    {/if}
    {#if header.search !== false}
      <div class="helia-site-header__search"><Search {base} /></div>
    {/if}
    {#if header.themeToggle !== false}<ThemeMenu />{/if}
  </div>
</div>
