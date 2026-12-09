<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  Starlight's page frame: the fixed header, the sidebar pane (a popover below
  50rem, a column above it), and the main frame (MIT).
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';

  interface Props {
    hasSidebar: boolean;
    header?: Snippet;
    sidebar?: Snippet;
    children?: Snippet;
  }

  let { hasSidebar, header, sidebar, children }: Props = $props();

  let pane = $state<HTMLElement>();

  /* The pane is a popover only on narrow screens; above 50em it is part of the
     page. Keyboard focus is held in the header and pane while it is open. */
  onMount(() => {
    const desktop = matchMedia('(min-width: 50em)');
    const reset = () => {
      if (pane) pane.popover = desktop.matches ? null : 'auto';
    };
    reset();
    desktop.addEventListener('change', reset);
    return () => desktop.removeEventListener('change', reset);
  });

  $effect(() => {
    if (!pane) return;
    const desktop = matchMedia('(min-width: 50em)');
    pane.popover = desktop.matches ? null : 'auto';
  });

  function trapFocus(event: Event) {
    const open = (event as ToggleEvent).newState === 'open';
    document
      .querySelectorAll<HTMLElement>('.main-frame, .sl-skip-link')
      .forEach((el) => {
        el.toggleAttribute('inert', open);
      });
  }
</script>

<div class="page sl-flex">
  <header class="header">{@render header?.()}</header>
  {#if hasSidebar}
    <nav class="sidebar print:hidden" aria-label="Main">
      <sl-sidebar-pane
        bind:this={pane}
        popover=""
        id="starlight__sidebar"
        class="sidebar-pane"
        ontoggle={trapFocus}
      >
        <div class="sidebar-content sl-flex">{@render sidebar?.()}</div>
      </sl-sidebar-pane>
    </nav>
  {/if}
  <div class="main-frame">{@render children?.()}</div>
</div>

<style>
  @layer starlight.core {
    .page {
      flex-direction: column;
      min-height: 100vh;
    }

    .header {
      z-index: var(--sl-z-index-navbar);
      position: fixed;
      inset-inline-start: 0;
      inset-block-start: 0;
      width: 100%;
      height: var(--sl-nav-height);
      border-bottom: 1px solid var(--sl-color-hairline-shade);
      padding: var(--sl-nav-pad-y) var(--sl-nav-pad-x);
      padding-inline-end: var(--sl-nav-pad-x);
      background-color: var(--sl-color-bg-nav);
    }

    :global([data-has-sidebar]) .header {
      padding-inline-end: calc(
        var(--sl-nav-gap) + var(--sl-nav-pad-x) + var(--sl-menu-button-size)
      );
    }

    .sidebar-pane {
      /* By default, user agents apply some opinionated styles to popovers, which we don’t want. */
      border: unset;
      padding: unset;
      height: unset;
      color: unset;

      position: fixed;
      z-index: var(--sl-z-index-menu);
      inset-block: var(--sl-nav-height) 0;
      inset-inline-start: 0;
      width: 100%;
      background-color: var(--sl-color-black);
      overflow-y: auto;
      scrollbar-gutter: stable;
    }

    .sidebar-content {
      height: 100%;
      min-height: max-content;
      padding: 1rem var(--sl-sidebar-pad-x) 0;
      flex-direction: column;
      gap: 1rem;
    }

    @media (min-width: 50rem) {
      .sidebar-content::after {
        content: '';
        padding-bottom: 1px;
      }
    }

    .main-frame {
      padding-top: calc(var(--sl-nav-height) + var(--sl-mobile-toc-height));
      padding-inline-start: var(--sl-content-inline-start);
    }

    @media (min-width: 50rem) {
      :global([data-has-sidebar]) .header {
        padding-inline-end: var(--sl-nav-pad-x);
      }
      .sidebar-pane {
        /* Make the sidebar visible on larger screens instead of deferring to popover state. */
        display: block;
        width: var(--sl-sidebar-width);
        background-color: var(--sl-color-bg-sidebar);
        border-inline-end: 1px solid var(--sl-color-hairline-shade);
      }
    }
  }
</style>
