<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  A scrollable data table with an optional client-side pager.

  Cells are strings, not markup: the pager hides rows by index and the scroll
  frame sizes columns from their text, and neither survives arbitrary content.
  Anything richer than a value belongs in the `ui/data-table` lane.

  The pager is progressive. The server renders every row and a hidden pager;
  only once the component has mounted does the pager show and the rows past
  the first page hide, so without scripting the table simply scrolls.

  The root keeps the Astro part's `<helia-data-table>` tag so selectors and
  tests written against either implementation find it. It is not defined as a
  custom element here: the paging is Svelte state.
-->
<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    /** Header cells, left to right. Sets the column count. */
    columns: readonly string[];
    /** Body rows, each one cell per column, in column order. */
    rows: readonly (readonly string[])[];
    /** The table's caption, and the accessible name of its pager. Required. */
    caption: string;
    /** Rows per page. 0 renders every row and no pager. */
    pageSize?: number;
  }

  let { columns, rows, caption, pageSize = 0 }: Props = $props();

  const pageCount = $derived(
    pageSize > 0 ? Math.ceil(rows.length / pageSize) : 1,
  );
  const isPaginated = $derived(pageCount > 1);

  let ready = $state(false);
  let page = $state(0);

  onMount(() => {
    ready = true;
  });

  const hiddenRow = (index: number) =>
    ready &&
    isPaginated &&
    (index < page * pageSize || index >= (page + 1) * pageSize);
</script>

<helia-data-table
  class="data-table helia-surface"
  data-page-size={pageSize}
  data-ready={ready && isPaginated ? 'true' : undefined}
>
  <div class="table-scroll">
    <table>
      <caption>{caption}</caption>
      <thead>
        <tr>
          {#each columns as column, index (index)}<th scope="col">
              {column}
            </th>{/each}
        </tr>
      </thead>
      <tbody>
        {#each rows as row, index (index)}
          <tr data-table-row hidden={hiddenRow(index)}>
            {#each row as cell, cellIndex (cellIndex)}<td>{cell}</td>{/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  {#if isPaginated}
    <nav
      class="pagination"
      aria-label="{caption} pagination"
      data-pagination
      hidden={!ready}
    >
      <button
        class="helia-focus-ring"
        type="button"
        data-previous
        disabled={page === 0}
        onclick={() => (page = Math.max(0, page - 1))}
      >
        <span aria-hidden="true">←</span>
        Previous
      </button>
      <span class="page-status" aria-live="polite">
        Page <span data-current-page>{page + 1}</span> of {pageCount}
      </span>
      <button
        class="helia-focus-ring"
        type="button"
        data-next
        disabled={page === pageCount - 1}
        onclick={() => (page = Math.min(pageCount - 1, page + 1))}
      >
        Next
        <span aria-hidden="true">→</span>
      </button>
    </nav>
  {/if}
</helia-data-table>

<style>
  .data-table {
    display: block;
    overflow: hidden;
    width: 100%;
  }

  .table-scroll {
    background: var(--sl-color-bg);
    overflow-x: auto;
  }

  table {
    background: var(--sl-color-bg);
    border-collapse: collapse;
    display: table;
    font-size: var(--helia-text-small);
    min-width: 42rem;
    width: 100%;
  }

  caption {
    color: var(--sl-color-gray-2);
    font-size: var(--helia-text-caption);
    padding: var(--helia-space-3);
    text-align: left;
  }

  th,
  td {
    border-top: 1px solid var(--sl-color-gray-5);
    padding: var(--helia-space-3);
    text-align: left;
  }

  th {
    background: var(--sl-color-bg-nav);
    color: var(--sl-color-gray-2);
    font-size: var(--helia-text-label);
    letter-spacing: var(--helia-tracking-caps);
    text-transform: uppercase;
  }

  td {
    background: var(--sl-color-bg);
    color: var(--sl-color-gray-1);
  }

  tbody tr:hover td {
    background: var(--sl-color-bg-nav);
  }

  tbody tr[hidden] {
    display: none;
  }

  .pagination {
    align-items: center;
    background: var(--sl-color-bg-nav);
    border-top: 1px solid var(--sl-color-gray-5);
    display: flex;
    gap: var(--helia-space-3);
    justify-content: flex-end;
    padding: var(--helia-space-3);
  }

  .pagination[hidden] {
    display: none;
  }

  .pagination button {
    align-items: center;
    background: transparent;
    border: 0;
    border-radius: var(--helia-radius-sm);
    color: var(--sl-color-white);
    cursor: pointer;
    display: inline-flex;
    font: inherit;
    font-size: var(--helia-text-caption);
    font-weight: var(--helia-weight-medium);
    gap: var(--helia-space-2);
    min-height: 2rem;
    padding: var(--helia-space-1) var(--helia-space-2);
  }

  .pagination button:hover:not(:disabled) {
    background: var(--sl-color-gray-6);
  }

  .pagination button:disabled {
    color: var(--sl-color-gray-3);
    cursor: default;
  }

  .page-status {
    color: var(--sl-color-gray-2);
    font-size: var(--helia-text-label);
    min-width: 4.8rem;
    text-align: center;
  }

  @media (width < 42rem) {
    .pagination {
      justify-content: space-between;
    }
  }
</style>
