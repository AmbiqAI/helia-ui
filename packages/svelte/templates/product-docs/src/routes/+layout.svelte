<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!-- The documentation shell around every page. -->
<script lang="ts">
  import '../app.css';
  import 'virtual:helia-code/styles.css';
  import { browser } from '$app/env';
  import { page } from '$app/state';
  import { Shell } from '@ambiqai/helia-ui-svelte/shell';
  import { shellConfig, social } from '#site/shell-config.ts';

  let { children } = $props();

  /* The code blocks' copy button touches the DOM as soon as it loads, so it
     loads in the browser only. */
  if (browser) import('virtual:helia-code/client.js');
</script>

{#if page.data.meta}
  <Shell config={shellConfig} meta={page.data.meta} {social}>
    {@render children()}
  </Shell>
{:else}
  {@render children()}
{/if}
