<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!-- @component Starlight's previous and next page links. -->
<script lang="ts">
  import ShellIcon from './ShellIcon.svelte';
  import type { PageLink } from './navigation.ts';

  let { prev, next }: { prev?: PageLink; next?: PageLink } = $props();
</script>

<div class="pagination-links print:hidden" dir="ltr">
  {#if prev}
    <a href={prev.href} rel="prev">
      <ShellIcon name="left-arrow" size="1.5rem" />
      <span>Previous<br /><span class="link-title">{prev.label}</span></span>
    </a>
  {/if}
  {#if next}
    <a href={next.href} rel="next">
      <ShellIcon name="right-arrow" size="1.5rem" />
      <span>Next<br /><span class="link-title">{next.label}</span></span>
    </a>
  {/if}
</div>

<style>
  @layer starlight.core {
    .pagination-links {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
      gap: 1rem;
    }

    a {
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: 0.5rem;
      width: 100%;
      flex-basis: calc(50% - 0.5rem);
      flex-grow: 1;
      border: 1px solid var(--sl-color-gray-5);
      border-radius: 0.5rem;
      padding: 1rem;
      text-decoration: none;
      color: var(--sl-color-gray-2);
      box-shadow: var(--sl-shadow-md);
      overflow-wrap: anywhere;
    }
    [rel='next'] {
      justify-content: end;
      text-align: end;
      flex-direction: row-reverse;
    }
    a:hover {
      border-color: var(--sl-color-gray-2);
    }

    .link-title {
      color: var(--sl-color-white);
      font-size: var(--sl-text-2xl);
      line-height: var(--sl-line-height-headings);
    }

    a :global(svg) {
      flex-shrink: 0;
    }
  }
</style>
