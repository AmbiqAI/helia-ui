<!--
  shadcn ships Data Table as a documentation recipe: TanStack Table driving
  the Table primitives. It is written out here for the same reason helia-ui's
  React `data-table.tsx` is: the recipe is a component, not a snippet to paste
  per use site. Sorting and pagination are opt-in so a static comparison table
  pays for neither.
-->
<script lang="ts" generics="TData, TValue">
  import ArrowDownUpIcon from '@lucide/svelte/icons/arrow-down-up';
  import {
    type ColumnDef,
    type PaginationState,
    type SortingState,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
  } from '@tanstack/table-core';
  import { Button } from '../button/index.js';
  import * as Table from '../table/index.js';
  import { createSvelteTable } from './data-table.svelte.js';
  import FlexRender from './flex-render.svelte';

  interface Props {
    columns: ColumnDef<TData, TValue>[];
    data: TData[];
    caption?: string;
    pageSize?: number;
    sortable?: boolean;
  }

  let { columns, data, caption, pageSize, sortable = false }: Props = $props();

  let sorting = $state<SortingState>([]);
  let pageIndex = $state(0);
  const pagination = $derived<PaginationState>({
    pageIndex,
    pageSize: pageSize ?? 0,
  });

  const table = createSvelteTable({
    get data() {
      return data;
    },
    get columns() {
      return columns;
    },
    getCoreRowModel: getCoreRowModel(),
    /* Both row models are always installed and switched by the props, so a
       table whose props change keeps up. Without `pageSize` the pagination
       is left manual, which hands every row through. */
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    get enableSorting() {
      return sortable;
    },
    get manualPagination() {
      return !pageSize;
    },
    onSortingChange: (updater) => {
      sorting = typeof updater === 'function' ? updater(sorting) : updater;
    },
    onPaginationChange: (updater) => {
      pageIndex = (
        typeof updater === 'function' ? updater(pagination) : updater
      ).pageIndex;
    },
    state: {
      get sorting() {
        return sorting;
      },
      get pagination() {
        return pagination;
      },
    },
  });
</script>

<div class="flex flex-col gap-3">
  <Table.Root>
    {#if caption}<Table.Caption>{caption}</Table.Caption>{/if}
    <Table.Header>
      {#each table.getHeaderGroups() as headerGroup (headerGroup.id)}
        <Table.Row>
          {#each headerGroup.headers as header (header.id)}
            <Table.Head>
              {#if !header.isPlaceholder}
                {#if sortable && header.column.getCanSort()}
                  <Button
                    variant="ghost"
                    size="sm"
                    class="-ml-3"
                    onclick={header.column.getToggleSortingHandler()}
                  >
                    <FlexRender
                      content={header.column.columnDef.header}
                      context={header.getContext()}
                    />
                    <ArrowDownUpIcon />
                  </Button>
                {:else}
                  <FlexRender
                    content={header.column.columnDef.header}
                    context={header.getContext()}
                  />
                {/if}
              {/if}
            </Table.Head>
          {/each}
        </Table.Row>
      {/each}
    </Table.Header>
    <Table.Body>
      {#each table.getRowModel().rows as row (row.id)}
        <Table.Row>
          {#each row.getVisibleCells() as cell (cell.id)}
            <Table.Cell>
              <FlexRender
                content={cell.column.columnDef.cell}
                context={cell.getContext()}
              />
            </Table.Cell>
          {/each}
        </Table.Row>
      {:else}
        <Table.Row>
          <Table.Cell
            colspan={columns.length}
            class="h-24 text-center text-muted-foreground"
          >
            No rows.
          </Table.Cell>
        </Table.Row>
      {/each}
    </Table.Body>
  </Table.Root>

  {#if pageSize && table.getPageCount() > 1}
    <div class="flex items-center justify-end gap-2">
      <span class="text-xs text-muted-foreground">
        Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={!table.getCanPreviousPage()}
        onclick={() => table.previousPage()}
      >
        Previous
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={!table.getCanNextPage()}
        onclick={() => table.nextPage()}
      >
        Next
      </Button>
    </div>
  {/if}
</div>
