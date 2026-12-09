<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!-- @component Starlight's content frame: the main pane and, with a table of contents, the right column (MIT). -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    hasToc: boolean;
    rightSidebar?: Snippet;
    children?: Snippet;
  }

  let { hasToc, rightSidebar, children }: Props = $props();
</script>

<div class="lg:sl-flex">
  {#if hasToc}
    <aside class="right-sidebar-container print:hidden">
      <div class="right-sidebar">{@render rightSidebar?.()}</div>
    </aside>
  {/if}
  <div class="main-pane">{@render children?.()}</div>
</div>

<style>
  @layer starlight.core {
    .main-pane {
      isolation: isolate;
    }

    @media (min-width: 72rem) {
      .right-sidebar-container {
        order: 2;
        position: relative;
        width: max(
          var(--sl-sidebar-width),
          calc(
            var(--sl-sidebar-width) +
              (100% - var(--sl-content-width) - var(--sl-sidebar-width)) / 2
          )
        );
      }

      .right-sidebar {
        position: fixed;
        top: 0;
        border-inline-start: 1px solid var(--sl-color-hairline);
        padding-top: var(--sl-nav-height);
        width: 100%;
        height: 100vh;
        overflow-y: auto;
        scrollbar-width: none;
      }

      .main-pane {
        width: 100%;
      }

      :global([data-has-sidebar][data-has-toc]) .main-pane {
        --sl-content-margin-inline: auto 0;

        order: 1;
        width: min(
          calc(100% - var(--sl-sidebar-width)),
          calc(
            var(--sl-content-width) +
              (100% - var(--sl-content-width) - var(--sl-sidebar-width)) / 2
          )
        );
      }
    }
  }
</style>
