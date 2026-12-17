<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  Starlight's `<Tabs>`, ported so content written for it renders the same
  markup and styles here.

  Starlight reads the labels back out of its rendered panels. A Svelte parent
  renders its tab list before its children run, so the labels are a prop
  instead: the content converter lifts them out of the `TabItem`s, and a
  hand-written set states them once on the parent.

  `syncKey` keeps the Starlight behavior: every set on the page with the same
  key switches together, and the choice is remembered in `localStorage`.
-->
<script lang="ts" module>
  const STORAGE_PREFIX = 'starlight-synced-tabs__';

  /* Sets that share a key, page-wide, so one click moves all of them. */
  const synced = new Map<string, Set<(label: string) => void>>();
</script>

<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { setTabsContext } from './tabs-context.js';

  interface Props {
    /** One label per `TabItem`, in order. */
    labels: readonly string[];
    syncKey?: string;
    children?: Snippet;
  }

  const { labels, syncKey, children }: Props = $props();

  const id = $props.id();
  let selected = $state(0);
  let next = 0;
  let root: HTMLElement;
  const tabEls = $state<HTMLAnchorElement[]>([]);

  setTabsContext({
    id,
    get selected() {
      return selected;
    },
    claim: () => next++,
  });

  function show(label: string) {
    const index = labels.indexOf(label);
    if (index !== -1) selected = index;
  }

  function switchTab(index: number) {
    if (!labels[index]) return;
    /* Hold the set where it is on screen: the new panel can be a different
       height, and without this a synced set above would shift the page. */
    const before = root.getBoundingClientRect().top;
    selected = index;
    tabEls[index]?.focus();
    if (syncKey) {
      const label = labels[index];
      for (const receiver of synced.get(syncKey) ?? []) receiver(label);
      try {
        localStorage.setItem(STORAGE_PREFIX + syncKey, label);
      } catch {
        /* Storage blocked: the sets still switch together on this page. */
      }
    }
    window.scrollTo({
      top: window.scrollY + (root.getBoundingClientRect().top - before),
      behavior: 'instant',
    });
  }

  function onKeydown(event: KeyboardEvent, index: number) {
    const target =
      event.key === 'ArrowLeft'
        ? index - 1
        : event.key === 'ArrowRight'
          ? index + 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? labels.length - 1
              : null;
    if (target === null || !labels[target]) return;
    event.preventDefault();
    switchTab(target);
  }

  onMount(() => {
    if (!syncKey) return;
    try {
      const saved = localStorage.getItem(STORAGE_PREFIX + syncKey);
      if (saved) show(saved);
    } catch {
      /* Storage blocked: keep the first tab. */
    }
    const set = synced.get(syncKey) ?? new Set();
    set.add(show);
    synced.set(syncKey, set);
    return () => set.delete(show);
  });
</script>

<starlight-tabs bind:this={root} data-sync-key={syncKey}>
  <div class="tablist-wrapper not-content">
    <ul role="tablist">
      {#each labels as label, index (index)}
        <li role="presentation" class="tab">
          <a
            bind:this={tabEls[index]}
            role="tab"
            href={`#tab-panel-${id}-${index}`}
            id={`tab-${id}-${index}`}
            aria-selected={selected === index ? 'true' : 'false'}
            tabindex={selected === index ? 0 : -1}
            onclick={(event) => {
              event.preventDefault();
              if (selected !== index) switchTab(index);
            }}
            onkeydown={(event) => onKeydown(event, index)}
          >
            {label}
          </a>
        </li>
      {/each}
    </ul>
  </div>
  {@render children?.()}
</starlight-tabs>

<style>
  @layer starlight.components {
    starlight-tabs {
      display: block;
    }

    .tablist-wrapper {
      overflow-x: auto;
    }

    [role='tablist'] {
      display: flex;
      list-style: none;
      border-bottom: 2px solid var(--sl-color-gray-5);
      padding: 0;
    }

    .tab {
      display: flex;
    }
    .tab > [role='tab'] {
      --sl-tab-color-border: var(--sl-color-gray-5);
      display: flex;
      align-items: center;
      gap: 0.5rem;
      line-height: var(--sl-line-height-headings);
      padding: 0.275rem 1.25rem;
      text-decoration: none;
      box-shadow: 0 2px 0 var(--sl-tab-color-border);
      color: var(--sl-color-gray-3);
      outline-offset: var(--sl-outline-offset-inside);
      overflow-wrap: initial;
    }
    .tab [role='tab'][aria-selected='true'] {
      --sl-tab-color-border: var(--sl-color-text-accent);
      color: var(--sl-color-white);
      font-weight: 600;
    }

    .tablist-wrapper ~ :global([role='tabpanel']) {
      margin-top: 1rem;
    }
  }
</style>
