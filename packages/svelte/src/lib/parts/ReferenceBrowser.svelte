<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A compact reference index with consumer-owned rows and filters.

  All entries are present without JavaScript: the server render lists every
  row and hides the controls, and the page only starts paginating once it has
  hydrated and the controls work. A Markdown rendition of the same rows rides
  along for agents and the text twin of the page.
-->
<script lang="ts" module>
  import type {
    RefIndexFacet,
    RefIndexRow,
  } from '@ambiqai/helia-ui-core/ref-index-model';

  export interface ReferenceBrowserProps {
    /** Consumer-owned reference entries, including their existing destinations. */
    rows: readonly RefIndexRow[];
    /** Ordered filters with consumer-defined meanings and values. */
    filters?: readonly RefIndexFacet[];
    /** Search field and region label. */
    label: string;
    /** First column heading. */
    nameLabel?: string;
    /** Plural noun in result counts and empty state. */
    itemsLabel?: string;
    /** Search hint. */
    placeholder?: string;
    /** Rows per page after hydration; without JavaScript all rows remain visible. */
    pageSize?: number;
  }
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { linkItem } from '@ambiqai/helia-ui-core/rendition';
  import Rendition from './Rendition.svelte';

  const {
    rows,
    filters = [],
    label,
    nameLabel = 'Name',
    itemsLabel = 'entries',
    placeholder = 'Name or description',
    pageSize = 25,
  }: ReferenceBrowserProps = $props();

  let ready = $state(false);
  let query = $state('');
  let selected = $state<Record<string, string>>({});
  let sort = $state('name');
  let page = $state(0);

  onMount(() => {
    ready = true;
  });

  const size = $derived(
    Number.isFinite(pageSize) && pageSize > 0 ? Math.floor(pageSize) || 1 : 25,
  );

  const filtered = $derived.by(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return rows
      .filter(
        (row) =>
          Object.entries(selected).every(
            ([id, value]) =>
              !value ||
              (row.facets[id]?.includes(value) ??
                (id === 'group' && row.group === value)),
          ) &&
          words.every((word) =>
            [
              row.name,
              row.summary,
              row.group,
              ...Object.values(row.facets).flat(),
            ]
              .join(' ')
              .toLowerCase()
              .includes(word),
          ),
      )
      .sort((a, b) =>
        sort === 'reverse'
          ? b.name.localeCompare(a.name)
          : sort === 'group'
            ? a.group.localeCompare(b.group) || a.name.localeCompare(b.name)
            : a.name.localeCompare(b.name),
      );
  });

  const pages = $derived(Math.max(1, Math.ceil(filtered.length / size)));
  const currentPage = $derived(Math.min(page, pages - 1));
  /* Keep the complete reference in server HTML and in pages without
     JavaScript; paginate only once the controls that page it work. */
  const visible = $derived(
    ready
      ? filtered.slice(currentPage * size, (currentPage + 1) * size)
      : filtered,
  );
  const active = $derived(
    Boolean(query || Object.values(selected).some(Boolean)),
  );

  function reset() {
    query = '';
    selected = {};
    page = 0;
  }

  const markdown = $derived(
    rows
      .map((row) =>
        linkItem(
          row.name,
          row.href,
          [
            row.group,
            row.summary,
            ...Object.entries(row.facets).map(
              ([id, values]) => `${id}: ${values.join(', ')}`,
            ),
          ]
            .filter(Boolean)
            .join(' — '),
        ),
      )
      .join('\n'),
  );
</script>

<section
  class="helia-reference-browser not-content"
  aria-label={label}
  data-ready={ready}
