<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The Navigation page demo: breadcrumbs, tabs and pagination. Port of
  helia-ui's React `NavigationShowcase` island.

-->
<script lang="ts">
  import * as Breadcrumb from '#lib/ui/breadcrumb/index.js';
  import * as Card from '#lib/ui/card/index.js';
  import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
  import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
  import { buttonVariants } from '#lib/ui/button/index.js';
  import * as Pagination from '#lib/ui/pagination/index.js';
  import * as Tabs from '#lib/ui/tabs/index.js';

  const pages = [1, 2, 3, 4, 5];

  let page = $state(1);
</script>

<div class="not-content flex flex-col gap-4">
  <Card.Root>
    <Card.Header>
      <Card.Title>Breadcrumbs</Card.Title>
    </Card.Header>
    <Card.Content class="flex flex-col gap-4">
      <Breadcrumb.Root>
        <Breadcrumb.List>
          <Breadcrumb.Item>
            <Breadcrumb.Link href="/helia-ui/svelte/ecosystem/">
              Platform
            </Breadcrumb.Link>
          </Breadcrumb.Item>
          <Breadcrumb.Separator />
          <Breadcrumb.Item>
            <Breadcrumb.Link href="/helia-ui/svelte/products/core/">
              Products
            </Breadcrumb.Link>
          </Breadcrumb.Item>
          <Breadcrumb.Separator />
          <Breadcrumb.Item>
            <Breadcrumb.Page>heliaAOT</Breadcrumb.Page>
          </Breadcrumb.Item>
        </Breadcrumb.List>
      </Breadcrumb.Root>

      <!-- A long trail collapses in the middle: the first and last two
           segments are the ones that orient a reader. -->
      <Breadcrumb.Root aria-label="Long breadcrumb">
        <Breadcrumb.List>
          <Breadcrumb.Item>
            <Breadcrumb.Link href="/helia-ui/svelte/ecosystem/">
              Platform
            </Breadcrumb.Link>
          </Breadcrumb.Item>
          <Breadcrumb.Separator />
          <Breadcrumb.Item>
            <Breadcrumb.Ellipsis />
          </Breadcrumb.Item>
          <Breadcrumb.Separator />
          <Breadcrumb.Item>
            <Breadcrumb.Link href="/helia-ui/svelte/products/aot/">
              heliaAOT
            </Breadcrumb.Link>
          </Breadcrumb.Item>
          <Breadcrumb.Separator />
          <Breadcrumb.Item>
            <Breadcrumb.Page>Memory planning</Breadcrumb.Page>
          </Breadcrumb.Item>
        </Breadcrumb.List>
      </Breadcrumb.Root>
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>Tabs</Card.Title>
    </Card.Header>
    <Card.Content>
      <Tabs.Root value="overview">
        <!-- Eight triggers overflow a phone width, so the list scrolls rather
             than overhanging its container. -->
        <Tabs.List class="w-full justify-start overflow-x-auto">
          <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
          <Tabs.Trigger value="quickstart">Quickstart</Tabs.Trigger>
          <Tabs.Trigger value="examples">Examples</Tabs.Trigger>
          <Tabs.Trigger value="reference">Reference</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="overview" class="text-sm">
          What the product is and when to reach for it.
          <!-- Author's prose inside two generated slots at once. The restated
               preflight in `shadcn.css` is for the parts that are a list; a
               list the author wrote keeps its markers. -->
          <ul data-consumer-list>
            <li>Where it runs.</li>
            <li>What it needs.</li>
          </ul>
        </Tabs.Content>
        <Tabs.Content value="quickstart" class="text-sm">
          The shortest path from install to a running model.
        </Tabs.Content>
        <Tabs.Content value="examples" class="text-sm">
          Worked examples against representative hardware.
        </Tabs.Content>
        <Tabs.Content value="reference" class="text-sm">
          Generated API surface and configuration keys.
        </Tabs.Content>
      </Tabs.Root>
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>Pagination</Card.Title>
    </Card.Header>
    <Card.Content>
      <!-- Links rather than the bits-ui pager, as in the React island: the
           demo is a row of anchors whose default is cancelled, which is what
           a server-paged list looks like. -->
      <!-- svelte-ignore a11y_no_redundant_roles -->
      <nav
        role="navigation"
        aria-label="pagination"
        data-slot="pagination"
        class="mx-auto flex w-full justify-center"
      >
        <Pagination.Content>
          <Pagination.Item>
            <!-- svelte-ignore a11y_invalid_attribute -->
            <a
              href="#"
              aria-label="Go to previous page"
              data-slot="pagination-link"
              class={buttonVariants({
                variant: 'ghost',
                size: 'default',
                class: 'gap-1 px-2.5 sm:pl-2.5',
              })}
              onclick={(event) => {
                event.preventDefault();
                page = Math.max(1, page - 1);
              }}
            >
              <ChevronLeftIcon />
              <span class="hidden sm:block">Previous</span>
            </a>
          </Pagination.Item>
          {#each pages as item (item)}
            <Pagination.Item>
              <!-- svelte-ignore a11y_invalid_attribute -->
              <a
                href="#"
                aria-current={item === page ? 'page' : undefined}
                data-slot="pagination-link"
                data-active={item === page}
                class={buttonVariants({
                  variant: item === page ? 'outline' : 'ghost',
                  size: 'icon',
                })}
                onclick={(event) => {
                  event.preventDefault();
                  page = item;
                }}
              >
                {item}
              </a>
            </Pagination.Item>
          {/each}
          <Pagination.Item>
            <!-- svelte-ignore a11y_invalid_attribute -->
            <a
              href="#"
              aria-label="Go to next page"
              data-slot="pagination-link"
              class={buttonVariants({
                variant: 'ghost',
                size: 'default',
                class: 'gap-1 px-2.5 sm:pr-2.5',
              })}
              onclick={(event) => {
                event.preventDefault();
                page = Math.min(pages.length, page + 1);
              }}
            >
              <span class="hidden sm:block">Next</span>
              <ChevronRightIcon />
            </a>
          </Pagination.Item>
        </Pagination.Content>
      </nav>
    </Card.Content>
  </Card.Root>
</div>
