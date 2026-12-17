<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  The gallery's frame: the documentation shell, as helia-ui's Starlight plugin
  drew it around the Astro site. Every page is a docs page, so the meta comes
  from the route's data.
-->
<script lang="ts">
  import '../app.css';
  import 'virtual:helia-code/styles.css';
  import { page } from '$app/state';
  import Shell from '#lib/shell/Shell.svelte';
  import { shellConfig, social } from '#site/shell-config.ts';

  import { browser } from '$app/env';
  import { onMount } from 'svelte';

  let { children } = $props();

  /* Expressive Code's copy button and scroll-region tabindex touch the DOM as
     soon as they load, so they load in the browser only. */
  if (browser) import('virtual:helia-code/client.js');

  /* Hydration finishes after the load event (SvelteKit starts from dynamic
     imports, which the event does not wait for), so nothing outside can tell
     from the event that the controls listen yet. The route suite waits on
     this mark before it clicks (tests/fixtures.ts). A layout mounts after
     everything inside it, so the mark means the whole page. */
  onMount(() => {
    document.documentElement.dataset.hydrated = '';
  });
</script>

{#if page.data.meta}
  <Shell config={shellConfig} meta={page.data.meta} {social}>
    {@render children()}
  </Shell>
{:else}
  {@render children()}
{/if}
