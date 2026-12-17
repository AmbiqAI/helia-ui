<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The searchable index over a generated reference: one row per symbol, a
  search box, a chip per facet value, and a link into the page that documents
  the symbol.

  Every row is in the document from the first paint and filtering only hides
  rows, which is what makes the control a filter rather than a search: the
  count is the answer, and it is there before the page hydrates because the
  build renders the same markup.

  Rows arrive built (`buildRefIndex` runs at build, in the `RefIndex` part),
  so this holds no model, no fetch and no schema. A six hundred row index is a
  list, not a dataset, so it is not virtualized; what it does instead is
  compute the search text once and derive the filtered slice, which is where
  a re-filter on every keystroke otherwise costs a frame. (React deferred the
  query with `useDeferredValue`; Svelte's fine-grained updates re-render only
  the rows whose visibility changed, so there is nothing to defer.)

  The composition is the table primitives rather than `DataTable`: the rows
  carry links and an expandable detail row, and the filtering is this
  component's own, so TanStack would be a second row model over the first.
-->
<script lang="ts" module>
  import type {
    RefIndexFacet,
    RefIndexRow,
  } from '@ambiqai/helia-ui-core/ref-index-model';

  export interface RefIndexProps {
    /** The rows, already built and sorted. */
    rows: readonly RefIndexRow[];
    /** The filter controls, in the order they are offered. */
    facets?: readonly RefIndexFacet[];
    /** The table's caption and the accessible name of the search box. Required. */
    label: string;
    /** Placeholder for the search box. */
    placeholder?: string;
    /** What the table says when every row is filtered out. */
    emptyMessage?: string;
    /**
     * Height of the scroll frame the rows sit in, as a CSS length.
     *
     * The frame is why filtering moves nothing below the table: the page's own
     * layout is the same whether one row matches or six hundred do.
     */
    height?: string;
    class?: string;
  }

  const searchText = (row: RefIndexRow): string =>
    [row.name, row.summary, row.module, ...Object.values(row.facets).flat()]
      .join(' ')
      .toLowerCase();

  const matchesFacets = (
    row: RefIndexRow,
    selected: Record<string, readonly string[]>,
  ): boolean => {
    for (const [id, values] of Object.entries(selected)) {
      if (values.length === 0) continue;
      const own = row.facets[id];
      if (!own || !values.some((value) => own.includes(value))) return false;
    }
    return true;
  };
</script>

<script lang="ts">
  import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
  import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
  import { cn } from '../utils.js';
  import { Input } from '../input/index.js';
  import * as Table from '../table/index.js';

  const {
    rows,
    facets = [],
    label,
    placeholder = 'Filter by name',
    emptyMessage = 'No symbols match these filters.',
    height = '32rem',
    class: className,
  }: RefIndexProps = $props();

  let query = $state('');
  let selected = $state<Record<string, string[]>>({});
  let expanded = $state<string[]>([]);

  const haystack = $derived(rows.map(searchText));

  const visible = $derived.by(() => {
    const needle = query.trim().toLowerCase();
    const active = Object.values(selected).some((values) => values.length > 0);
    if (!needle && !active) return rows;
    return rows.filter(
      (row, index) =>
        (!needle || haystack[index].includes(needle)) &&
        matchesFacets(row, selected),
    );
  });

  const filtered = $derived(
    query.trim().length > 0 ||
      Object.values(selected).some((values) => values.length > 0),
  );

  function toggleFacet(facetId: string, value: string) {
    const values = selected[facetId] ?? [];
    selected = {
      ...selected,
      [facetId]: values.includes(value)
        ? values.filter((entry) => entry !== value)
        : [...values, value],
    };
  }

  function toggleDetail(id: string) {
    expanded = expanded.includes(id)
      ? expanded.filter((entry) => entry !== id)
      : [...expanded, id];
  }

  /** The label a detail disclosure announces, since the visible control is an icon. */
  const detailLabel = (name: string): string => `Details for ${name}`;
</script>

<div
  data-slot="ref-index"
  class={cn('not-content flex flex-col gap-4', className)}
