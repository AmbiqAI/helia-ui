<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The module tree of a reference, as nested lists of links.

  The same data drives a site's sidebar and an in-page index of submodules, so
  this renders the tree and nothing else: no collapse state, no icons, no
  current-page highlight beyond `aria-current`. A sidebar that needs disclosure
  gets it from the site's own navigation, which is the thing that knows how
  much room it has.

  The tree recurses through a snippet rather than flattening, because nesting
  is the one fact a module tree carries and a flat list with indentation says
  it to sighted readers only. (The Astro part recursed into itself with a
  `depth` prop; a snippet keeps the recursion out of the public props.)
-->
<script lang="ts" module>
  export interface RefNavItem {
    /** What the entry is called. Usually the last segment of a module path. */
    label: string;
    /** Where it goes. An entry with no link is a grouping label. */
    href?: string;
    /** Submodules. */
    items?: readonly RefNavItem[];
  }
</script>

<script lang="ts">
  interface Props {
    /** The tree, in the order the reference publishes it. */
    items: readonly RefNavItem[];
    /** Accessible name for the navigation, for example "API reference". */
    label?: string;
    /** The `href` of the page being viewed, marked with `aria-current="page"`. */
    current?: string;
    /** Forwarded to the outermost element. */
    class?: string;
  }

  const { items, label, current, class: className }: Props = $props();
</script>

{#snippet list(entries: readonly RefNavItem[])}
  <ul class="helia-ref-nav__list">
    {#each entries as item, index (index)}
      <li>
        {#if item.href}
          <a
            class="helia-focus-ring"
            href={item.href}
            aria-current={item.href === current ? 'page' : undefined}
          >
            {item.label}
          </a>
        {:else}
          <span class="helia-ref-nav__group">{item.label}</span>
        {/if}
        {#if item.items && item.items.length > 0}
          <div>{@render list(item.items)}</div>
        {/if}
      </li>
    {/each}
  </ul>
{/snippet}

<nav class={['helia-ref-nav', className]} aria-label={label}>
  {@render list(items)}
</nav>

<style>
  .helia-ref-nav {
    font-size: var(--helia-text-small);
  }

  .helia-ref-nav__list {
    display: grid;
    gap: var(--helia-space-1);
    list-style: none;
    margin: 0;
    padding: 0;
  }

  /* Every level but the first is stepped in, which is what makes the nesting
     legible at a glance in a column this narrow. The nested levels are this
     file's own snippet, so they carry its scope and need no `:global`. */
  li > div > .helia-ref-nav__list {
    border-left: 1px solid var(--sl-color-hairline);
    margin-top: var(--helia-space-1);
    padding-left: var(--helia-space-3);
  }

  .helia-ref-nav li {
    margin: 0;
    min-width: 0;
  }

  .helia-ref-nav a {
    color: var(--sl-color-gray-2);
    display: block;
    overflow-wrap: anywhere;
    text-decoration: none;
  }

  .helia-ref-nav a:hover {
    color: var(--sl-color-white);
  }

  .helia-ref-nav a[aria-current='page'] {
    color: var(--sl-color-text-accent);
    font-weight: var(--helia-weight-medium);
  }

  .helia-ref-nav__group {
    color: var(--sl-color-gray-3);
    display: block;
    font-size: var(--helia-text-meta);
    letter-spacing: var(--helia-tracking-caps);
    text-transform: uppercase;
  }
</style>
