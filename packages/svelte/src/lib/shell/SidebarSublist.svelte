<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  Starlight's sidebar tree (MIT). A group opens around the current page and
  otherwise as configured; once rendered, its open state is the reader's.
  `groupIndex` numbers the groups in document order, which is the key the
  persisted open state is stored under.
-->
<script lang="ts" module>
  import type { SidebarEntry } from './navigation.ts';
  import { flattenSidebar } from './navigation.ts';

  /** Numbers each group in document order, the order Starlight's restore points take. */
  export function numberGroups(
    entries: SidebarEntry[],
    start = 0,
  ): Map<SidebarEntry, number> {
    const map = new Map<SidebarEntry, number>();
    let next = start;
    const walk = (list: SidebarEntry[]) => {
      for (const entry of list) {
        if (entry.type !== 'group') continue;
        map.set(entry, next++);
        walk(entry.entries);
      }
    };
    walk(entries);
    return map;
  }
</script>

<script lang="ts">
  import Self from './SidebarSublist.svelte';
  import ShellIcon from './ShellIcon.svelte';

  interface Props {
    sublist: SidebarEntry[];
    nested?: boolean;
    /** Group numbering shared down the tree. */
    numbering?: Map<SidebarEntry, number>;
    /** Restored open states, by group number. */
    restored?: (boolean | undefined)[];
  }

  let { sublist, nested = false, numbering, restored = [] }: Props = $props();

  const numbers = $derived(numbering ?? numberGroups(sublist));

  function isOpen(entry: SidebarEntry & { type: 'group' }) {
    const index = numbers.get(entry);
    const stored = index === undefined ? undefined : restored[index];
    if (typeof stored === 'boolean') return stored;
    return (
      flattenSidebar(entry.entries).some((i) => i.isCurrent) || !entry.collapsed
    );
  }
</script>

<ul class={{ 'top-level': !nested }}>
  {#each sublist as entry, i (entry.type === 'link' ? entry.href : `group:${entry.label}:${i}`)}
    <li>
      {#if entry.type === 'link'}
        <a
          href={entry.href}
          aria-current={entry.isCurrent ? 'page' : undefined}
          {...entry.attrs}
          class={[{ large: !nested }, entry.attrs.class]}
        >
          <!-- No whitespace between the label and the badge, as Starlight's
               markup has none: a link's text is its label, nothing more. -->
          <span>{entry.label}</span>{#if entry.badge}<span
              class={[
                'sl-badge',
                entry.badge.variant ?? 'default',
                'small',
                entry.badge.class,
              ]}
            >
              {entry.badge.text}
            </span>{/if}
        </a>
      {:else}
        <details open={isOpen(entry)} data-sidebar-group={numbers.get(entry)}>
          <summary>
            <span class="group-label">
              <span class="large">{entry.label}</span>{#if entry.badge}<span
                  class={[
                    'sl-badge',
                    entry.badge.variant ?? 'default',
                    'small',
                    entry.badge.class,
                  ]}
                >
                  {entry.badge.text}
                </span>{/if}
            </span>
            <ShellIcon name="right-caret" class="caret" size="1.25rem" />
          </summary>
          <Self sublist={entry.entries} nested numbering={numbers} {restored} />
        </details>
      {/if}
    </li>
  {/each}
</ul>

<style>
  @layer starlight.core {
    ul {
      --sl-sidebar-item-padding-inline: 0.5rem;
      list-style: none;
      padding: 0;
    }

    li {
      overflow-wrap: anywhere;
    }

    /* The inner list is a nested instance of this component, which Svelte's
       static analysis cannot see, so the outer `ul` is matched as global. */
    :global(ul) ul li {
      margin-inline-start: var(--sl-sidebar-item-padding-inline);
      border-inline-start: 1px solid var(--sl-color-hairline-light);
      padding-inline-start: var(--sl-sidebar-item-padding-inline);
    }

    .large {
      font-size: var(--sl-text-lg);
      font-weight: 600;
      color: var(--sl-color-white);
    }

    .top-level > li + li {
      margin-top: 0.75rem;
    }

    summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.2em var(--sl-sidebar-item-padding-inline);
      line-height: 1.4;
      cursor: pointer;
      user-select: none;
    }
    summary::marker,
    summary::-webkit-details-marker {
      display: none;
    }

    summary :global(.caret) {
      transition: transform 0.2s ease-in-out;
      flex-shrink: 0;
    }
    :global([dir='rtl']) :global(.caret) {
      transform: rotateZ(180deg);
    }
    [open] > summary :global(.caret) {
      transform: rotateZ(90deg);
    }

    a {
      display: block;
      border-radius: 0.25rem;
      text-decoration: none;
      color: var(--sl-color-gray-2);
      padding: 0.3em var(--sl-sidebar-item-padding-inline);
      line-height: 1.4;
    }

    a:hover,
    a:focus {
      color: var(--sl-color-white);
    }

    [aria-current='page'],
    [aria-current='page']:hover,
    [aria-current='page']:focus {
      font-weight: 600;
      color: var(--sl-color-text-invert);
      background-color: var(--sl-color-text-accent);
    }

    a > *:not(:last-child),
    .group-label > *:not(:last-child) {
      margin-inline-end: 0.25em;
    }

    @media (min-width: 50rem) {
      .top-level > li + li {
        margin-top: 0.5rem;
      }
      .large {
        font-size: var(--sl-text-base);
      }
      a {
        font-size: var(--sl-text-sm);
      }
    }
  }
</style>