>
  <div class="flex flex-col gap-3">
    <label class="flex flex-col gap-1">
      <span class="sr-only">{label}</span>
      <Input
        data-slot="ref-index-search"
        type="search"
        bind:value={query}
        {placeholder}
      />
    </label>

    {#each facets as facet (facet.id)}
      {@const chosen = selected[facet.id] ?? []}
      <div
        data-slot="ref-index-facet"
        role="group"
        aria-label={facet.label}
        class="flex flex-wrap items-baseline gap-2"
      >
        <span class="text-label text-muted-foreground uppercase">
          {facet.label}
        </span>
        {#each facet.values as value (value)}
          {@const active = chosen.includes(value)}
          <button
            type="button"
            data-slot="ref-index-chip"
            aria-pressed={active}
            onclick={() => toggleFacet(facet.id, value)}
            class={cn(
              'inline-flex min-h-(--helia-control-sm) items-center rounded-pill border px-3 text-sm transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              active
                ? 'border-transparent bg-primary text-primary-foreground'
                : 'border-border text-foreground hover:bg-subtle hover:text-subtle-foreground',
            )}
          >
            {value}
          </button>
        {/each}
      </div>
    {/each}
  </div>

  <div class="flex items-center justify-between gap-3">
    <p
      data-slot="ref-index-count"
      aria-live="polite"
      class="text-sm text-muted-foreground"
    >
      {visible.length} of {rows.length} symbols
    </p>
    {#if filtered}
      <button
        type="button"
        data-slot="ref-index-clear"
        onclick={() => {
          query = '';
          selected = {};
        }}
        class="text-sm text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Clear filters
      </button>
    {/if}
  </div>

  <div class="overflow-y-auto rounded-md border" style:height>
    <Table.Root>
      <Table.Caption class="sr-only">{label}</Table.Caption>
      <Table.Header>
        <Table.Row>
          <Table.Head class="sticky top-0 bg-background">Symbol</Table.Head>
          <Table.Head class="sticky top-0 bg-background">Summary</Table.Head>
          {#each facets as facet (facet.id)}
            <Table.Head class="sticky top-0 bg-background">
              {facet.label}
            </Table.Head>
          {/each}
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {#each visible as row (row.id)}
          {@const detailId = `${row.id}-detail`}
          {@const contract = row.contract}
          {@const open = expanded.includes(row.id)}
          <Table.Row data-slot="ref-index-row">
            <Table.Cell class="align-top font-medium whitespace-nowrap">
              <span class="flex items-center gap-1">
                {#if contract}
                  <button
                    type="button"
                    data-slot="ref-index-detail-toggle"
                    aria-expanded={open}
                    aria-controls={detailId}
                    aria-label={detailLabel(row.name)}
                    onclick={() => toggleDetail(row.id)}
                    class="inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {#if open}
                      <ChevronDownIcon class="size-4" />
                    {:else}
                      <ChevronRightIcon class="size-4" />
                    {/if}
                  </button>
                {:else}
                  <span class="size-5" aria-hidden="true"></span>
                {/if}
                <a
                  href={row.href}
                  class="font-mono text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {row.name}
                </a>
              </span>
            </Table.Cell>
            <Table.Cell class="align-top text-muted-foreground">
              {row.summary}
            </Table.Cell>
            {#each facets as facet (facet.id)}
              <Table.Cell class="align-top whitespace-nowrap">
                {(row.facets[facet.id] ?? []).join(', ')}
              </Table.Cell>
            {/each}
          </Table.Row>
          {#if contract && open}
            <Table.Row data-slot="ref-index-detail" id={detailId}>
              <Table.Cell colspan={facets.length + 2} class="bg-muted/40">
                <dl class="grid gap-2 text-sm md:grid-cols-[10rem_1fr]">
                  {#if contract.prerequisites && contract.prerequisites.length > 0}
                    <dt class="text-muted-foreground">Prerequisites</dt>
                    <dd>
                      <ul class="list-disc pl-4">
                        {#each contract.prerequisites as item (item)}<li>
                            {item}
                          </li>{/each}
                      </ul>
                    </dd>
                  {/if}
                  {#if contract.bufferSize}
                    <dt class="text-muted-foreground">Buffer size</dt>
                    <dd class="font-mono">{contract.bufferSize}</dd>
                  {/if}
                  {#if contract.tolerances}
                    <dt class="text-muted-foreground">Tolerances</dt>
                    <dd>{contract.tolerances}</dd>
                  {/if}
                  {#if contract.notes}
                    <dt class="text-muted-foreground">Notes</dt>
                    <dd>{contract.notes}</dd>
                  {/if}
                </dl>
              </Table.Cell>
            </Table.Row>
          {/if}
        {:else}
          <Table.Row>
            <Table.Cell
              colspan={facets.length + 2}
              class="h-24 text-center text-muted-foreground"
            >
              {emptyMessage}
            </Table.Cell>
          </Table.Row>
        {/each}
      </Table.Body>
    </Table.Root>
  </div>
</div>