>
  <div class="helia-reference-controls" hidden={!ready}>
    <label class="helia-reference-search">
      {label}
      <input
        type="search"
        aria-label={label}
        bind:value={query}
        {placeholder}
        oninput={() => (page = 0)}
      />
    </label>
    {#each filters as filter (filter.id)}
      <label>
        {filter.label}
        <select
          aria-label={filter.label}
          value={selected[filter.id] ?? ''}
          onchange={(event) => {
            selected = { ...selected, [filter.id]: event.currentTarget.value };
            page = 0;
          }}
        >
          <option value="">All</option>
          {#each filter.values as value (value)}
            <option {value}>{value}</option>
          {/each}
        </select>
      </label>
    {/each}
    <label>
      Sort by
      <select
        aria-label="Sort by"
        bind:value={sort}
        onchange={() => (page = 0)}
      >
        <option value="name">Name: A–Z</option>
        <option value="reverse">Name: Z–A</option>
        <option value="group">Group</option>
      </select>
    </label>
  </div>
  <div class="helia-reference-results">
    <p role="status">
      {`${filtered.length} of ${rows.length} ${itemsLabel}`}{ready &&
      filtered.length > 0
        ? ` · Showing ${currentPage * size + 1}–${Math.min((currentPage + 1) * size, filtered.length)}`
        : ''}
    </p>
    {#if active}
      <button type="button" onclick={reset} hidden={!ready}>
        Clear filters
      </button>
    {/if}
  </div>
  {#if visible.length}
    <div class="helia-reference-table">
      <table>
        <caption class="helia-reference-caption">{label}</caption>
        <thead>
          <tr>
            <th scope="col">{nameLabel}</th>
            <th scope="col">Description</th>
          </tr>
        </thead>
        <tbody>
          {#each visible as row (row.id)}
            <tr>
              <th scope="row">
                <a href={row.href}>{row.name}</a>
                <small>{row.group}</small>
              </th>
              <td>{row.summary}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <div class="helia-reference-empty">
      <p>No matching {itemsLabel}.</p>
      <button type="button" onclick={reset} hidden={!ready}>
        Clear filters
      </button>
    </div>
  {/if}
  <nav
    class="helia-reference-pagination"
    aria-label={`${label} pages`}
    hidden={!ready || pages < 2}
  >
    <button
      type="button"
      disabled={currentPage === 0}
      onclick={() => (page = currentPage - 1)}
    >
      Previous
    </button>
    <span>Page {currentPage + 1} of {pages}</span>
    <button
      type="button"
      disabled={currentPage + 1 >= pages}
      onclick={() => (page = currentPage + 1)}
    >
      Next
    </button>
  </nav>
</section>
<Rendition kind="reference-browser" {markdown} />

<style>
  .helia-reference-browser {
    margin-top: var(--helia-space-5);
  }
  .helia-reference-browser .helia-reference-controls {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--helia-space-4);
    padding: var(--helia-space-4);
    background: var(--helia-surface-card-muted);
    border: 1px solid var(--sl-color-hairline);
    border-radius: var(--helia-radius-md);
  }
  .helia-reference-browser .helia-reference-search {
    grid-column: 1 / -1;
  }
  .helia-reference-browser label {
    display: grid;
    gap: var(--helia-space-2);
    min-width: 0;
    font-size: var(--helia-text-small);
    font-weight: var(--helia-weight-semibold);
  }
  .helia-reference-browser :is(select, input) {
    width: 100%;
    min-width: 0;
    min-height: var(--helia-control-md);
    padding: var(--helia-space-2);
    border: 1px solid var(--sl-color-hairline);
    border-radius: var(--helia-radius);
    background: var(--sl-color-bg);
    color: var(--sl-color-text);
    font: inherit;
  }
  .helia-reference-browser label:has(select) {
    position: relative;
  }
  .helia-reference-browser label:has(select)::after {
    content: '';
    position: absolute;
    right: var(--helia-space-4);
    bottom: var(--helia-space-4);
    width: var(--helia-space-2);
    height: var(--helia-space-2);
    border-right: 1px solid currentColor;
    border-bottom: 1px solid currentColor;
    transform: rotate(45deg);
    pointer-events: none;
  }
  .helia-reference-browser select {
    appearance: none;
    padding-inline-end: var(--helia-space-8);
  }
  .helia-reference-browser tbody th a {
    color: var(--helia-ink-primary);
    text-decoration: none;
  }
  .helia-reference-browser tbody th a:hover {
    color: var(--sl-color-text-accent);
    text-decoration: underline;
  }
  .helia-reference-browser button {
    padding: var(--helia-space-2) var(--helia-space-4);
    border: 1px solid var(--sl-color-hairline);
    border-radius: var(--helia-radius);
    background: var(--sl-color-bg);
    color: var(--sl-color-text);
    font: inherit;
    cursor: pointer;
  }
  .helia-reference-browser :is(select, button):focus-visible {
    outline: 2px solid var(--sl-color-text-accent);
    outline-offset: 2px;
  }
  .helia-reference-browser button:disabled {
    opacity: var(--helia-opacity-disabled);
    cursor: default;
  }
  .helia-reference-browser .helia-reference-results {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--helia-space-3);
    margin-block: var(--helia-space-4);
    font-size: var(--helia-text-small);
  }
  .helia-reference-browser p {
    margin: 0;
  }
  .helia-reference-browser .helia-reference-table {
    border: 1px solid var(--sl-color-hairline);
    border-radius: var(--helia-radius);
    overflow: hidden;
  }
  .helia-reference-browser table {
    display: table;
    width: 100%;
    table-layout: fixed;
    margin: 0;
    border-collapse: collapse;
    font-size: var(--helia-text-body);
  }
  .helia-reference-browser th,
  .helia-reference-browser td {
    padding: var(--helia-space-4);
    text-align: left;
    vertical-align: top;
    border-bottom: 1px solid var(--sl-color-hairline);
    overflow-wrap: anywhere;
  }
  .helia-reference-browser thead {
    background: var(--sl-color-bg-sidebar);
  }
  .helia-reference-browser thead th:first-child {
    width: 45%;
  }
  .helia-reference-browser tbody th a {
    font-family: var(--sl-font-mono);
    font-size: var(--helia-text-small);
  }
  .helia-reference-browser small {
    display: block;
    font-weight: var(--helia-weight-regular);
    color: var(--sl-color-gray-2);
    margin-top: var(--helia-space-1);
  }
  .helia-reference-browser .helia-reference-pagination {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: var(--helia-space-4);
    margin-top: var(--helia-space-5);
  }
  .helia-reference-browser .helia-reference-empty {
    padding: var(--helia-space-6);
    text-align: center;
    border: 1px solid var(--sl-color-hairline);
    border-radius: var(--helia-radius);
  }
  .helia-reference-browser .helia-reference-empty button {
    margin-top: var(--helia-space-4);
  }
  @media (max-width: 72rem) {
    .helia-reference-browser .helia-reference-controls {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .helia-reference-browser .helia-reference-search {
      grid-column: 1 / -1;
    }
  }
  @media (max-width: 42rem) {
    .helia-reference-browser .helia-reference-controls {
      grid-template-columns: 1fr;
    }
    .helia-reference-browser th,
    .helia-reference-browser td {
      padding: var(--helia-space-2);
    }
  }

  .helia-reference-browser [hidden] {
    display: none;
  }
  .helia-reference-caption {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
</style>
