<script lang="ts">
  import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
  import InfoIcon from '@lucide/svelte/icons/info';
  import Loader2Icon from '@lucide/svelte/icons/loader-2';
  import OctagonXIcon from '@lucide/svelte/icons/octagon-x';
  import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';

  import {
    Toaster as Sonner,
    type ToasterProps as SonnerProps,
  } from 'svelte-sonner';
  import { onMount } from 'svelte';

  let { ...restProps }: SonnerProps = $props();

  /*
   * The registry file reads the theme from `mode-watcher`. The site owns the
   * toggle here and writes `data-theme` on the document element, so the
   * dependency is replaced by a subscription to that attribute, the same swap
   * helia-ui's React Toaster makes for `next-themes`.
   */
  let theme = $state<'light' | 'dark'>('dark');
  onMount(() => {
    const root = document.documentElement;
    const read = () =>
      (theme = root.dataset.theme === 'light' ? 'light' : 'dark');
    const observer = new MutationObserver(read);
    observer.observe(root, { attributeFilter: ['data-theme'] });
    read();
    return () => observer.disconnect();
  });
</script>

<Sonner
  {theme}
  class="toaster group"
  style="--normal-bg: var(--popover); --normal-text: var(--popover-foreground); --normal-border: var(--border); --border-radius: var(--radius);"
  {...restProps}
>
  {#snippet loadingIcon()}
    <Loader2Icon class="size-4 animate-spin" />
  {/snippet}
  {#snippet successIcon()}
    <CircleCheckIcon class="size-4" />
  {/snippet}
  {#snippet errorIcon()}
    <OctagonXIcon class="size-4" />
  {/snippet}
  {#snippet infoIcon()}
    <InfoIcon class="size-4" />
  {/snippet}
  {#snippet warningIcon()}
    <TriangleAlertIcon class="size-4" />
  {/snippet}
</Sonner>
