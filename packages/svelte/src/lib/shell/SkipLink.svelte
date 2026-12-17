<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!-- @component Starlight's skip link, to the page title anchor. -->
<script lang="ts">
  import { PAGE_TITLE_ID } from './navigation.ts';
</script>

<a class="sl-skip-link" href={`#${PAGE_TITLE_ID}`}>Skip to content</a>

<style>
  @layer starlight.core {
    a {
      clip: rect(0, 0, 0, 0);
      position: fixed;
      top: 0.75rem;
      inset-inline-start: 0.75rem;
    }
    a:focus {
      clip: unset;
      z-index: var(--sl-z-index-skiplink);
      display: block;
      padding: 0.5rem 1rem;
      text-decoration: none;
      color: var(--sl-color-text-invert);
      background-color: var(--sl-color-text-accent);
      box-shadow: var(--sl-shadow-lg);
    }
  }
</style>
