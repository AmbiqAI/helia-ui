<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  Starlight's narrow-width table of contents: a bar under the header naming
  the section being read, opening onto the list (MIT).
-->
<script lang="ts">
  import ShellIcon from './ShellIcon.svelte';
  import TableOfContentsList from './TableOfContentsList.svelte';
  import { trackHeadings } from './toc-tracker.ts';
  import { flattenToc, type Toc } from './toc.ts';

  let { toc }: { toc: Toc } = $props();

  let root: HTMLElement;
  let details: HTMLDetailsElement;
  let current = $state<string>();
  const label = $derived(
    flattenToc(toc.items).find((item) => item.slug === current)?.text ?? '',
  );

  $effect(() => trackHeadings(root, toc, (slug) => (current = slug)));

  function close() {
    details.open = false;
  }

  function onWindowClick(event: MouseEvent) {
    if (!details.contains(event.target as Node)) close();
  }

  function onWindowKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && details.open) {
      const hasFocus = details.contains(document.activeElement);
      close();
      if (hasFocus) details.querySelector('summary')?.focus();
    }
  }
</script>

<svelte:window onclick={onWindowClick} onkeydown={onWindowKeydown} />

<mobile-starlight-toc
  bind:this={root}
  data-min-h={toc.minHeadingLevel}
  data-max-h={toc.maxHeadingLevel}
>
  <nav aria-labelledby="starlight__on-this-page--mobile">
    <details bind:this={details} id="starlight__mobile-toc">
      <summary id="starlight__on-this-page--mobile" class="sl-flex">
        <span class="toggle sl-flex">
          On this page
          <ShellIcon name="right-caret" class="caret" size="1rem" />
        </span>
        <span class="display-current">{label}</span>
      </summary>
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div
        class="dropdown"
        onclick={(e) => (e.target as Element).closest('a') && close()}
      >
        <TableOfContentsList toc={toc.items} isMobile {current} />
      </div>
    </details>
  </nav>
</mobile-starlight-toc>

<style>
  @layer starlight.core {
    nav {
      position: fixed;
      z-index: var(--sl-z-index-toc);
      top: calc(var(--sl-nav-height) - 1px);
      inset-inline: 0;
      border-top: 1px solid var(--sl-color-gray-5);
      background-color: var(--sl-color-bg-nav);
    }
    @media (min-width: 50rem) {
      nav {
        inset-inline-start: var(--sl-content-inline-start, 0);
      }
    }

    summary {
      gap: 0.5rem;
      align-items: center;
      height: var(--sl-mobile-toc-height);
      border-bottom: 1px solid var(--sl-color-hairline-shade);
      padding: 0.5rem 1rem;
      font-size: var(--sl-text-xs);
      outline-offset: var(--sl-outline-offset-inside);
    }
    summary::marker,
    summary::-webkit-details-marker {
      display: none;
    }

    .toggle {
      flex-shrink: 0;
      gap: 1rem;
      align-items: center;
      justify-content: space-between;
      border: 1px solid var(--sl-color-gray-5);
      border-radius: 0.5rem;
      padding-block: 0.5rem;
      padding-inline-start: 0.75rem;
      padding-inline-end: 0.5rem;
      line-height: 1;
      background-color: var(--sl-color-black);
      user-select: none;
      cursor: pointer;
    }
    details[open] .toggle {
      color: var(--sl-color-white);
      border-color: var(--sl-color-accent);
    }
    details .toggle:hover {
      color: var(--sl-color-white);
      border-color: var(--sl-color-gray-2);
    }

    :global([dir='rtl']) :global(.caret) {
      transform: rotateZ(180deg);
    }
    details[open] :global(.caret) {
      transform: rotateZ(90deg);
    }

    .display-current {
      white-space: nowrap;
      text-overflow: ellipsis;
      overflow: hidden;
      color: var(--sl-color-white);
    }

    .dropdown {
      --border-top: 1px;
      margin-top: calc(-1 * var(--border-top));
      border: var(--border-top) solid var(--sl-color-gray-6);
      border-top-color: var(--sl-color-hairline-shade);
      max-height: calc(
        85vh - var(--sl-nav-height) - var(--sl-mobile-toc-height)
      );
      overflow-y: auto;
      background-color: var(--sl-color-black);
      box-shadow: var(--sl-shadow-md);
      overscroll-behavior: contain;
    }
  }
</style>
