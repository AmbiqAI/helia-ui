<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<script lang="ts">
  import type { Component } from 'svelte';
  import * as Dialog from '#lib/ui/dialog/index.ts';
  import * as Sheet from '#lib/ui/sheet/index.ts';

  let {
    kind,
    part,
    viaChild = false,
  }: {
    kind: 'dialog' | 'sheet';
    part: 'Title' | 'Description';
    viaChild?: boolean;
  } = $props();

  const Root = $derived(kind === 'dialog' ? Dialog.Root : Sheet.Root);
  const Part = $derived(
    (kind === 'dialog' ? Dialog : Sheet)[part] as Component<
      Record<string, unknown>
    >,
  );
</script>

<Root open>
  {#if viaChild}
    <Part>
      {#snippet child({ props }: { props: Record<string, unknown> })}
        <span {...props} data-from="caller">From the caller</span>
      {/snippet}
    </Part>
  {:else}
    <Part>Default text</Part>
  {/if}
</Root>
