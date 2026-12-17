<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The page's `<h1>`, or with `pageTitle: false` (helia frontmatter) only the
  `#_top` anchor it carries, for a page whose content opens with the `Hero`
  part. The anchor is what the skip link and the table of contents' overview
  entry point at; the panel around it collapses through
  `.helia-page-title-anchor` in starlight.css.
-->
<script lang="ts">
  import { PAGE_TITLE_ID } from './navigation.ts';

  let { title, pageTitle = true }: { title: string; pageTitle?: boolean } =
    $props();
</script>

{#if pageTitle === false}
  <div id={PAGE_TITLE_ID} class="helia-page-title-anchor" tabindex="-1"></div>
{:else}
  <h1 id={PAGE_TITLE_ID}>{title}</h1>
{/if}

<style>
  @layer starlight.core {
    h1 {
      margin-top: 1rem;
      font-size: var(--sl-text-h1);
      line-height: var(--sl-line-height-headings);
      font-weight: 600;
      color: var(--sl-color-white);
    }
  }
</style>
